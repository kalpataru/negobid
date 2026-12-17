import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { rateLimit } from '@/lib/redis'

export type SmsProvider = 'fast2sms' | '2factor' | 'msg91' | 'twilio'

export interface SmsConfigState {
    enabled: boolean
    provider: SmsProvider
    apiKey: string
    senderId: string
    fromNumber: string
    hasKey: boolean
    maskedKey: string
}

export function normalizePhoneNumber(raw: string): {
    valid: boolean
    e164: string
    tenDigit: string
    error?: string
} {
    const stripped = (raw || '').replace(/[\s\-().]/g, '').trim()
    if (!stripped) {
        return { valid: false, e164: '', tenDigit: '', error: 'Please enter your mobile number.' }
    }

    // 10-digit Indian mobile number
    if (/^[6-9]\d{9}$/.test(stripped)) {
        return { valid: true, e164: `+91${stripped}`, tenDigit: stripped }
    }

    // 91XXXXXXXXXX or +91XXXXXXXXXX
    if (/^\+?91([6-9]\d{9})$/.test(stripped)) {
        const match = stripped.match(/^\+?91([6-9]\d{9})$/)!
        return { valid: true, e164: `+91${match[1]}`, tenDigit: match[1] }
    }

    // 0XXXXXXXXXX (leading zero Indian format)
    if (/^0([6-9]\d{9})$/.test(stripped)) {
        const match = stripped.match(/^0([6-9]\d{9})$/)!
        return { valid: true, e164: `+91${match[1]}`, tenDigit: match[1] }
    }

    // International E.164 fallback (+ followed by 8-15 digits)
    if (/^\+[1-9]\d{7,14}$/.test(stripped)) {
        return { valid: true, e164: stripped, tenDigit: stripped.replace(/^\+/, '').slice(-10) }
    }

    return {
        valid: false,
        e164: '',
        tenDigit: '',
        error: 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +91 9876543210).',
    }
}

function maskSecret(val: string): string {
    const clean = (val || '').trim()
    if (!clean) return ''
    if (clean.length <= 8) return '••••••••'
    return `${clean.slice(0, 4)}••••••${clean.slice(-3)}`
}

export async function getSmsGatewayConfig(): Promise<SmsConfigState> {
    try {
        const rows = await prisma.systemSetting.findMany({
            where: {
                key: {
                    in: [
                        'sms_verification_enabled',
                        'sms_provider',
                        'sms_api_key',
                        'sms_sender_id',
                        'sms_from_number',
                    ],
                },
            },
        })
        const map = new Map(rows.map(r => [r.key, r.value]))
        const enabled = map.get('sms_verification_enabled') === 'true'
        const rawProv = (map.get('sms_provider') || 'fast2sms').trim().toLowerCase()
        const provider: SmsProvider =
            rawProv === '2factor' || rawProv === 'msg91' || rawProv === 'twilio' ? rawProv : 'fast2sms'
        const apiKey = (map.get('sms_api_key') || process.env.SMS_API_KEY || '').trim()
        const senderId = (map.get('sms_sender_id') || process.env.SMS_SENDER_ID || '').trim()
        const fromNumber = (map.get('sms_from_number') || process.env.SMS_FROM_NUMBER || '').trim()

        return {
            enabled,
            provider,
            apiKey,
            senderId,
            fromNumber,
            hasKey: Boolean(apiKey),
            maskedKey: maskSecret(apiKey),
        }
    } catch {
        return {
            enabled: false,
            provider: 'fast2sms',
            apiKey: '',
            senderId: '',
            fromNumber: '',
            hasKey: false,
            maskedKey: '',
        }
    }
}

export async function dispatchSmsOtp(
    rawPhone: string,
    otp: string,
    overrideConfig?: {
        provider: SmsProvider
        apiKey: string
        senderId?: string
        fromNumber?: string
    }
): Promise<{ ok: boolean; error?: string }> {
    const parsedPhone = normalizePhoneNumber(rawPhone)
    if (!parsedPhone.valid) {
        return { ok: false, error: parsedPhone.error || 'Invalid mobile number.' }
    }

    const cfg = overrideConfig
        ? {
              provider: overrideConfig.provider,
              apiKey: overrideConfig.apiKey.trim(),
              senderId: (overrideConfig.senderId || '').trim(),
              fromNumber: (overrideConfig.fromNumber || '').trim(),
          }
        : await getSmsGatewayConfig()

    if (!cfg.apiKey) {
        return {
            ok: false,
            error: 'SMS Gateway API Key is not configured yet. Please contact the site administrator.',
        }
    }

    try {
        if (cfg.provider === 'fast2sms') {
            // Try Fast2SMS OTP route first
            const otpRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
                method: 'POST',
                headers: {
                    authorization: cfg.apiKey,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    route: 'otp',
                    variables_values: otp,
                    numbers: parsedPhone.tenDigit,
                }),
                signal: AbortSignal.timeout(9000),
            })
            const otpData = await otpRes.json().catch(() => ({}))
            if (otpRes.ok && otpData?.return === true) {
                return { ok: true }
            }

            // Fallback to Fast2SMS Quick SMS route ('q') if OTP route isn't activated on the account
            const quickRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
                method: 'POST',
                headers: {
                    authorization: cfg.apiKey,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    route: 'q',
                    message: `Your MyAdsIndia mobile verification OTP is ${otp}. Valid for 10 minutes.`,
                    language: 'english',
                    flash: 0,
                    numbers: parsedPhone.tenDigit,
                }),
                signal: AbortSignal.timeout(9000),
            })
            const quickData = await quickRes.json().catch(() => ({}))
            if (quickRes.ok && quickData?.return === true) {
                return { ok: true }
            }

            return {
                ok: false,
                error: quickData?.message?.[0] || quickData?.message || otpData?.message || 'Fast2SMS rejected the request. Check API key & wallet balance.',
            }
        }

        if (cfg.provider === '2factor') {
            const templateSuffix = cfg.senderId ? `/${encodeURIComponent(cfg.senderId)}` : ''
            const url = `https://2factor.in/API/V1/${encodeURIComponent(cfg.apiKey)}/SMS/${encodeURIComponent(parsedPhone.e164)}/${encodeURIComponent(otp)}${templateSuffix}`
            const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(9000) })
            const data = await res.json().catch(() => ({}))
            if (res.ok && String(data?.Status || '').toLowerCase() === 'success') {
                return { ok: true }
            }
            return {
                ok: false,
                error: data?.Details || '2Factor.in SMS API returned an error. Check your API Key.',
            }
        }

        if (cfg.provider === 'msg91') {
            const params = new URLSearchParams({
                mobile: parsedPhone.e164.replace(/^\+/, ''),
                otp,
            })
            if (cfg.senderId) {
                params.set('template_id', cfg.senderId)
            }
            const res = await fetch(`https://control.msg91.com/api/v5/otp?${params.toString()}`, {
                method: 'POST',
                headers: {
                    authkey: cfg.apiKey,
                    'Content-Type': 'application/json',
                },
                signal: AbortSignal.timeout(9000),
            })
            const data = await res.json().catch(() => ({}))
            if (res.ok && String(data?.type || '').toLowerCase() === 'success') {
                return { ok: true }
            }
            return {
                ok: false,
                error: data?.message || 'MSG91 OTP dispatch failed. Verify Auth Key & DLT Template ID.',
            }
        }

        if (cfg.provider === 'twilio') {
            const accountSid = cfg.senderId
            const fromNumber = cfg.fromNumber
            if (!accountSid || !fromNumber) {
                return {
                    ok: false,
                    error: 'Twilio requires Account SID and From Phone Number in SMS settings.',
                }
            }
            const authHeader = Buffer.from(`${accountSid}:${cfg.apiKey}`).toString('base64')
            const form = new URLSearchParams({
                To: parsedPhone.e164,
                From: fromNumber,
                Body: `Your MyAdsIndia verification code is: ${otp}. Valid for 10 minutes.`,
            })
            const res = await fetch(
                `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Basic ${authHeader}`,
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: form.toString(),
                    signal: AbortSignal.timeout(9500),
                }
            )
            const data = await res.json().catch(() => ({}))
            if (res.ok && data?.sid) {
                return { ok: true }
            }
            return {
                ok: false,
                error: data?.message || `Twilio error (${res.status}). Check Account SID, Auth Token & From Number.`,
            }
        }

        return { ok: false, error: 'Unsupported SMS provider configured.' }
    } catch (err: any) {
        console.error('[SMS_DISPATCH_ERROR]', err?.message || err)
        return {
            ok: false,
            error: 'Could not reach SMS gateway right now. Please try again in a moment.',
        }
    }
}

export async function isUserPhoneVerified(
    userId: string,
    currentUserPhone?: string | null
): Promise<{ verified: boolean; verifiedPhone: string | null }> {
    if (!userId) return { verified: false, verifiedPhone: null }
    try {
        const row = await prisma.systemSetting.findUnique({
            where: { key: `user_phone_verified_${userId}` },
        })
        if (!row?.value) return { verified: false, verifiedPhone: null }
        const parsed = JSON.parse(row.value)
        if (!parsed?.verified || !parsed?.phone) {
            return { verified: false, verifiedPhone: null }
        }
        // If user currently has a different phone saved on their profile, require re-verification for the new phone
        if (currentUserPhone && currentUserPhone.trim()) {
            const normCurrent = normalizePhoneNumber(currentUserPhone)
            if (normCurrent.valid && normCurrent.e164 !== parsed.phone) {
                return { verified: false, verifiedPhone: null }
            }
        }
        return { verified: true, verifiedPhone: String(parsed.phone) }
    } catch {
        return { verified: false, verifiedPhone: null }
    }
}

export async function getUserPhoneVerifiedMap(userIds: string[]): Promise<Map<string, string>> {
    const map = new Map<string, string>()
    if (!userIds || userIds.length === 0) return map
    try {
        const keys = userIds.map(id => `user_phone_verified_${id}`)
        const rows = await prisma.systemSetting.findMany({
            where: { key: { in: keys } },
        })
        for (const row of rows) {
            const uid = row.key.replace(/^user_phone_verified_/, '')
            try {
                const parsed = JSON.parse(row.value)
                if (parsed?.verified && parsed?.phone) {
                    map.set(uid, String(parsed.phone))
                }
            } catch {
                // ignore
            }
        }
    } catch {
        // ignore
    }
    return map
}

export async function requestUserPhoneOtp(
    userId: string,
    rawPhone: string
): Promise<{ ok: boolean; e164?: string; cooldownSeconds?: number; error?: string; message?: string }> {
    const parsed = normalizePhoneNumber(rawPhone)
    if (!parsed.valid) {
        return { ok: false, error: parsed.error }
    }

    const rate = await rateLimit(`sms_otp_send:${userId}`, 1, 30)
    if (!rate.success) {
        return {
            ok: false,
            cooldownSeconds: 30,
            error: 'Please wait 30 seconds before requesting another SMS OTP.',
        }
    }

    // Generate 6-digit OTP
    const otp = String(crypto.randomInt(100000, 1000000))
    const otpHash = crypto.createHash('sha256').update(`${userId}:${parsed.e164}:${otp}`).digest('hex')
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    const sendRes = await dispatchSmsOtp(parsed.e164, otp)
    if (!sendRes.ok) {
        return { ok: false, error: sendRes.error || 'Failed to send SMS OTP.' }
    }

    const payload = JSON.stringify({
        phone: parsed.e164,
        otpHash,
        attempts: 0,
        expiresAt,
        createdAt: new Date().toISOString(),
    })

    await prisma.systemSetting.upsert({
        where: { key: `sms_otp_${userId}` },
        update: { value: payload },
        create: { key: `sms_otp_${userId}`, value: payload },
    })

    return {
        ok: true,
        e164: parsed.e164,
        cooldownSeconds: 30,
        message: `6-digit verification OTP sent to ${parsed.e164}!`,
    }
}

export async function confirmUserPhoneOtp(
    userId: string,
    rawPhone: string,
    rawOtp: string
): Promise<{ ok: boolean; verifiedPhone?: string; error?: string; message?: string }> {
    const parsed = normalizePhoneNumber(rawPhone)
    if (!parsed.valid) {
        return { ok: false, error: parsed.error }
    }

    const cleanOtp = (rawOtp || '').replace(/\D/g, '').trim()
    if (cleanOtp.length !== 6) {
        return { ok: false, error: 'Please enter the 6-digit OTP sent to your mobile number.' }
    }

    const otpKey = `sms_otp_${userId}`
    const row = await prisma.systemSetting.findUnique({ where: { key: otpKey } })
    if (!row?.value) {
        return { ok: false, error: 'No active OTP found. Please click "Send SMS OTP" first.' }
    }

    let stored: { phone: string; otpHash: string; attempts: number; expiresAt: string } | null = null
    try {
        stored = JSON.parse(row.value)
    } catch {
        stored = null
    }

    if (!stored?.otpHash || !stored?.phone) {
        return { ok: false, error: 'Invalid OTP session. Please request a new OTP.' }
    }

    if (new Date(stored.expiresAt).getTime() < Date.now()) {
        await prisma.systemSetting.deleteMany({ where: { key: otpKey } }).catch(() => {})
        return { ok: false, error: 'This OTP has expired (10 min limit). Please request a new OTP.' }
    }

    if (stored.phone !== parsed.e164) {
        return { ok: false, error: 'Mobile number changed since OTP was sent. Please click Send OTP again.' }
    }

    if ((stored.attempts || 0) >= 5) {
        await prisma.systemSetting.deleteMany({ where: { key: otpKey } }).catch(() => {})
        return { ok: false, error: 'Too many incorrect OTP attempts. Please request a fresh OTP.' }
    }

    const candidateHash = crypto
        .createHash('sha256')
        .update(`${userId}:${parsed.e164}:${cleanOtp}`)
        .digest('hex')

    if (candidateHash !== stored.otpHash) {
        const updatedPayload = JSON.stringify({
            ...stored,
            attempts: (stored.attempts || 0) + 1,
        })
        await prisma.systemSetting.upsert({
            where: { key: otpKey },
            update: { value: updatedPayload },
            create: { key: otpKey, value: updatedPayload },
        })
        return { ok: false, error: 'Incorrect OTP code. Please double-check the SMS and try again.' }
    }

    // Valid OTP: mark user phone verified & persist phone on User record
    const verifiedPayload = JSON.stringify({
        verified: true,
        phone: parsed.e164,
        verifiedAt: new Date().toISOString(),
    })

    await Promise.all([
        prisma.user.update({
            where: { id: userId },
            data: { phone: parsed.e164 },
        }),
        prisma.systemSetting.upsert({
            where: { key: `user_phone_verified_${userId}` },
            update: { value: verifiedPayload },
            create: { key: `user_phone_verified_${userId}`, value: verifiedPayload },
        }),
        prisma.systemSetting.deleteMany({ where: { key: otpKey } }),
    ])

    return {
        ok: true,
        verifiedPhone: parsed.e164,
        message: `Mobile number ${parsed.e164} verified successfully!`,
    }
}
