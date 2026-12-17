import { NextRequest, NextResponse, after } from 'next/server'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { encrypt } from '@/lib/session'
import { sendWelcomeEmail } from '@/lib/mail'
import { BASE_URL } from '@/lib/seo'
import { recordAnalyticsEvent } from '@/lib/business-intelligence'
import { saveUserOriginMeta } from '@/lib/privacy-origin'
import {
    extractRequestSecurityMeta,
    validateNonDisposableEmail,
    verifyAntiBotSubmission,
} from '@/lib/bot-security'
import { isConfiguredAdminLoginId } from '@/lib/admin-env'

function validateEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(req: NextRequest) {
    try {
        const securityMeta = await extractRequestSecurityMeta(req)

        let name = ''
        let email = ''
        let password = ''
        let redirectUrl = ''
        let honeypot = ''
        let formRenderedAt: string | number | null = null
        let turnstileToken = ''

        const contentType = req.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
            const body = await req.json()
            name = String(body.name || '').trim()
            email = String(body.email || '').trim().toLowerCase()
            password = String(body.password || '')
            redirectUrl = String(body.redirectUrl || '').trim()
            honeypot = String(body.website_url_confirm || '')
            formRenderedAt = body._mai_ft ?? null
            turnstileToken = String(body['cf-turnstile-response'] || body.turnstileToken || '')
        } else {
            const formData = await req.formData()
            name = String(formData.get('name') || '').trim()
            email = String(formData.get('email') || '').trim().toLowerCase()
            password = String(formData.get('password') || '')
            redirectUrl = String(formData.get('redirectUrl') || '').trim()
            honeypot = String(formData.get('website_url_confirm') || '')
            formRenderedAt = (formData.get('_mai_ft') as string) || null
            turnstileToken = String(formData.get('cf-turnstile-response') || '')
        }

        const errors: string[] = []
        if (!name) errors.push('Full name is required')
        if (!email || !validateEmail(email)) errors.push('A valid email address is required')
        if (!password || password.length < 6) errors.push('Password must be at least 6 characters')

        if (errors.length > 0) {
            return NextResponse.json({ error: errors.join('. ') }, { status: 400 })
        }

        // Block disposable / temporary / bot email domains
        const emailDomainCheck = validateNonDisposableEmail(email)
        if (!emailDomainCheck.valid) {
            return NextResponse.json(
                { error: emailDomainCheck.error || 'Disposable email addresses are not permitted.' },
                { status: 400 }
            )
        }

        // Anti-bot verification (24h IP ban check, honeypot, timing, IP signup velocity cap, optional Turnstile)
        const botCheck = await verifyAntiBotSubmission({
            honeypot,
            formRenderedAt,
            minFillMs: 1400,
            turnstileToken,
            meta: securityMeta,
            actionType: 'SIGNUP',
            identifier: email,
        })
        if (!botCheck.allowed) {
            return NextResponse.json(
                { error: botCheck.error || 'Registration blocked by anti-bot security.' },
                { status: 403 }
            )
        }

        // Fast primary unique-index lookup first, falling back to case-insensitive check only if needed
        let existingUser = await prisma.user.findUnique({
            where: { email },
            select: { id: true, email: true },
        })
        if (!existingUser) {
            existingUser = await prisma.user.findFirst({
                where: { email: { equals: email, mode: 'insensitive' } },
                select: { id: true, email: true },
            })
        }

        if (existingUser) {
            return NextResponse.json(
                { error: 'An account with this email already exists. Please log in instead.' },
                { status: 409 }
            )
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const verifyToken = crypto.randomBytes(32).toString('hex')
        const verifyExpires = new Date(Date.now() + 24 * 3600 * 1000)
        const hasEmailService = Boolean(process.env.RESEND_API_KEY?.trim())
        const isEnvAdmin = isConfiguredAdminLoginId(email)

        let user: { id: string; email: string; name: string | null; role: string }
        try {
            user = await prisma.user.create({
                data: {
                    name,
                    email,
                    password: hashedPassword,
                    role: isEnvAdmin ? 'ADMIN' : 'USER',
                    emailVerified: isEnvAdmin || !hasEmailService,
                    emailVerifyToken: !isEnvAdmin && hasEmailService ? verifyToken : null,
                    emailVerifyExpires: !isEnvAdmin && hasEmailService ? verifyExpires : null,
                },
                select: {
                    id: true,
                    email: true,
                    name: true,
                    role: true,
                },
            })
        } catch (createErr: any) {
            if (createErr?.code === 'P2002') {
                return NextResponse.json(
                    { error: 'An account with this email already exists. Please log in instead.' },
                    { status: 409 }
                )
            }
            throw createErr
        }

        const verificationEmailSent = true
        after(async () => {
            recordAnalyticsEvent('user_registration').catch(() => {})
            saveUserOriginMeta(user.id).catch(() => {})
            if (hasEmailService) {
                const verifyLink = `${BASE_URL}/auth/verify-email?token=${verifyToken}`
                await sendWelcomeEmail(user.email, user.name || 'User', verifyLink, verifyToken).catch(mailErr => {
                    console.error('[Signup API] Email dispatch warning:', mailErr)
                })
            }
        })

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        const displayName = user.name || 'User'
        const sessionToken = await encrypt({
            userId: user.id,
            role: user.role,
            name: displayName,
            expiresAt,
        })

        let redirectDestination = user.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/user/post'
        if (redirectUrl && redirectUrl.startsWith('/') && !redirectUrl.startsWith('//')) {
            redirectDestination = redirectUrl
        }

        const isSecure =
            req.headers.get('x-forwarded-proto') === 'https' ||
            req.nextUrl.protocol === 'https:'

        const response = NextResponse.json({
            success: true,
            redirectUrl: redirectDestination,
            verificationEmailSent,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        })

        response.cookies.set('session', sessionToken, {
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
    } catch (err: any) {
        console.error('[SIGNUP_API_ERROR] User registration failed:', err)
        if (err?.code === 'P2002') {
            return NextResponse.json(
                { error: 'An account with this email already exists. Please log in instead.' },
                { status: 409 }
            )
        }
        return NextResponse.json(
            { error: 'We could not complete your registration right now. Please check your details and try again.' },
            { status: 500 }
        )
    }
}
