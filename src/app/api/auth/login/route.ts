import { NextRequest, NextResponse, after } from 'next/server'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { encrypt } from '@/lib/session'
import { rateLimit } from '@/lib/redis'
import { recordFailedLoginAttempt } from '@/lib/monitoring'
import {
    extractRequestSecurityMeta,
    checkIpSecurityBan,
    handleFailedLoginStrike,
    clearLoginStrikesForIp,
} from '@/lib/bot-security'
import { resolveUserWithEnvAdminSupport } from '@/lib/admin-env'

export async function POST(req: NextRequest) {
    try {
        const securityMeta = await extractRequestSecurityMeta(req)

        // 1. Immediately reject any IP currently serving a 24-hour brute-force lockout
        const ipBanStatus = await checkIpSecurityBan(securityMeta.ip)
        if (ipBanStatus.blocked) {
            return NextResponse.json(
                { error: ipBanStatus.message },
                { status: 403 }
            )
        }

        let email = ''
        let password = ''
        let redirectUrl = ''
        let honeypot = ''

        const contentType = req.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
            const body = await req.json()
            email = String(body.email || '').trim().toLowerCase()
            password = String(body.password || '')
            redirectUrl = String(body.redirectUrl || '').trim()
            honeypot = String(body.website_url_confirm || '')
        } else {
            const formData = await req.formData()
            email = String(formData.get('email') || '').trim().toLowerCase()
            password = String(formData.get('password') || '')
            redirectUrl = String(formData.get('redirectUrl') || '').trim()
            honeypot = String(formData.get('website_url_confirm') || '')
        }

        if (honeypot.trim().length > 0) {
            after(() => {
                recordFailedLoginAttempt(email || securityMeta.ip, 'BOT_BLOCKED').catch(() => {})
            })
            return NextResponse.json({ error: 'Automated bot login attempt blocked.' }, { status: 403 })
        }

        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
        }

        // Run burst rate-limit check and env-aware user lookup in parallel
        const [rateCheck, resolvedAuth] = await Promise.all([
            rateLimit(`login:burst:${securityMeta.ip}:${email}`, 10, 60),
            resolveUserWithEnvAdminSupport(email, password),
        ])

        if (!rateCheck.success) {
            after(() => {
                recordFailedLoginAttempt(email, 'RATE_LIMITED').catch(() => {})
            })
            return NextResponse.json(
                { error: 'Too many rapid login requests. Please wait 1 minute before trying again.' },
                { status: 429 }
            )
        }

        const user = resolvedAuth.user

        if (!user) {
            const strike = await handleFailedLoginStrike({
                ip: securityMeta.ip,
                attemptedEmail: email,
                targetUser: null,
                meta: securityMeta,
            })
            after(() => {
                recordFailedLoginAttempt(email, 'USER_NOT_FOUND').catch(() => {})
            })
            return NextResponse.json(
                { error: strike.errorMessage },
                { status: strike.lockedNow ? 403 : 401 }
            )
        }

        // Verify password hash and check account ban status in parallel
        const [isPasswordValid, banRow] = await Promise.all([
            resolvedAuth.authenticatedViaEnvPassword
                ? Promise.resolve(true)
                : bcrypt.compare(password, user.password),
            prisma.systemSetting
                .findUnique({ where: { key: `user_banned_${user.id}` }, select: { value: true } })
                .catch(() => null),
        ])

        if (!isPasswordValid) {
            const strike = await handleFailedLoginStrike({
                ip: securityMeta.ip,
                attemptedEmail: email,
                targetUser: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                },
                meta: securityMeta,
            })
            after(() => {
                recordFailedLoginAttempt(email, 'INVALID_CREDENTIALS').catch(() => {})
            })
            return NextResponse.json(
                { error: strike.errorMessage },
                { status: strike.lockedNow ? 403 : 401 }
            )
        }

        if (banRow?.value && user.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'Your account has been suspended by an administrator. Please contact support@negobid.com for assistance.' },
                { status: 403 }
            )
        }

        // Valid login — reset any prior accidental typo strikes for this IP/email
        after(() => {
            clearLoginStrikesForIp(securityMeta.ip, user.email, false).catch(() => {})
        })

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        const displayName = user.name || 'User'
        const token = await encrypt({
            userId: user.id,
            role: user.role,
            name: displayName,
            expiresAt,
        })

        let redirectDestination = '/dashboard/user'
        if (redirectUrl && redirectUrl.startsWith('/') && !redirectUrl.startsWith('//')) {
            redirectDestination = redirectUrl
        } else if (user.role === 'ADMIN') {
            redirectDestination = '/dashboard/admin'
        } else if (user.role === 'MODERATOR') {
            redirectDestination = '/dashboard/moderator?tab=pending'
        }

        const isSecure =
            req.headers.get('x-forwarded-proto') === 'https' ||
            req.nextUrl.protocol === 'https:'

        const response = NextResponse.json({
            success: true,
            redirectUrl: redirectDestination,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        })

        response.cookies.set('session', token, {
            httpOnly: true,
            secure: isSecure,
            expires: expiresAt,
            sameSite: 'lax',
            path: '/',
        })
        response.cookies.set('client_user', encodeURIComponent(displayName), {
            httpOnly: false,
            secure: isSecure,
            expires: expiresAt,
            sameSite: 'lax',
            path: '/',
        })
        response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')

        return response
    } catch (err) {
        console.error('[LOGIN_API_ERROR] User login failed:', err)
        return NextResponse.json(
            { error: 'Sign-in service is temporarily unavailable. Please try again shortly.' },
            { status: 500 }
        )
    }
}
