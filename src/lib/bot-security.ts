import crypto from 'crypto'
import { headers } from 'next/headers'
import type { NextRequest } from 'next/server'
import prisma from '@/lib/prisma'
import { BASE_URL } from '@/lib/seo'
import { getCache, setCache, delCache, rateLimit } from '@/lib/redis'
import { sendBruteForceSecurityAlertEmail } from '@/lib/mail'
import { recordFailedLoginAttempt } from '@/lib/monitoring'
import { recordAdminAuditLog } from '@/lib/audit-log'

export const MAX_FAILED_LOGIN_ATTEMPTS = 5
export const BRUTE_FORCE_WINDOW_SECONDS = 3600 // 1-hour rolling strike window
export const IP_BAN_DURATION_SECONDS = 24 * 60 * 60 // 24 hours

// Curated list of disposable / temporary / bot email domains commonly used by AI agents & spam scripts
const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
    '10minutemail.com',
    '10minutemail.net',
    '10minutemail.org',
    '10mail.org',
    '20minutemail.com',
    'temp-mail.org',
    'temp-mail.io',
    'tempmail.com',
    'tempmail.net',
    'tempmail.plus',
    'tempmail.dev',
    'tempmailo.com',
    'tempail.com',
    'tempr.email',
    'tmpmail.org',
    'tmpmail.net',
    'guerrillamail.com',
    'guerrillamail.net',
    'guerrillamail.org',
    'guerrillamail.biz',
    'guerrillamail.de',
    'guerrillamailblock.com',
    'sharklasers.com',
    'grr.la',
    'pokemail.net',
    'spam4.me',
    'mailinator.com',
    'mailinator.net',
    'mailinator2.com',
    'yopmail.com',
    'yopmail.fr',
    'yopmail.net',
    'cool.fr.nf',
    'jetable.fr.nf',
    'trashmail.com',
    'trashmail.net',
    'trashmail.org',
    'trashmail.me',
    'getnada.com',
    'nada.email',
    'nada.ltd',
    'maildrop.cc',
    'dispostable.com',
    'fakeinbox.com',
    'fakemail.net',
    'fakemailgenerator.com',
    'throwawaymail.com',
    'throwaway.email',
    'mohmal.com',
    'emailondeck.com',
    'burnermail.io',
    'inboxkitten.com',
    'harakirimail.com',
    'crazymailing.com',
    'mailnesia.com',
    'dropmail.me',
    'mintemail.com',
    'mytemp.email',
    'MailScrap.com'.toLowerCase(),
    'mailcatch.com',
    'mailsac.com',
    'mailpoof.com',
    'mailnull.com',
    'spamgourmet.com',
    'spambog.com',
    'spambog.de',
    'spambog.ru',
    'discard.email',
    'discardmail.com',
    'incognitomail.org',
    'instantemailaddress.com',
    'wegwerfmail.de',
    'wegwerfmail.net',
    'wegwerfmail.org',
    'einrot.com',
    'fleckens.hu',
    'cuvox.de',
    'dayrep.com',
    'armyspy.com',
    'jourrapide.com',
    'rhyta.com',
    'superrito.com',
    'teleworm.us',
    'tmail.ws',
    'moakt.com',
    'moakt.ws',
    'generator.email',
    'emailfake.com',
    'emltmp.com',
    'internxt.com',
    'duck.com', // note: keep standard providers allowed, remove duck.com below? Let's allow duck.com and replace with bot temp domain
])
DISPOSABLE_EMAIL_DOMAINS.delete('duck.com')
;[
    '33mail.com',
    'anonbox.net',
    'binkmail.com',
    'bobmail.info',
    'chammy.info',
    'devnullmail.com',
    'dodgit.com',
    'dump-email.info',
    'e4ward.com',
    'filzmail.com',
    'getairmail.com',
    'gishpuppy.com',
    'haltospam.com',
    'ipoo.org',
    'kasmail.com',
    'koszmail.pl',
    'kurzepost.de',
    'letthemeatspam.com',
    'lhsdv.com',
    'lookugly.com',
    'lopl.co.cc',
    'lr78.com',
    'maileater.com',
    'mailexpire.com',
    'mailforspam.com',
    'mailfreeonline.com',
    'mailin8r.com',
    'mailinater.com',
    'mailismagic.com',
    'mailme.ir',
    'mailme.lv',
    'mailmetrash.com',
    'mailmoat.com',
    'mailTemporaire.fr'.toLowerCase(),
    'mailzilla.com',
    'mbx.cc',
    'mega.zik.dj',
    'meltmail.com',
    'mierdamail.com',
    'mt2015.com',
    'mx0.wwwnew.eu',
    'mypartyclip.de',
    'myphantomemail.com',
    'mytrashmail.com',
    'neomailbox.com',
    'nervmich.net',
    'no-spam.ws',
    'nobulk.com',
    'noclickemail.com',
    'nogmailspam.info',
    'nomail.xl.cx',
    'nomail2me.com',
    'nospam.ze.tc',
    'nospam4.us',
    'nospamfor.us',
    'nowmymail.com',
    'objectmail.com',
    'obobbo.com',
    'oneoffemail.com',
    'onewaymail.com',
    'owlpic.com',
    'pookmail.com',
    'proxymail.eu',
    'putthisinyourspamdatabase.com',
    'quickinbox.com',
    'rcpt.at',
    'recode.me',
    'recursor.net',
    'regbypass.com',
    'rmqkr.net',
    'rppkn.com',
    'rtrtr.com',
    's0ny.net',
    'safe-mail.net',
    'safetymail.info',
    'sandelf.de',
    'saynotospams.com',
    'selfdestructingmail.com',
    'sendspamhere.com',
    'shiftmail.com',
    'skeefmail.com',
    'slopsbox.com',
    'smellfear.com',
    'snakemail.com',
    'sneakemail.com',
    'sofimail.com',
    'sofort-mail.de',
    'sogetthis.com',
    'soodonims.com',
    'spam.la',
    'spamavert.com',
    'spambob.com',
    'spambox.us',
    'spamcero.com',
    'spamcorptastic.com',
    'spamcowboy.com',
    'spamday.com',
    'spamex.com',
    'spamfree24.com',
    'spamfree24.de',
    'spamfree24.org',
    'spamhole.com',
    'spaml.com',
    'spammotel.com',
    'spamobox.com',
    'spamspot.com',
    'spamthis.co.uk',
    'speed.1s.fr',
    'suremail.info',
    'tempalias.com',
    'tempe-mail.com',
    'tempemail.biz',
    'tempemail.co.za',
    'tempemail.com',
    'tempemail.net',
    'tempinbox.co.uk',
    'tempinbox.com',
    'tempmail2.com',
    'tempomail.fr',
    'temporarily.de',
    'temporarioemail.com.br',
    'temporaryemail.net',
    'temporaryemail.us',
    'temporaryforwarding.com',
    'temporaryinbox.com',
    'thankyou2010.com',
    'thisisnotmyrealemail.com',
    'tittbit.in',
    'tradermail.info',
    'trash-amil.com',
    'trash-mail.at',
    'trash-mail.com',
    'trash-mail.de',
    'trash2009.com',
    'trashemail.de',
    'trashymail.com',
    'tyldd.com',
    'uggsrock.com',
    'upliftnow.com',
    'venompen.com',
    'veryrealemail.com',
    'viditag.com',
    'viewcastmedia.com',
    'webm4il.info',
    'wh4f.org',
    'whyspam.me',
    'willselfdestruct.com',
    'winemaven.info',
    'wronghead.com',
    'wuzup.net',
    'xagloo.com',
    'xemaps.com',
    'xents.com',
    'xmaily.com',
    'xoxy.net',
    'yep.it',
    'yogamaven.com',
    'yuurok.com',
    'zehnminutenmail.de',
    'zippymail.info',
    'zoaxe.com',
].forEach(d => DISPOSABLE_EMAIL_DOMAINS.add(d))

export interface SecurityRequestMeta {
    ip: string
    locationLabel: string
    deviceLabel: string
    userAgent: string
}

export interface IpBanRecord {
    ip: string
    blockedAt: string
    expiresAt: string
    reason: string
    targetEmail?: string
    attempts: number
}

function safeDecode(v: string | null): string {
    if (!v) return ''
    try {
        return decodeURIComponent(v).trim()
    } catch {
        return v.trim()
    }
}

export function normalizeClientIp(rawIp: string | null | undefined): string {
    const cleaned = (rawIp || '').trim()
    if (!cleaned) return 'unknown'
    const first = cleaned.split(',')[0].trim()
    // Strip IPv6-mapped IPv4 prefix if present (e.g. ::ffff:127.0.0.1)
    return first.replace(/^::ffff:/i, '') || 'unknown'
}

export async function extractRequestSecurityMeta(req?: NextRequest | null): Promise<SecurityRequestMeta> {
    try {
        const h = req ? req.headers : await headers()
        const ip = normalizeClientIp(
            h.get('cf-connecting-ip') ||
                h.get('x-real-ip') ||
                h.get('x-forwarded-for') ||
                'unknown'
        )
        const city = safeDecode(h.get('x-vercel-ip-city') || h.get('cf-ipcity'))
        const region = safeDecode(h.get('x-vercel-ip-country-region') || h.get('cf-region'))
        const country = safeDecode(h.get('x-vercel-ip-country') || h.get('cf-ipcountry'))
        const locationLabel = [city, region, country].filter(Boolean).join(', ') || 'India / Web Network'
        const ua = (h.get('user-agent') || '').trim()

        let deviceLabel = 'Web Client'
        const lowUa = ua.toLowerCase()
        if (/headless|phantomjs|puppeteer|playwright|selenium|curl|python|axios|node-fetch|go-http-client|postman/i.test(lowUa)) {
            deviceLabel = `Automated Script / Headless Agent (${ua.slice(0, 70)})`
        } else if (ua) {
            deviceLabel = ua.slice(0, 110)
        }

        return {
            ip,
            locationLabel,
            deviceLabel,
            userAgent: ua,
        }
    } catch {
        return {
            ip: 'unknown',
            locationLabel: 'Unknown Location',
            deviceLabel: 'Unknown Client',
            userAgent: '',
        }
    }
}

function getIpBanDbKey(ip: string): string {
    return `security_ip_ban_${ip.replace(/[^a-zA-Z0-9.:_-]/g, '_')}`
}

function getIpBanCacheKey(ip: string): string {
    return `sec:ipban:${ip}`
}

function formatRemainingDuration(expiresAtIso: string): string {
    const diffMs = Math.max(0, new Date(expiresAtIso).getTime() - Date.now())
    const totalMinutes = Math.ceil(diffMs / 60000)
    const hours = Math.floor(totalMinutes / 60)
    const mins = totalMinutes % 60
    if (hours > 0 && mins > 0) return `${hours}h ${mins}m`
    if (hours > 0) return `${hours} hours`
    return `${Math.max(1, mins)} minutes`
}

/**
 * Checks whether an IP address is currently under a 24-hour brute-force / security lockout.
 */
export async function checkIpSecurityBan(ip: string): Promise<{
    blocked: boolean
    remainingLabel?: string
    message?: string
}> {
    if (!ip || ip === 'unknown') {
        return { blocked: false }
    }

    const cacheKey = getIpBanCacheKey(ip)
    const cached = await getCache<IpBanRecord>(cacheKey)
    if (cached && cached.expiresAt) {
        if (new Date(cached.expiresAt).getTime() > Date.now()) {
            const rem = formatRemainingDuration(cached.expiresAt)
            return {
                blocked: true,
                remainingLabel: rem,
                message: `🛡️ Security Lockout: Your IP address has been blocked for 24 hours due to 5 unsuccessful login attempts. Please try again in ${rem}, or use the password reset link sent to your email.`,
            }
        }
    }

    // Check durable PostgreSQL SystemSetting so 24-hour bans survive server restarts
    const dbKey = getIpBanDbKey(ip)
    const row = await prisma.systemSetting
        .findUnique({ where: { key: dbKey }, select: { value: true } })
        .catch(() => null)

    if (row?.value) {
        try {
            const parsed = JSON.parse(row.value) as IpBanRecord
            const expTime = new Date(parsed.expiresAt).getTime()
            if (expTime > Date.now()) {
                const ttlLeft = Math.max(60, Math.floor((expTime - Date.now()) / 1000))
                await setCache(cacheKey, parsed, ttlLeft)
                const rem = formatRemainingDuration(parsed.expiresAt)
                return {
                    blocked: true,
                    remainingLabel: rem,
                    message: `🛡️ Security Lockout: Your IP address has been blocked for 24 hours due to 5 unsuccessful login attempts. Please try again in ${rem}, or use the password reset link sent to your email.`,
                }
            } else {
                // Expired — clean up lazily
                prisma.systemSetting.deleteMany({ where: { key: dbKey } }).catch(() => {})
            }
        } catch {
            // Ignore malformed entry
        }
    }

    return { blocked: false }
}

/**
 * Clears any active IP lockout & strike counters for an IP (called when the legitimate owner completes email password reset, or on successful login prior to lockout).
 */
export async function clearLoginStrikesForIp(ip: string, email?: string, alsoUnbanIp = false): Promise<void> {
    if (!ip || ip === 'unknown') return
    const keysToDelete = [`sec:fail:ip:${ip}`]
    if (email) {
        const clean = email.trim().toLowerCase()
        keysToDelete.push(`sec:fail:ip_email:${ip}:${clean}`)
        keysToDelete.push(`sec:fail:email:${clean}`)
    }
    if (alsoUnbanIp) {
        keysToDelete.push(getIpBanCacheKey(ip))
        await prisma.systemSetting.deleteMany({ where: { key: getIpBanDbKey(ip) } }).catch(() => {})
    }
    await delCache(keysToDelete)
}

/**
 * Records an unsuccessful password/login attempt.
 * On the 5th failed attempt from the same IP:
 *   1. Blocks the attacker's IP for 24 hours (in both Redis & PostgreSQL).
 *   2. Generates a fresh password-reset link for the targeted user/admin.
 *   3. Emails the targeted user/admin (and notifies Admin if staff/unknown accounts were probed) about the hacking attempt & how to reset their password.
 */
export async function handleFailedLoginStrike({
    ip,
    attemptedEmail,
    targetUser,
    meta,
}: {
    ip: string
    attemptedEmail: string
    targetUser?: { id: string; email: string; name: string | null; role: string } | null
    meta: SecurityRequestMeta
}): Promise<{
    lockedNow: boolean
    attemptsCount: number
    remainingAttempts: number
    errorMessage: string
}> {
    const cleanEmail = (attemptedEmail || '').trim().toLowerCase()

    if (!ip || ip === 'unknown') {
        return {
            lockedNow: false,
            attemptsCount: 1,
            remainingAttempts: MAX_FAILED_LOGIN_ATTEMPTS - 1,
            errorMessage: 'Invalid email or password.',
        }
    }

    // Track rolling failed login counter per IP AND per targeted email (catches rotating-IP proxy attacks too)
    const strikeKey = `sec:fail:ip:${ip}`
    const emailStrikeKey = cleanEmail ? `sec:fail:email:${cleanEmail}` : ''
    const [prevIpCount, prevEmailCount] = await Promise.all([
        getCache<number>(strikeKey),
        emailStrikeKey ? getCache<number>(emailStrikeKey) : Promise.resolve(0),
    ])
    const nextIpCount = (prevIpCount || 0) + 1
    const nextEmailCount = emailStrikeKey ? (prevEmailCount || 0) + 1 : nextIpCount
    await Promise.all([
        setCache(strikeKey, nextIpCount, BRUTE_FORCE_WINDOW_SECONDS),
        emailStrikeKey ? setCache(emailStrikeKey, nextEmailCount, BRUTE_FORCE_WINDOW_SECONDS) : Promise.resolve(),
    ])
    const nextCount = Math.max(nextIpCount, nextEmailCount)

    if (nextCount < MAX_FAILED_LOGIN_ATTEMPTS) {
        const left = MAX_FAILED_LOGIN_ATTEMPTS - nextCount
        const warnSuffix =
            left <= 2
                ? ` Warning: ${left} attempt${left === 1 ? '' : 's'} remaining before your IP is blocked for 24 hours.`
                : ''
        return {
            lockedNow: false,
            attemptsCount: nextCount,
            remainingAttempts: left,
            errorMessage: `Invalid email or password.${warnSuffix}`,
        }
    }

    // 5th failed attempt reached -> Enforce 24-Hour IP Block immediately!
    const now = new Date()
    const expiresAt = new Date(now.getTime() + IP_BAN_DURATION_SECONDS * 1000)
    const banRecord: IpBanRecord = {
        ip,
        blockedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        reason: 'BRUTE_FORCE_5_FAILED_LOGINS',
        targetEmail: cleanEmail,
        attempts: nextCount,
    }

    const dbKey = getIpBanDbKey(ip)
    await Promise.all([
        setCache(getIpBanCacheKey(ip), banRecord, IP_BAN_DURATION_SECONDS),
        prisma.systemSetting
            .upsert({
                where: { key: dbKey },
                update: { value: JSON.stringify(banRecord) },
                create: { key: dbKey, value: JSON.stringify(banRecord) },
            })
            .catch(() => null),
        recordFailedLoginAttempt(cleanEmail, 'IP_BLOCKED_24H').catch(() => {}),
        recordAdminAuditLog({
            actorId: targetUser?.id || 'SECURITY_FIREWALL',
            actorName: 'Security Firewall',
            actorRole: 'SYSTEM',
            action: 'IP_BLOCKED_BRUTE_FORCE',
            targetType: 'USER',
            targetId: targetUser?.id || cleanEmail,
            details: `Blocked IP ${ip} for 24 hours after ${nextCount} failed password attempts targeting "${cleanEmail}" (${meta.locationLabel} · ${meta.deviceLabel})`,
        }).catch(() => {}),
    ])

    // Dispatch security alert email(s) once per 24h ban cycle
    const alertDedupKey = `sec:alert_mail:${ip}:${targetUser?.id || cleanEmail}`
    const alreadyAlerted = await getCache<boolean>(alertDedupKey)
    if (!alreadyAlerted) {
        await setCache(alertDedupKey, true, IP_BAN_DURATION_SECONDS)

        try {
            if (targetUser) {
                // Generate a fresh 2-hour password reset token for the targeted user/admin
                const resetToken = crypto.randomBytes(32).toString('hex')
                const resetExpires = new Date(Date.now() + 2 * 3600 * 1000)

                await prisma.user.update({
                    where: { id: targetUser.id },
                    data: {
                        resetToken,
                        resetExpires,
                    },
                })

                const resetLink = `${BASE_URL}/auth/reset-password?token=${resetToken}`
                const isStaffTarget = targetUser.role === 'ADMIN' || targetUser.role === 'MODERATOR'

                await sendBruteForceSecurityAlertEmail({
                    toEmail: targetUser.email,
                    userName: targetUser.name || (isStaffTarget ? 'Admin' : 'User'),
                    isAdminAccount: isStaffTarget,
                    attackerIp: ip,
                    locationLabel: meta.locationLabel,
                    deviceLabel: meta.deviceLabel,
                    attemptCount: nextCount,
                    resetLink,
                })

                // If a Moderator account was targeted, also notify primary Admin(s)
                if (targetUser.role === 'MODERATOR') {
                    const admins = await prisma.user
                        .findMany({
                            where: { role: 'ADMIN' },
                            select: { email: true, name: true },
                            take: 3,
                        })
                        .catch(() => [])
                    for (const adm of admins) {
                        if (adm.email.toLowerCase() !== targetUser.email.toLowerCase()) {
                            await sendBruteForceSecurityAlertEmail({
                                toEmail: adm.email,
                                userName: adm.name || 'Admin',
                                isAdminAccount: true,
                                attackerIp: ip,
                                locationLabel: meta.locationLabel,
                                deviceLabel: meta.deviceLabel,
                                attemptCount: nextCount,
                                resetLink: `${BASE_URL}/auth/forgot-password`,
                                targetEmailNote: `${targetUser.email} (Moderator)`,
                            })
                        }
                    }
                }
            } else {
                // Attacker guessed 5 non-existent emails (e.g. probing admin@..., root@...) -> alert site Admin(s) with Admin's own password reset link!
                const admins = await prisma.user
                    .findMany({
                        where: { role: 'ADMIN' },
                        select: { id: true, email: true, name: true },
                        take: 2,
                    })
                    .catch(() => [])

                for (const adm of admins) {
                    const admResetToken = crypto.randomBytes(32).toString('hex')
                    const admResetExpires = new Date(Date.now() + 2 * 3600 * 1000)
                    await prisma.user
                        .update({
                            where: { id: adm.id },
                            data: { resetToken: admResetToken, resetExpires: admResetExpires },
                        })
                        .catch(() => {})

                    await sendBruteForceSecurityAlertEmail({
                        toEmail: adm.email,
                        userName: adm.name || 'Admin',
                        isAdminAccount: true,
                        attackerIp: ip,
                        locationLabel: meta.locationLabel,
                        deviceLabel: meta.deviceLabel,
                        attemptCount: nextCount,
                        resetLink: `${BASE_URL}/auth/reset-password?token=${admResetToken}`,
                        targetEmailNote: `Unknown/Probed Email (${cleanEmail})`,
                    })
                }
            }
        } catch (mailErr) {
            console.error('[SECURITY_ALERT_MAIL_ERROR]', mailErr)
        }
    }

    return {
        lockedNow: true,
        attemptsCount: nextCount,
        remainingAttempts: 0,
        errorMessage:
            '🛡️ Security Lockout: Too many failed password attempts (5/5). Your IP address has been blocked for 24 hours and a security alert with a password reset link has been sent to the account owner.',
    }
}

/**
 * Checks if an email domain belongs to a known disposable / temporary / bot mail service.
 */
export function validateNonDisposableEmail(email: string): { valid: boolean; error?: string } {
    const clean = (email || '').trim().toLowerCase()
    const atIndex = clean.lastIndexOf('@')
    if (atIndex === -1) {
        return { valid: false, error: 'Please enter a valid email address.' }
    }
    const domain = clean.slice(atIndex + 1).trim()
    if (!domain || !domain.includes('.')) {
        return { valid: false, error: 'Please enter a valid email domain.' }
    }

    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
        return {
            valid: false,
            error: 'Temporary or disposable email addresses are not allowed. Please sign up with your real Gmail, Outlook, Yahoo, iCloud, or work email.',
        }
    }

    // Check subdomain of disposable domain (e.g. sub.mailinator.com)
    for (const blocked of DISPOSABLE_EMAIL_DOMAINS) {
        if (domain.endsWith(`.${blocked}`)) {
            return {
                valid: false,
                error: 'Temporary or disposable email addresses are not allowed. Please use a permanent email address.',
            }
        }
    }

    return { valid: true }
}

/**
 * Verifies invisible Honeypot + Form-Fill Timing + User-Agent heuristics + optional Cloudflare Turnstile.
 */
export async function verifyAntiBotSubmission({
    honeypot,
    formRenderedAt,
    minFillMs = 1500,
    turnstileToken,
    meta,
    actionType,
    identifier,
}: {
    honeypot?: string | null
    formRenderedAt?: string | number | null
    minFillMs?: number
    turnstileToken?: string | null
    meta: SecurityRequestMeta
    actionType: 'SIGNUP' | 'POST_AD'
    identifier?: string
}): Promise<{ allowed: boolean; error?: string }> {
    // 1. Check if IP is on the 24-hour brute-force security blocklist
    const ipBan = await checkIpSecurityBan(meta.ip)
    if (ipBan.blocked) {
        return { allowed: false, error: ipBan.message }
    }

    // 2. Honeypot trap — hidden off-screen field filled only by automated bots / scripts
    if (honeypot && String(honeypot).trim().length > 0) {
        recordFailedLoginAttempt(identifier || meta.ip, 'BOT_BLOCKED').catch(() => {})
        return {
            allowed: false,
            error: 'Automated bot submission blocked.',
        }
    }

    // 3. Blatant non-browser script User-Agent block (curl, python-requests, raw scrapers)
    const ua = (meta.userAgent || '').toLowerCase()
    if (!ua || /^(curl|wget|python-requests|python-urllib|go-http-client|java\/|libwww-perl|scrapy|httpclient)/i.test(ua)) {
        recordFailedLoginAttempt(identifier || meta.ip, 'BOT_BLOCKED').catch(() => {})
        return {
            allowed: false,
            error: 'Automated HTTP client requests are not permitted. Please use a standard web browser.',
        }
    }

    // 4. Form-fill minimum timing check (when client timestamp is present)
    if (formRenderedAt !== undefined && formRenderedAt !== null && String(formRenderedAt).trim() !== '') {
        const ts = Number(formRenderedAt)
        if (Number.isFinite(ts) && ts > 0) {
            const elapsed = Date.now() - ts
            if (elapsed >= 0 && elapsed < minFillMs) {
                return {
                    allowed: false,
                    error: 'Submission was abnormally fast. Please review the form details and click submit again.',
                }
            }
        }
    }

    // 5. Distributed IP & User Velocity Rate Limits
    if (actionType === 'SIGNUP' && meta.ip !== 'unknown') {
        const ipSignupCheck = await rateLimit(`bot:signup:ip:${meta.ip}`, 3, 3600) // Max 3 signups per hour per IP
        if (!ipSignupCheck.success) {
            return {
                allowed: false,
                error: 'Too many accounts created from your network recently. Please wait 1 hour or sign in to your existing account.',
            }
        }
    }

    if (actionType === 'POST_AD') {
        if (identifier) {
            // Max 1 ad post every 20 seconds per user (blocks parallel scripted burst submissions)
            const userBurstCheck = await rateLimit(`bot:post:burst:${identifier}`, 1, 20)
            if (!userBurstCheck.success) {
                return {
                    allowed: false,
                    error: 'Please wait 20 seconds between publishing consecutive advertisements.',
                }
            }
        }
        if (meta.ip !== 'unknown') {
            // Max 5 ads per 15 minutes per IP across all accounts
            const ipPostCheck = await rateLimit(`bot:post:ip:${meta.ip}`, 5, 900)
            if (!ipPostCheck.success) {
                return {
                    allowed: false,
                    error: 'Posting rate limit reached for your network. Please wait 15 minutes before posting more ads.',
                }
            }
        }
    }

    // 6. Optional Cloudflare Turnstile verification (automatically active if TURNSTILE_SECRET_KEY or system setting is configured)
    const envSecret = process.env.TURNSTILE_SECRET_KEY?.trim()
    let secretKey = envSecret || ''
    if (!secretKey) {
        const row = await prisma.systemSetting
            .findUnique({ where: { key: 'turnstile_secret_key' }, select: { value: true } })
            .catch(() => null)
        secretKey = row?.value?.trim() || ''
    }

    if (secretKey) {
        if (!turnstileToken || !turnstileToken.trim()) {
            return {
                allowed: false,
                error: 'Security verification required. Please refresh the page and try again.',
            }
        }
        try {
            const form = new URLSearchParams()
            form.set('secret', secretKey)
            form.set('response', turnstileToken.trim())
            if (meta.ip && meta.ip !== 'unknown') {
                form.set('remoteip', meta.ip)
            }
            const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
                method: 'POST',
                body: form,
                signal: AbortSignal.timeout(5000),
            })
            if (verifyRes.ok) {
                const verifyJson = await verifyRes.json()
                if (!verifyJson?.success) {
                    return {
                        allowed: false,
                        error: 'Automated bot challenge failed. Please try again in your browser.',
                    }
                }
            }
        } catch {
            // Fail-open on transient network error to Cloudflare so real users aren't locked out if Cloudflare API blips
        }
    }

    return { allowed: true }
}
