'use server'

import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { createSession, deleteSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { sendWelcomeEmail, sendPasswordResetEmail, sendPasswordResetConfirmEmail, sendVerificationEmail } from '@/lib/mail'
import { BASE_URL } from '@/lib/seo'
import { getSession } from '@/lib/session'
import { rateLimit } from '@/lib/redis'
import { recordFailedLoginAttempt } from '@/lib/monitoring'
import { recordAnalyticsEvent } from '@/lib/business-intelligence'
import { saveUserOriginMeta } from '@/lib/privacy-origin'
import {
    extractRequestSecurityMeta,
    checkIpSecurityBan,
    handleFailedLoginStrike,
    clearLoginStrikesForIp,
    validateNonDisposableEmail,
    verifyAntiBotSubmission,
} from '@/lib/bot-security'
import { isConfiguredAdminLoginId, resolveUserWithEnvAdminSupport } from '@/lib/admin-env'

// Simple validation helper
function validateEmail(email: string) {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
}

export async function signup(currentState: any, formData: FormData) {
    const securityMeta = await extractRequestSecurityMeta()
    const name = (formData.get('name') as string)?.trim()
    const email = (formData.get('email') as string)?.trim().toLowerCase()
    const password = formData.get('password') as string
    const honeypot = (formData.get('website_url_confirm') as string) || ''
    const formRenderedAt = (formData.get('_mai_ft') as string) || null
    const turnstileToken = (formData.get('cf-turnstile-response') as string) || ''

    const errors = []
    if (!name) errors.push('Name is required')
    if (!email || !validateEmail(email)) errors.push('Valid email is required')
    if (!password || password.length < 6) errors.push('Password must be at least 6 characters')

    if (errors.length > 0) {
        return { error: errors.join(', ') }
    }

    const emailDomainCheck = validateNonDisposableEmail(email)
    if (!emailDomainCheck.valid) {
        return { error: emailDomainCheck.error || 'Disposable email addresses are not permitted.' }
    }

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
        return { error: botCheck.error || 'Registration blocked by anti-bot security.' }
    }

    try {
        // Case-insensitive check if user exists
        const existingUser = await prisma.user.findFirst({
            where: {
                email: { equals: email, mode: 'insensitive' },
            },
        })
        if (existingUser) {
            return { error: 'An account with this email already exists. Please log in instead.' }
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10)

        // Generate email verification token (valid for 24 hours)
        const verifyToken = crypto.randomBytes(32).toString('hex')
        const verifyExpires = new Date(Date.now() + 24 * 3600 * 1000)
        const isEnvAdmin = isConfiguredAdminLoginId(email)

        // Create user
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: isEnvAdmin ? 'ADMIN' : 'USER',
                emailVerified: isEnvAdmin,
                emailVerifyToken: isEnvAdmin ? null : verifyToken,
                emailVerifyExpires: isEnvAdmin ? null : verifyExpires,
            },
        })

        await createSession(user.id, user.role, user.name || 'User')

        // Run welcome email, origin metadata, and analytics asynchronously AFTER redirecting so signup feels instantaneous
        const createdUserId = user.id
        const createdUserEmail = user.email
        const createdUserName = user.name || 'User'
        after(async () => {
            recordAnalyticsEvent('user_registration').catch(() => {})
            saveUserOriginMeta(createdUserId).catch(() => {})
            const verifyLink = `${BASE_URL}/auth/verify-email?token=${verifyToken}`
            await sendWelcomeEmail(createdUserEmail, createdUserName, verifyLink, verifyToken).catch(mailErr => {
                console.error('Signup welcome+verification email dispatch error:', mailErr)
            })
        })
    } catch (err: any) {
        console.error('[SIGNUP_ERROR] User registration failed:', err)
        if (err?.code === 'P2002') {
            return { error: 'An account with this email already exists. Please log in instead.' }
        }
        return { error: 'We could not complete your registration right now. Please check your details and try again.' }
    }

    revalidatePath('/', 'layout')
    redirect('/dashboard/user/post')
}

export async function login(currentState: any, formData: FormData) {
    const securityMeta = await extractRequestSecurityMeta()
    const ipBanStatus = await checkIpSecurityBan(securityMeta.ip)
    if (ipBanStatus.blocked) {
        return { error: ipBanStatus.message }
    }

    const honeypot = (formData.get('website_url_confirm') as string) || ''
    if (honeypot.trim().length > 0) {
        return { error: 'Automated bot login attempt blocked.' }
    }

    const email = (formData.get('email') as string)?.trim().toLowerCase()
    const password = formData.get('password') as string

    if (!email || !password) {
        return { error: 'Email and password are required' }
    }

    let redirectDestination: string | null = null

    try {
        const [rateCheck, resolvedAuth] = await Promise.all([
            rateLimit(`login:burst:${securityMeta.ip}:${email}`, 10, 60),
            resolveUserWithEnvAdminSupport(email, password),
        ])

        if (!rateCheck.success) {
            after(() => {
                recordFailedLoginAttempt(email, 'RATE_LIMITED').catch(() => {})
            })
            return { error: 'Too many login attempts. Please wait 1 minute before trying again.' }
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
            return { error: strike.errorMessage }
        }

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
            return { error: strike.errorMessage }
        }

        if (banRow?.value && user.role !== 'ADMIN') {
            return { error: 'Your account has been suspended by an administrator. Please contact support@negobid.com for assistance.' }
        }

        after(() => {
            clearLoginStrikesForIp(securityMeta.ip, user.email, false).catch(() => {})
        })

        // Auto-verify Admin & Moderator accounts in background so official staff accounts are always verified
        if ((user.role === 'ADMIN' || user.role === 'MODERATOR') && !user.emailVerified) {
            const staffId = user.id
            after(async () => {
                await prisma.user
                    .update({
                        where: { id: staffId },
                        data: { emailVerified: true, emailVerifyToken: null, emailVerifyExpires: null },
                    })
                    .catch(() => {})
            })
        }

        await createSession(user.id, user.role, user.name || 'User')

        // Determine redirect destination based on custom redirectUrl or role
        const redirectUrl = (formData.get('redirectUrl') as string)?.trim()
        if (redirectUrl && redirectUrl.startsWith('/') && !redirectUrl.startsWith('//')) {
            redirectDestination = redirectUrl
        } else if (user.role === 'ADMIN') {
            redirectDestination = '/dashboard/admin'
        } else if (user.role === 'MODERATOR') {
            redirectDestination = '/dashboard/moderator?tab=pending'
        } else {
            redirectDestination = '/dashboard/user'
        }
    } catch (err: any) {
        console.error('[LOGIN_ERROR] User login failed:', err)
        return { error: 'Sign-in service is temporarily unavailable. Please check your connection and try again shortly.' }
    }

    // Call redirect OUTSIDE the try/catch block so Next.js NEXT_REDIRECT is never caught
    if (redirectDestination) {
        revalidatePath('/', 'layout')
        redirect(redirectDestination)
    }
}

export async function logout() {
    await deleteSession()
    revalidatePath('/', 'layout')
    redirect('/auth/login')
}

export async function requestPasswordReset(currentState: any, formData: FormData) {
    const email = (formData.get('email') as string)?.trim().toLowerCase()

    if (!email || !validateEmail(email)) {
        return { error: 'Valid email is required' }
    }

    try {
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) {
            // Standard safety check: don't reveal user presence
            return { success: 'If this email is registered, we have sent a reset link.' }
        }

        // Generate reset token and expiration
        const token = crypto.randomBytes(32).toString('hex')
        const expires = new Date(Date.now() + 3600 * 1000) // 1 hour expiration

        await prisma.user.update({
            where: { id: user.id },
            data: {
                resetToken: token,
                resetExpires: expires
            }
        })

        const resetLink = `${BASE_URL}/auth/reset-password?token=${token}`
        await sendPasswordResetEmail(user.email, user.name || 'User', resetLink)
    } catch (err) {
        console.error('Request password reset failed:', err)
        return { error: 'Failed to request password reset' }
    }

    return { success: 'If this email is registered, we have sent a reset link.' }
}

export async function resetPassword(currentState: any, formData: FormData) {
    const token = formData.get('token') as string
    const password = formData.get('password') as string
    const confirmPassword = formData.get('confirmPassword') as string

    if (!token) return { error: 'Invalid or missing reset token' }
    if (!password || password.length < 6) return { error: 'Password must be at least 6 characters long' }
    if (password !== confirmPassword) return { error: 'Passwords do not match' }

    try {
        const user = await prisma.user.findFirst({
            where: {
                resetToken: token,
                resetExpires: { gt: new Date() }
            }
        })

        if (!user) {
            return { error: 'This password reset link is invalid or has expired.' }
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetExpires: null,
                emailVerified: true,
                emailVerifyToken: null,
                emailVerifyExpires: null,
            }
        })

        // Since user verified email inbox ownership via reset link, auto-activate pending ads if auto-approve is enabled
        try {
            const autoApproveSetting = await prisma.systemSetting.findUnique({
                where: { key: 'ads_auto_approve' }
            })
            if (autoApproveSetting?.value === 'true') {
                await prisma.ad.updateMany({
                    where: { userId: user.id, status: 'PENDING' },
                    data: { status: 'ACTIVE' }
                })
            }
        } catch {
            // Non-blocking
        }

        // Legitimate inbox owner verified via password reset token — lift any accidental lockout on their IP
        const resetMeta = await extractRequestSecurityMeta()
        await clearLoginStrikesForIp(resetMeta.ip, user.email, true).catch(() => {})

        // Send confirmation email
        await sendPasswordResetConfirmEmail(user.email, user.name || 'User')
    } catch (err: any) {
        console.error('Reset password action failed:', err)
        return { error: 'An unexpected error occurred during password reset' }
    }

    redirect('/auth/login?reset=true')
}

/**
 * Resends an email verification link to the logged-in user or the specified email.
 */
export async function resendVerificationEmail(targetEmail?: string) {
    try {
        let user: any = null
        if (targetEmail && validateEmail(targetEmail)) {
            user = await prisma.user.findUnique({ where: { email: targetEmail.toLowerCase().trim() } })
        } else {
            const session = await getSession()
            if (!session) return { error: 'Please log in or provide an email to receive a verification link.' }
            user = await prisma.user.findUnique({ where: { id: session.userId } })
        }

        if (!user) {
            return { error: 'User account not found.' }
        }

        if (user.emailVerified) {
            return { success: true, alreadyVerified: true, message: 'Your email address is already verified!' }
        }

        // Enforce 30-second server-side rate limit so users cannot repeatedly trigger resend emails
        const resendRateCheck = await rateLimit(`resend_verify:${user.id}`, 1, 30)
        if (!resendRateCheck.success) {
            return {
                error: 'Please wait 30 seconds before requesting another verification email.',
                cooldownSeconds: 30,
            }
        }

        // Reuse existing token if it's still valid for at least 1 hour, so multiple clicks don't invalidate previously received emails
        let verifyToken = user.emailVerifyToken
        const isTokenStillValid = Boolean(
            verifyToken &&
            user.emailVerifyExpires &&
            new Date(user.emailVerifyExpires).getTime() > Date.now() + 60 * 60 * 1000
        )

        if (!isTokenStillValid) {
            verifyToken = crypto.randomBytes(32).toString('hex')
            const verifyExpires = new Date(Date.now() + 24 * 3600 * 1000)

            await prisma.user.update({
                where: { id: user.id },
                data: {
                    emailVerifyToken: verifyToken,
                    emailVerifyExpires: verifyExpires,
                }
            })
        }

        const verifyLink = `${BASE_URL}/auth/verify-email?token=${verifyToken}`
        const mailResult = await sendVerificationEmail(user.email, user.name || 'User', verifyLink, verifyToken!)

        if (!mailResult?.success) {
            console.error('[Resend Error] Failed to send verification email:', mailResult?.error)
            return { error: 'Unable to deliver verification email. Please check your email address or try again shortly.' }
        }

        return {
            success: true,
            cooldownSeconds: 30,
            message: `Verification link sent to ${user.email}! Please check your inbox (or Spam / Promotions folder) and click the link to verify.`
        }
    } catch (err) {
        console.error('Resend verification email error:', err)
        return { error: 'Unable to send verification email. Please try again in a few moments.' }
    }
}

/**
 * Verifies an email address using the supplied token.
 */
export async function verifyEmailToken(token: string) {
    if (!token || !token.trim()) {
        return { error: 'Verification token is required.' }
    }

    try {
        let cleanToken = token.trim()
        // Allow users to paste either the raw token or the full verification link containing ?token=...
        if (cleanToken.includes('token=')) {
            const match = cleanToken.match(/[?&]token=([a-fA-F0-9]+)/)
            if (match && match[1]) {
                cleanToken = match[1].trim()
            }
        }
        const user = await prisma.user.findFirst({
            where: {
                emailVerifyToken: cleanToken,
                emailVerifyExpires: { gt: new Date() }
            }
        })

        if (!user) {
            // Check if user is already verified in current session
            const session = await getSession()
            if (session?.userId) {
                const sessionUser = await prisma.user.findUnique({
                    where: { id: session.userId },
                    select: { emailVerified: true, email: true, name: true }
                })
                if (sessionUser?.emailVerified) {
                    return { success: true, email: sessionUser.email, name: sessionUser.name, alreadyVerified: true }
                }
            }

            return { error: 'This email verification link is invalid or has expired. If you recently requested a new link, please check your latest email.' }
        }

        if (user.emailVerified) {
            return { success: true, email: user.email, name: user.name, alreadyVerified: true }
        }

        await prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerified: true,
                emailVerifyToken: null,
                emailVerifyExpires: null,
            }
        })

        // If auto-approve is active, publish safe pending ads created by this user before verification
        try {
            const autoApproveSetting = await prisma.systemSetting.findUnique({
                where: { key: 'ads_auto_approve' }
            })
            if (autoApproveSetting?.value === 'true') {
                const { evaluateListingSafety } = await import('@/lib/scam-filter')
                const pendingAds = await prisma.ad.findMany({
                    where: { userId: user.id, status: 'PENDING', deletedAt: null },
                    select: { id: true, title: true, description: true },
                    take: 10,
                })
                const safeAdIds = pendingAds
                    .filter(a => evaluateListingSafety(a.title, a.description).recommendation === 'ALLOW')
                    .map(a => a.id)
                if (safeAdIds.length > 0) {
                    await prisma.ad.updateMany({
                        where: { id: { in: safeAdIds } },
                        data: { status: 'ACTIVE' },
                    })
                    revalidatePath('/')
                    revalidatePath('/ads')
                    revalidatePath('/dashboard/user/ads')
                }
            }
        } catch {
            // Non-blocking
        }

        recordAnalyticsEvent('email_verification_success').catch(() => {})

        return { success: true, email: user.email, name: user.name }
    } catch (err) {
        console.error('Verify email token error:', err)
        return { error: 'Verification failed due to a database error. Please try again.' }
    }
}

/**
 * Accepts a Moderator invitation token for an existing or newly registering user.
 */
export async function acceptModeratorInviteAction(currentState: any, formData: FormData) {
    const token = ((formData.get('token') as string) || '').trim()
    const nameInput = ((formData.get('name') as string) || '').trim()
    const passwordInput = (formData.get('password') as string) || ''

    if (!token) {
        return { error: 'Missing moderator invitation token.' }
    }

    let redirectDest: string | null = null

    try {
        const settingKey = `mod_invite_${token}`
        const inviteRow = await prisma.systemSetting.findUnique({
            where: { key: settingKey },
        })

        if (!inviteRow?.value) {
            return { error: 'This moderator invitation link is invalid, cancelled, or has already been accepted.' }
        }

        let inviteData: {
            email: string
            invitedBy?: string
            expiresAt?: string
        } | null = null

        try {
            inviteData = JSON.parse(inviteRow.value)
        } catch {
            inviteData = null
        }

        if (!inviteData?.email) {
            return { error: 'Invalid invitation payload.' }
        }

        if (inviteData.expiresAt && new Date(inviteData.expiresAt).getTime() < Date.now()) {
            await prisma.systemSetting.deleteMany({ where: { key: settingKey } }).catch(() => {})
            return { error: 'This moderator invitation has expired. Please ask the administrator to send a fresh invite.' }
        }

        const cleanEmail = inviteData.email.trim().toLowerCase()
        const existingUser = await prisma.user.findFirst({
            where: { email: { equals: cleanEmail, mode: 'insensitive' } },
        })

        const { recordAdminAuditLog } = await import('@/lib/audit-log')
        const { delByPattern } = await import('@/lib/redis')

        if (existingUser) {
            const targetRole = existingUser.role === 'ADMIN' ? 'ADMIN' : 'MODERATOR'
            const updated = await prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    role: targetRole,
                    emailVerified: true,
                    emailVerifyToken: null,
                    emailVerifyExpires: null,
                },
            })

            await prisma.systemSetting.deleteMany({ where: { key: settingKey } })

            await recordAdminAuditLog({
                actorId: updated.id,
                actorName: updated.name || updated.email,
                actorRole: targetRole,
                action: 'MODERATOR_INVITE_ACCEPTED',
                targetType: 'USER',
                targetId: updated.id,
                details: `${updated.email} accepted moderator invitation from ${inviteData.invitedBy || 'Admin'}`,
            })

            await delByPattern('admin:*')
            revalidatePath('/dashboard/admin/users')
            revalidatePath('/dashboard/admin')

            const currentSession = await getSession().catch(() => null)
            if (currentSession?.userId === updated.id) {
                await createSession(updated.id, targetRole, updated.name || 'Moderator')
                redirectDest = '/dashboard/moderator?tab=pending&success=Welcome+to+the+Moderation+Team!'
            } else {
                redirectDest = `/auth/login?modAccepted=true&redirect=${encodeURIComponent('/dashboard/moderator?tab=pending')}`
            }
        } else {
            if (!nameInput) {
                return { error: 'Please enter your full name to create your moderator account.' }
            }
            if (!passwordInput || passwordInput.length < 6) {
                return { error: 'Please choose a password with at least 6 characters.' }
            }

            const hashedPassword = await bcrypt.hash(passwordInput, 10)
            const newMod = await prisma.user.create({
                data: {
                    name: nameInput,
                    email: cleanEmail,
                    password: hashedPassword,
                    role: 'MODERATOR',
                    emailVerified: true,
                },
            })

            await prisma.systemSetting.deleteMany({ where: { key: settingKey } })

            await recordAdminAuditLog({
                actorId: newMod.id,
                actorName: newMod.name || newMod.email,
                actorRole: 'MODERATOR',
                action: 'MODERATOR_INVITE_ACCEPTED',
                targetType: 'USER',
                targetId: newMod.id,
                details: `New user ${newMod.email} registered & accepted moderator invitation`,
            })

            await createSession(newMod.id, 'MODERATOR', newMod.name || 'Moderator')
            await delByPattern('admin:*')
            revalidatePath('/dashboard/admin/users')
            revalidatePath('/dashboard/admin')

            redirectDest = '/dashboard/moderator?tab=pending&success=Welcome+to+the+Moderation+Team!'
        }
    } catch (err) {
        console.error('Accept moderator invite error:', err)
        return { error: 'Could not accept invitation right now. Please try again.' }
    }

    if (redirectDest) {
        redirect(redirectDest)
    }
}

