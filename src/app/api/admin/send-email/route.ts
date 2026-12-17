import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { sendVerificationEmail, sendAdminCustomEmail } from '@/lib/mail'
import { recordAdminAuditLog } from '@/lib/audit-log'
import { BASE_URL } from '@/lib/seo'

type EmailTemplateKey = 'verification' | 'photo_quality' | 'promotional' | 'account' | 'custom'

const TEMPLATE_EYEBROW_MAP: Record<EmailTemplateKey, string> = {
    verification: 'Email Verification',
    photo_quality: 'Listing Photo Guidelines',
    promotional: 'MyAdsIndia Special Update',
    account: 'Account Notice',
    custom: 'Message from MyAdsIndia',
}

export async function POST(req: NextRequest) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized: Admin access required.' }, { status: 403 })
    }

    let body: {
        userIds?: string[]
        template?: EmailTemplateKey
        subject?: string
        heading?: string
        message?: string
        ctaLabel?: string
        ctaUrl?: string
    }

    try {
        body = await req.json()
    } catch {
        return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
    }

    const userIds = Array.isArray(body.userIds)
        ? Array.from(new Set(body.userIds.filter(id => typeof id === 'string' && id.trim().length > 0)))
        : []

    if (userIds.length === 0) {
        return NextResponse.json({ error: 'Please select at least one user to email.' }, { status: 400 })
    }

    if (userIds.length > 50) {
        return NextResponse.json({ error: 'Please send to at most 50 users per batch.' }, { status: 400 })
    }

    const template: EmailTemplateKey =
        body.template && body.template in TEMPLATE_EYEBROW_MAP ? body.template : 'custom'

    const subject = (body.subject || '').trim()
    const heading = (body.heading || '').trim()
    const message = (body.message || '').trim()
    const ctaLabel = (body.ctaLabel || '').trim()
    const ctaUrl = (body.ctaUrl || '').trim()

    if (template !== 'verification') {
        if (!subject || subject.length < 3) {
            return NextResponse.json({ error: 'Please enter an email subject (minimum 3 characters).' }, { status: 400 })
        }
        if (!message || message.length < 10) {
            return NextResponse.json({ error: 'Please enter a message body (minimum 10 characters).' }, { status: 400 })
        }
    }

    const targetUsers = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: {
            id: true,
            name: true,
            email: true,
            emailVerified: true,
            emailVerifyToken: true,
            emailVerifyExpires: true,
        },
    })

    if (targetUsers.length === 0) {
        return NextResponse.json({ error: 'No matching users found.' }, { status: 404 })
    }

    let sentCount = 0
    let failedCount = 0
    const failures: Array<{ email: string; reason: string }> = []

    for (const user of targetUsers) {
        if (!user.email) {
            failedCount++
            failures.push({ email: user.id, reason: 'Missing email address' })
            continue
        }

        try {
            if (template === 'verification') {
                let verifyToken = user.emailVerifyToken
                const isExpired =
                    !verifyToken ||
                    !user.emailVerifyExpires ||
                    new Date(user.emailVerifyExpires).getTime() <= Date.now() + 60 * 60 * 1000

                if (isExpired) {
                    verifyToken = crypto.randomBytes(32).toString('hex')
                    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000)
                    await prisma.user.update({
                        where: { id: user.id },
                        data: {
                            emailVerifyToken: verifyToken,
                            emailVerifyExpires: expiry,
                        },
                    })
                }

                const verifyLink = `${BASE_URL}/auth/verify-email?token=${verifyToken}`
                const res = await sendVerificationEmail(user.email, user.name || 'User', verifyLink)
                if (res?.success) {
                    sentCount++
                } else {
                    failedCount++
                    failures.push({
                        email: user.email,
                        reason: typeof res?.error === 'string' ? res.error : 'Email provider rejected dispatch',
                    })
                }
            } else {
                const res = await sendAdminCustomEmail({
                    toEmail: user.email,
                    userName: user.name,
                    eyebrow: TEMPLATE_EYEBROW_MAP[template],
                    subject,
                    heading: heading || subject,
                    message,
                    ctaLabel: ctaLabel || undefined,
                    ctaUrl: ctaUrl || undefined,
                })
                if (res?.success) {
                    sentCount++
                } else {
                    failedCount++
                    failures.push({
                        email: user.email,
                        reason: typeof res?.error === 'string' ? res.error : 'Email provider rejected dispatch',
                    })
                }
            }
        } catch (err: any) {
            failedCount++
            failures.push({
                email: user.email,
                reason: err?.message || 'Unexpected error while sending email',
            })
        }
    }

    await recordAdminAuditLog({
        actorId: session.userId,
        actorName: session.name,
        actorRole: session.role,
        action: 'ADMIN_USER_EMAIL_SENT',
        targetType: 'USER',
        targetId: targetUsers.length === 1 ? targetUsers[0].id : `batch:${targetUsers.length}`,
        details: `Sent "${template}" email (subject: "${template === 'verification' ? 'Verify your MyAdsIndia email address' : subject}") to ${sentCount}/${targetUsers.length} selected user(s)`,
    }).catch(() => {})

    return NextResponse.json({
        success: sentCount > 0,
        sentCount,
        failedCount,
        totalRequested: targetUsers.length,
        failures,
    })
}
