'use server'

import prisma from '@/lib/prisma'
import crypto from 'crypto'
import { getSession } from '@/lib/session'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { BASE_URL, pingSearchEngines, slugify } from '@/lib/seo'
import { delByPattern, delCache } from '@/lib/redis'

function invalidateLiveAdminCaches() {
    return delCache([
        'admin:today-pulse:v2',
        'admin:live-marketplace-stats:v2',
        'admin:system-monitoring:v2',
        'admin:moderator-stats',
    ])
}
import { recordAdminAuditLog } from '@/lib/audit-log'
import {
    getBusinessGrowthReport,
    recordAnalyticsEvent,
    updateMonthlyFinancials,
    type BusinessGrowthReport,
} from '@/lib/business-intelligence'
import { sendModeratorInviteEmail } from '@/lib/mail'
import { adHasRealImage } from '@/lib/image-helper'
import { generateAndUploadAiAdImage, generateAdminCustomAiImage } from '@/lib/ai-image-generator'
import {
    addImagesToCategoryLibrary,
    deleteImageFromCategoryLibrary,
    getCategoryImageLibrary,
    restoreDeletedBuiltinCategoryImages,
    updateImageInCategoryLibrary,
    type CategoryLibraryImage,
} from '@/lib/category-images'
import {
    clearAdRejectionReason,
    clearPendingApprovalMailLock,
    clearPublishedAdMailLock,
    dispatchDueAdminPendingDigest,
    notifyUserAdPublished,
    notifyUserAdRejected,
    saveAdRejectionReason,
} from '@/lib/admin-notifications'
import { AdRejectionInput } from '@/lib/rejection-reasons'

export async function deleteUser(userId: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    if (userId === session.userId) {
        throw new Error('You cannot delete your own admin account')
    }

    try {
        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true },
        })

        // Delete related reports, favorites, ads, messages, and system settings
        await prisma.report.deleteMany({ where: { userId } })
        await prisma.favorite.deleteMany({ where: { userId } })
        await prisma.report.deleteMany({ where: { ad: { userId } } })
        await prisma.favorite.deleteMany({ where: { ad: { userId } } })
        await prisma.ad.deleteMany({ where: { userId } })
        await prisma.message.deleteMany({ where: { senderId: userId } })
        await prisma.systemSetting.deleteMany({
            where: {
                key: {
                    in: [
                        `user_plan_${userId}`,
                        `user_banned_${userId}`,
                        `user_privacy_${userId}`,
                        `user_privacy_unlocked_${userId}`,
                        `user_origin_${userId}`,
                        `user_phone_verified_${userId}`,
                        `sms_otp_${userId}`,
                    ],
                },
            },
        })
        await prisma.user.delete({ where: { id: userId } })

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'USER_DELETED',
            targetType: 'USER',
            targetId: userId,
            details: `Permanently deleted user account ${targetUser?.email || userId} (${targetUser?.name || 'User'}) and associated listings`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('home:*')
        await delByPattern('suggestions:*')
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/')
        revalidatePath('/ads')
    } catch (err) {
        console.error(err)
    }
}

export async function toggleBanUser(userId: string, banned: boolean) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    if (userId === session.userId) {
        throw new Error('You cannot ban your own admin account')
    }

    try {
        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true, role: true },
        })
        if (!targetUser) return

        const key = `user_banned_${userId}`
        if (banned) {
            const payload = JSON.stringify({
                banned: true,
                bannedAt: new Date().toISOString(),
                bannedBy: session.userId,
            })
            await prisma.systemSetting.upsert({
                where: { key },
                update: { value: payload },
                create: { key, value: payload },
            })
            // Unpublish any active/pending ads from the banned user so they disappear from public listings
            await prisma.ad.updateMany({
                where: { userId, status: { in: ['ACTIVE', 'PENDING'] } },
                data: { status: 'UNPUBLISHED' },
            })
        } else {
            await prisma.systemSetting.deleteMany({ where: { key } })
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: banned ? 'USER_BANNED' : 'USER_UNBANNED',
            targetType: 'USER',
            targetId: userId,
            details: banned
                ? `Banned account ${targetUser.email} (${targetUser.name || 'User'}) and unpublished active listings`
                : `Unbanned and restored account ${targetUser.email} (${targetUser.name || 'User'})`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('home:*')
        await delByPattern('suggestions:*')
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/')
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to toggle user ban:', err)
    }
}

export async function banUser(userId: string) {
    return toggleBanUser(userId, true)
}

export async function purgeUserSpamAds(userId: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        const targetUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true },
        })

        await prisma.report.deleteMany({ where: { ad: { userId } } })
        await prisma.favorite.deleteMany({ where: { ad: { userId } } })
        const deleted = await prisma.ad.deleteMany({ where: { userId } })

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'SPAM_ADS_PURGED',
            targetType: 'USER',
            targetId: userId,
            details: `Purged ${deleted.count} advertisements belonging to account ${targetUser?.email || userId}`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('home:*')
        await delByPattern('suggestions:*')
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/')
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to purge user spam ads:', err)
    }
}

export async function moderateAd(
    adId: string,
    status: 'ACTIVE' | 'REJECTED',
    rejectionInput?: AdRejectionInput | null
) {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        return { error: 'Unauthorized' }
    }

    try {
        const existingAd = await prisma.ad.findUnique({
            where: { id: adId },
            select: { status: true, images: true, title: true },
        })
        if (status === 'ACTIVE' && !adHasRealImage(existingAd?.images)) {
            return {
                error: `Cannot publish "${existingAd?.title || 'this ad'}" without an image. Please upload or AI-generate at least 1 photo first.`,
            }
        }
        const wasAlreadyActive = existingAd?.status === 'ACTIVE'

        const ad = await prisma.ad.update({
            where: { id: adId },
            data: { status },
        })

        await clearPendingApprovalMailLock(adId)

        let savedRejection: { label: string; message: string } | null = null
        if (status === 'REJECTED') {
            await clearPublishedAdMailLock(adId)
            const stored = await saveAdRejectionReason(
                adId,
                rejectionInput,
                session.name || session.role
            )
            savedRejection = { label: stored.label, message: stored.message }
        } else {
            await clearAdRejectionReason(adId)
        }

        recordAnalyticsEvent(status === 'ACTIVE' ? 'ad_approval' : 'ad_rejection').catch(() => {})

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: status === 'ACTIVE' ? 'AD_APPROVED' : 'AD_REJECTED',
            targetType: 'AD',
            targetId: adId,
            details:
                status === 'ACTIVE'
                    ? `Approved advertisement "${ad.title}" (${ad.category})`
                    : `Rejected advertisement "${ad.title}" (${ad.category}) — Reason: ${savedRejection?.label || 'Policy/Quality'}`,
        })

        if (session.role === 'MODERATOR') {
            await prisma.moderatorAction.create({
                data: {
                    moderatorId: session.userId,
                    actionType: status === 'ACTIVE' ? 'APPROVED' : 'REJECTED',
                    adId: adId,
                    adTitle: ad.title,
                },
            })
        }

        await invalidateLiveAdminCaches()
        await delByPattern('home:*')
        await delByPattern('suggestions:*')
        revalidatePath('/')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/user')
        revalidatePath('/dashboard/user/ads')
        revalidatePath(`/dashboard/user/ads/${adId}/edit`)
        revalidatePath('/ads')
        revalidatePath(`/ads/${ad.slug || adId}`)
        if (ad.category) {
            revalidatePath(`/ads/category/${slugify(ad.category)}`)
        }
        if (ad.state) {
            revalidatePath(`/ads/state/${slugify(ad.state)}`)
        }

        if (status === 'ACTIVE' && ad) {
            const adPath = `/ads/${ad.slug || ad.id}`
            const categoryPath = `/ads/category/${slugify(ad.category)}`
            const statePath = ad.state ? `/ads/state/${slugify(ad.state)}` : null
            const comboPath =
                ad.category && ad.state
                    ? `/ads/category/${slugify(ad.category)}/state/${slugify(ad.state)}`
                    : null

            const urlsToPing = [adPath, categoryPath, statePath, comboPath, '/'].filter(Boolean) as string[]
            pingSearchEngines(urlsToPing, { forceProduction: true })
            if (!wasAlreadyActive) {
                after(async () => {
                    await notifyUserAdPublished(ad.id)
                })
            }
        } else if (status === 'REJECTED' && ad && savedRejection) {
            const { label, message } = savedRejection
            after(async () => {
                await notifyUserAdRejected({
                    adId: ad.id,
                    reasonLabel: label,
                    reasonMessage: message,
                })
            })
        }

        return { success: true }
    } catch {
        return { error: 'Failed to update ad status' }
    }
}

const ALLOWED_ROLES = ['USER', 'PREMIUM', 'MODERATOR', 'ADMIN']
const ALLOWED_MEMBERSHIP_PLANS = ['SMART_SELLER', 'PRO_SELLER', 'BUSINESS_HUB']

export async function updateUserRoleAndMembership(userId: string, selection: string): Promise<void> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    if (userId === session.userId && selection !== 'ADMIN') {
        return
    }

    const normalized = (selection || '').trim().toUpperCase()
    let targetRole = 'USER'
    let targetPlan: string | null = null

    if (normalized === 'USER' || normalized === 'FREE') {
        targetRole = 'USER'
        targetPlan = null
    } else if (ALLOWED_MEMBERSHIP_PLANS.includes(normalized)) {
        targetRole = 'PREMIUM'
        targetPlan = normalized
    } else if (normalized === 'PREMIUM') {
        targetRole = 'PREMIUM'
        targetPlan = 'PRO_SELLER'
    } else if (normalized === 'MODERATOR') {
        targetRole = 'MODERATOR'
        targetPlan = null
    } else if (normalized === 'ADMIN') {
        targetRole = 'ADMIN'
        targetPlan = null
    } else {
        return
    }

    try {
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                role: targetRole,
                ...(targetRole === 'MODERATOR' || targetRole === 'ADMIN' ? { emailVerified: true } : {}),
            },
        })

        const planKey = `user_plan_${userId}`
        const privacyUnlockKey = `user_privacy_unlocked_${userId}`

        if (targetPlan) {
            const payload = JSON.stringify({
                planType: targetPlan,
                assignedByAdminId: session.userId,
                updatedAt: new Date().toISOString(),
            })
            await Promise.all([
                prisma.systemSetting.upsert({
                    where: { key: planKey },
                    update: { value: payload },
                    create: { key: planKey, value: payload },
                }),
                prisma.systemSetting.upsert({
                    where: { key: privacyUnlockKey },
                    update: { value: payload },
                    create: { key: privacyUnlockKey, value: payload },
                }),
            ])
        } else if (targetRole === 'USER') {
            await prisma.systemSetting.deleteMany({
                where: { key: planKey },
            })
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'USER_ROLE_MEMBERSHIP_UPDATED',
            targetType: 'USER',
            targetId: userId,
            details: `Updated ${updatedUser.email} to role ${targetRole}${targetPlan ? ` (Membership: ${targetPlan})` : ''}`,
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin/moderators')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/user')
        revalidatePath('/dashboard/user/post')
    } catch (err) {
        console.error('Failed to update user role/membership', err)
    }
}

export async function changeUserRole(userId: string, role: string) {
    if (!ALLOWED_ROLES.includes(role) && !ALLOWED_MEMBERSHIP_PLANS.includes(role)) {
        return { error: 'Invalid user role specified.' }
    }
    return updateUserRoleAndMembership(userId, role)
}

export async function inviteModeratorByEmail(formData: FormData): Promise<{
    ok: boolean
    emailSent?: boolean
    inviteLink?: string
    email?: string
    message: string
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, message: 'Unauthorized: Admin access required.' }
    }

    const rawEmail = ((formData.get('email') as string) || '').trim().toLowerCase()
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        return { ok: false, message: 'Please enter a valid email address.' }
    }

    try {
        const existingUser = await prisma.user.findFirst({
            where: { email: { equals: rawEmail, mode: 'insensitive' } },
            select: { id: true, name: true, email: true, role: true },
        })

        if (existingUser?.role === 'ADMIN') {
            return { ok: false, message: `${rawEmail} is already an Administrator.` }
        }
        if (existingUser?.role === 'MODERATOR') {
            return { ok: false, message: `${rawEmail} is already an active Moderator.` }
        }

        // Remove any previous pending invites for the same email
        const oldInvites = await prisma.systemSetting.findMany({
            where: { key: { startsWith: 'mod_invite_' } },
        })
        const keysToDelete: string[] = []
        for (const row of oldInvites) {
            try {
                const parsed = JSON.parse(row.value)
                if (parsed?.email && String(parsed.email).toLowerCase() === rawEmail) {
                    keysToDelete.push(row.key)
                }
            } catch {
                // ignore malformed
            }
        }
        if (keysToDelete.length > 0) {
            await prisma.systemSetting.deleteMany({ where: { key: { in: keysToDelete } } })
        }

        const token = crypto.randomBytes(32).toString('hex')
        const createdAt = new Date().toISOString()
        const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
        const inviteLink = `${BASE_URL}/auth/accept-moderator?token=${token}`

        const payload = JSON.stringify({
            token,
            email: rawEmail,
            userName: existingUser?.name || null,
            userExists: Boolean(existingUser),
            invitedBy: session.name || 'Admin',
            invitedById: session.userId,
            createdAt,
            expiresAt,
        })

        await prisma.systemSetting.upsert({
            where: { key: `mod_invite_${token}` },
            update: { value: payload },
            create: { key: `mod_invite_${token}`, value: payload },
        })

        const mailResult = await sendModeratorInviteEmail({
            toEmail: rawEmail,
            userName: existingUser?.name || null,
            inviteLink,
            invitedByName: session.name || 'MyAdsIndia Admin',
        })

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'MODERATOR_INVITE_SENT',
            targetType: 'USER',
            targetId: existingUser?.id || rawEmail,
            details: `Sent Moderator invitation to ${rawEmail}${mailResult?.success ? ' via email' : ' (link generated)'}`,
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin')

        return {
            ok: true,
            emailSent: Boolean(mailResult?.success),
            inviteLink,
            email: rawEmail,
            message: mailResult?.success
                ? `Invitation email sent to ${rawEmail}! Once they click Accept, their account will become a Moderator.`
                : `Invitation created for ${rawEmail}. Copy & share the invite link below (email delivery service not configured).`,
        }
    } catch (err) {
        console.error('Failed to invite moderator by email:', err)
        return { ok: false, message: 'Failed to create moderator invitation. Please try again.' }
    }
}

export async function cancelModeratorInvite(token: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, message: 'Unauthorized' }
    }

    try {
        const settingKey = `mod_invite_${token}`
        const existing = await prisma.systemSetting.findUnique({ where: { key: settingKey } })
        let invitedEmail = token.slice(0, 8)
        if (existing?.value) {
            try {
                invitedEmail = JSON.parse(existing.value)?.email || invitedEmail
            } catch {
                // ignore
            }
        }
        await prisma.systemSetting.deleteMany({ where: { key: settingKey } })

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'MODERATOR_INVITE_CANCELLED',
            targetType: 'USER',
            targetId: invitedEmail,
            details: `Cancelled pending moderator invitation for ${invitedEmail}`,
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin')
        return { ok: true }
    } catch (err) {
        console.error('Failed to cancel moderator invite:', err)
        return { ok: false, message: 'Failed to cancel invitation.' }
    }
}

export async function createCategory(name: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    if (!name || name.trim() === '') return { error: 'Category name is required' }

    try {
        const slug = slugify(name)
        const created = await prisma.category.create({
            data: {
                name: name.trim(),
                slug,
            },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CATEGORY_CREATED',
            targetType: 'CATEGORY',
            targetId: created.id,
            details: `Created category "${created.name}" (/${created.slug})`,
        })
        revalidatePath('/dashboard/admin/categories')
        revalidatePath('/')
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to create category', err)
        return { error: 'Category already exists or creation failed' }
    }
}

export async function deleteCategory(id: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        const deleted = await prisma.category.delete({
            where: { id },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CATEGORY_DELETED',
            targetType: 'CATEGORY',
            targetId: id,
            details: `Deleted category "${deleted.name}"`,
        })
        revalidatePath('/dashboard/admin/categories')
        revalidatePath('/')
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to delete category', err)
    }
}

export async function updateCategory(id: string, name: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    if (!name || name.trim() === '') return { error: 'Category name is required' }

    try {
        const slug = slugify(name)
        const updated = await prisma.category.update({
            where: { id },
            data: {
                name: name.trim(),
                slug,
            },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CATEGORY_UPDATED',
            targetType: 'CATEGORY',
            targetId: id,
            details: `Renamed category to "${updated.name}" (/${updated.slug})`,
        })
        revalidatePath('/dashboard/admin/categories')
        revalidatePath('/')
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to update category', err)
        return { error: 'Category update failed' }
    }
}

export async function updateCategorySubcategories(formData: FormData) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    const categoryName = (formData.get('categoryName') as string)?.trim()
    const rawSubs = (formData.get('subcategories') as string)?.trim() || ''
    if (!categoryName) return

    const subList = rawSubs
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)

    try {
        const key = 'custom_subcategories_json'
        const existing = await prisma.systemSetting.findUnique({ where: { key } })
        let map: Record<string, string[]> = {}
        if (existing?.value) {
            try {
                map = JSON.parse(existing.value)
            } catch {
                map = {}
            }
        }
        map[categoryName] = subList

        await prisma.systemSetting.upsert({
            where: { key },
            update: { value: JSON.stringify(map) },
            create: { key, value: JSON.stringify(map) },
        })

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'SUBCATEGORIES_UPDATED',
            targetType: 'CATEGORY',
            targetId: categoryName,
            details: `Updated subcategories for "${categoryName}" (${subList.length} subcategories)`,
        })

        revalidatePath('/dashboard/admin/categories')
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to update subcategories:', err)
    }
}

export async function updateSystemSetting(formData: FormData) {
    const session = await getSession()
    const key = formData.get('key') as string
    const value = formData.get('value') as string

    if (!session || (session.role !== 'ADMIN' && (session.role !== 'MODERATOR' || key !== 'ads_auto_approve'))) {
        throw new Error('Unauthorized')
    }

    if (!key || value === null || value === undefined) return

    try {
        await prisma.systemSetting.upsert({
            where: { key },
            update: { value },
            create: { key, value },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'SYSTEM_SETTING_UPDATED',
            targetType: 'SETTING',
            targetId: key,
            details: `Updated system setting "${key}" to "${value.slice(0, 80)}"`,
        })

        if (
            key === 'admin_pending_email_interval_minutes' ||
            (key === 'admin_pending_email_alerts' && value === 'true')
        ) {
            after(() => {
                dispatchDueAdminPendingDigest({ reason: 'setting_changed' }).catch(() => {})
            })
        }

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        await delByPattern('home:*')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/user/post')
        revalidatePath('/', 'layout')
        revalidatePath('/ads')
        revalidatePath('/api/system/settings')
    } catch (err) {
        console.error('Failed to update system setting', err)
    }
}

export async function sendPendingDigestNowAction(): Promise<{
    ok: boolean
    sent: boolean
    pendingCount: number
    message: string
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, sent: false, pendingCount: 0, message: 'Unauthorized: Admin access required.' }
    }

    const res = await dispatchDueAdminPendingDigest({ force: true, reason: 'manual_admin_trigger' })
    if (res.pendingCount <= 0) {
        return {
            ok: true,
            sent: false,
            pendingCount: 0,
            message: 'No pending ads in the queue right now — nothing to send.',
        }
    }
    if (res.sent) {
        return {
            ok: true,
            sent: true,
            pendingCount: res.pendingCount,
            message: `✓ Sent 1 consolidated digest email covering ${res.pendingCount} pending ad${res.pendingCount === 1 ? '' : 's'}.`,
        }
    }
    return {
        ok: false,
        sent: false,
        pendingCount: res.pendingCount,
        message: 'Could not send digest right now (check Resend configuration or try again in a moment).',
    }
}

export async function updateRazorpaySettings(
    formData: FormData
): Promise<{ ok: boolean; verified: boolean; message: string }> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, verified: false, message: 'Unauthorized: Admin access required.' }
    }

    const keyId = ((formData.get('razorpayKeyId') as string) || '').trim()
    const keySecret = ((formData.get('razorpayKeySecret') as string) || '').trim()

    if (!keyId) {
        return { ok: false, verified: false, message: 'Please enter a valid Razorpay Key ID.' }
    }

    try {
        const upserts = [
            prisma.systemSetting.upsert({
                where: { key: 'razorpay_key_id' },
                update: { value: keyId },
                create: { key: 'razorpay_key_id', value: keyId },
            }),
        ]

        if (keySecret) {
            upserts.push(
                prisma.systemSetting.upsert({
                    where: { key: 'razorpay_key_secret' },
                    update: { value: keySecret },
                    create: { key: 'razorpay_key_secret', value: keySecret },
                })
            )
        }

        await prisma.$transaction(upserts)

        const { invalidateRazorpayCredentialCache, createRazorpayClient } = await import('@/lib/razorpay')
        invalidateRazorpayCredentialCache()

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'SYSTEM_SETTING_UPDATED',
            targetType: 'SETTING',
            targetId: 'razorpay_credentials',
            details: `Updated Razorpay Key ID (${keyId.slice(0, 12)}...)`,
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin')
        revalidatePath('/pricing')

        // Live-verify saved credentials with Razorpay API immediately
        try {
            const { client } = await createRazorpayClient()
            await client.orders.all({ count: 1 })
            return {
                ok: true,
                verified: true,
                message: 'Saved & verified! Razorpay API connection is active and ready for payments.',
            }
        } catch (verifyErr: any) {
            if (verifyErr?.statusCode === 401) {
                return {
                    ok: true,
                    verified: false,
                    message:
                        'Saved, but Razorpay rejected this Key ID / Secret (401). Generate active keys in Razorpay Dashboard → Settings → API Keys and paste both fields.',
                }
            }
            return {
                ok: true,
                verified: false,
                message:
                    verifyErr?.message ||
                    'Keys saved, but please ensure both Key ID and Key Secret are entered.',
            }
        }
    } catch (err) {
        console.error('Failed to update Razorpay settings:', err)
        return { ok: false, verified: false, message: 'Database error saving Razorpay keys.' }
    }
}

export async function updateAiModerationSettings(formData: FormData): Promise<{
    ok: boolean
    verified: boolean
    message: string
    slots?: import('@/lib/ai-moderation').AiKeySlotPublic[]
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, verified: false, message: 'Unauthorized: Admin access required.' }
    }

    const rawLabel = ((formData.get('aiKeyLabel') as string) || '').trim()
    const rawProvider = ((formData.get('aiProvider') as string) || 'gemini').trim().toLowerCase()
    const selectedModelField = ((formData.get('aiModel') as string) || 'auto').trim() || 'auto'
    const customModelField = ((formData.get('customAiModel') as string) || '').trim().replace(/^models\//, '')
    const rawModel =
        selectedModelField === '__custom__' ? customModelField || 'auto' : selectedModelField
    const rawCustomInstructions = ((formData.get('aiCustomInstructions') as string) || '').trim()
    const hasCustomInstructionsField = formData.has('aiCustomInstructions')
    const rawKey = ((formData.get('aiApiKey') as string) || '').trim()
    const makePrimary = formData.get('makePrimary') === 'true'
    const enableToggle = formData.get('aiEnabled')

    try {
        const {
            detectProviderFromKey,
            testAiModerationConnection,
            getAiModerationConfig,
            normalizeAiKeySlots,
            toPublicAiSlot,
        } = await import('@/lib/ai-moderation')

        const existingConfig = await getAiModerationConfig()
        let pool = [...existingConfig.slots]
        const effectiveCustomInstructions = hasCustomInstructionsField
            ? rawCustomInstructions
            : existingConfig.customInstructions

        if (!rawKey && pool.length === 0) {
            return {
                ok: false,
                verified: false,
                message: 'Please paste an AI API Key first (Google Gemini AIza.../AQ..., Groq gsk_..., or OpenAI sk-...).',
                slots: [],
            }
        }

        let targetSlotId = ''

        if (rawKey) {
            const detectedProvider = detectProviderFromKey(rawKey, rawProvider)
            const defaultLabel =
                rawLabel ||
                (detectedProvider === 'gemini'
                    ? rawKey.startsWith('AQ.')
                        ? 'Gemini Paid (Vertex)'
                        : 'Google Gemini'
                    : detectedProvider === 'groq'
                    ? 'Groq Cloud'
                    : 'OpenAI')

            const existingIdx = pool.findIndex(s => s.apiKey.trim() === rawKey)
            const shouldBePrimary = makePrimary || pool.length === 0

            if (shouldBePrimary) {
                pool = pool.map(s => ({ ...s, isPrimary: false }))
            }

            if (existingIdx !== -1) {
                targetSlotId = pool[existingIdx].id
                pool[existingIdx] = {
                    ...pool[existingIdx],
                    label: rawLabel || pool[existingIdx].label,
                    provider: detectedProvider,
                    model: rawModel,
                    enabled: true,
                    isPrimary: shouldBePrimary ? true : pool[existingIdx].isPrimary,
                }
            } else {
                targetSlotId = `slot_${Date.now()}`
                pool.push({
                    id: targetSlotId,
                    label: defaultLabel,
                    provider: detectedProvider,
                    model: rawModel,
                    apiKey: rawKey,
                    enabled: true,
                    isPrimary: shouldBePrimary,
                })
            }
        } else if (pool.length > 0) {
            // No new key pasted -> update Primary slot's model / custom instructions
            const primaryIdx = pool.findIndex(s => s.isPrimary) !== -1 ? pool.findIndex(s => s.isPrimary) : 0
            targetSlotId = pool[primaryIdx].id
            if (formData.has('aiModel')) {
                pool[primaryIdx] = {
                    ...pool[primaryIdx],
                    model: rawModel,
                }
            }
        }

        pool = normalizeAiKeySlots(pool)
        const testedSlot = pool.find(s => s.id === targetSlotId) || pool[0]

        const verifyRes = await testAiModerationConnection(
            testedSlot.provider,
            testedSlot.apiKey,
            testedSlot.model,
            effectiveCustomInstructions,
            testedSlot.label
        )

        pool = pool.map(s =>
            s.id === testedSlot.id
                ? {
                      ...s,
                      lastStatus: verifyRes.ok ? 'ok' : 'error',
                      lastTestedAt: new Date().toISOString(),
                  }
                : s
        )
        pool = normalizeAiKeySlots(pool)
        const primarySlot = pool.find(s => s.isPrimary) || pool[0]

        const upserts = [
            prisma.systemSetting.upsert({
                where: { key: 'ai_keys_pool_json' },
                update: { value: JSON.stringify(pool) },
                create: { key: 'ai_keys_pool_json', value: JSON.stringify(pool) },
            }),
            prisma.systemSetting.upsert({
                where: { key: 'ai_provider' },
                update: { value: primarySlot.provider },
                create: { key: 'ai_provider', value: primarySlot.provider },
            }),
            prisma.systemSetting.upsert({
                where: { key: 'ai_model' },
                update: { value: primarySlot.model },
                create: { key: 'ai_model', value: primarySlot.model },
            }),
            prisma.systemSetting.upsert({
                where: { key: 'ai_api_key' },
                update: { value: primarySlot.apiKey },
                create: { key: 'ai_api_key', value: primarySlot.apiKey },
            }),
        ]

        if (hasCustomInstructionsField) {
            upserts.push(
                prisma.systemSetting.upsert({
                    where: { key: 'ai_custom_instructions' },
                    update: { value: rawCustomInstructions },
                    create: { key: 'ai_custom_instructions', value: rawCustomInstructions },
                })
            )
        }

        if (enableToggle !== null && enableToggle !== undefined) {
            const enabledVal = enableToggle === 'true' ? 'true' : 'false'
            upserts.push(
                prisma.systemSetting.upsert({
                    where: { key: 'ai_auto_approve_enabled' },
                    update: { value: enabledVal },
                    create: { key: 'ai_auto_approve_enabled', value: enabledVal },
                })
            )
        }

        await prisma.$transaction(upserts)

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'AI_MODERATION_SETTINGS_UPDATED',
            targetType: 'SETTING',
            targetId: 'ai_moderation',
            details: `Saved AI key "${testedSlot.label}" (${testedSlot.provider.toUpperCase()}, total keys: ${pool.length})`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/moderator')

        return {
            ok: true,
            verified: verifyRes.ok,
            message: verifyRes.ok
                ? `Saved "${testedSlot.label}"! ${verifyRes.message}`
                : `Key "${testedSlot.label}" saved in pool, but test failed: ${verifyRes.message}`,
            slots: pool.map(toPublicAiSlot),
        }
    } catch (err) {
        console.error('Failed to save AI moderation settings:', err)
        return { ok: false, verified: false, message: 'Database error while saving AI settings.' }
    }
}

export async function selectPrimaryAiKeySlot(slotId: string): Promise<{
    ok: boolean
    message: string
    slots?: import('@/lib/ai-moderation').AiKeySlotPublic[]
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, message: 'Unauthorized' }
    }

    try {
        const { getAiModerationConfig, normalizeAiKeySlots, toPublicAiSlot } = await import('@/lib/ai-moderation')
        const config = await getAiModerationConfig()
        const updated = normalizeAiKeySlots(
            config.slots.map(s => ({
                ...s,
                isPrimary: s.id === slotId,
                enabled: s.id === slotId ? true : s.enabled,
            }))
        )
        const primary = updated.find(s => s.isPrimary) || updated[0]
        if (!primary) return { ok: false, message: 'Key slot not found.' }

        await prisma.$transaction([
            prisma.systemSetting.upsert({
                where: { key: 'ai_keys_pool_json' },
                update: { value: JSON.stringify(updated) },
                create: { key: 'ai_keys_pool_json', value: JSON.stringify(updated) },
            }),
            prisma.systemSetting.upsert({
                where: { key: 'ai_provider' },
                update: { value: primary.provider },
                create: { key: 'ai_provider', value: primary.provider },
            }),
            prisma.systemSetting.upsert({
                where: { key: 'ai_model' },
                update: { value: primary.model },
                create: { key: 'ai_model', value: primary.model },
            }),
            prisma.systemSetting.upsert({
                where: { key: 'ai_api_key' },
                update: { value: primary.apiKey },
                create: { key: 'ai_api_key', value: primary.apiKey },
            }),
        ])

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        revalidatePath('/dashboard/admin')

        return {
            ok: true,
            message: `"${primary.label}" is now set as Primary (1st choice). Other keys remain active as automatic failover backups.`,
            slots: updated.map(toPublicAiSlot),
        }
    } catch (err) {
        console.error('Failed to select primary AI key slot:', err)
        return { ok: false, message: 'Failed to switch primary AI key.' }
    }
}

export async function deleteAiKeySlot(slotId: string): Promise<{
    ok: boolean
    message: string
    slots?: import('@/lib/ai-moderation').AiKeySlotPublic[]
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, message: 'Unauthorized' }
    }

    try {
        const { getAiModerationConfig, normalizeAiKeySlots, toPublicAiSlot } = await import('@/lib/ai-moderation')
        const config = await getAiModerationConfig()
        const remaining = normalizeAiKeySlots(config.slots.filter(s => s.id !== slotId))
        const primary = remaining.find(s => s.isPrimary) || remaining[0] || null

        if (remaining.length === 0) {
            await prisma.systemSetting.deleteMany({
                where: { key: { in: ['ai_keys_pool_json', 'ai_api_key'] } },
            })
        } else if (primary) {
            await prisma.$transaction([
                prisma.systemSetting.upsert({
                    where: { key: 'ai_keys_pool_json' },
                    update: { value: JSON.stringify(remaining) },
                    create: { key: 'ai_keys_pool_json', value: JSON.stringify(remaining) },
                }),
                prisma.systemSetting.upsert({
                    where: { key: 'ai_provider' },
                    update: { value: primary.provider },
                    create: { key: 'ai_provider', value: primary.provider },
                }),
                prisma.systemSetting.upsert({
                    where: { key: 'ai_model' },
                    update: { value: primary.model },
                    create: { key: 'ai_model', value: primary.model },
                }),
                prisma.systemSetting.upsert({
                    where: { key: 'ai_api_key' },
                    update: { value: primary.apiKey },
                    create: { key: 'ai_api_key', value: primary.apiKey },
                }),
            ])
        }

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        revalidatePath('/dashboard/admin')

        return {
            ok: true,
            message:
                remaining.length > 0
                    ? `Key removed. "${primary?.label}" is active as Primary.`
                    : 'All saved AI API keys have been removed.',
            slots: remaining.map(toPublicAiSlot),
        }
    } catch (err) {
        console.error('Failed to delete AI key slot:', err)
        return { ok: false, message: 'Failed to remove AI key.' }
    }
}

export async function testSavedAiKeySlot(slotId: string): Promise<{
    ok: boolean
    verified: boolean
    message: string
    slots?: import('@/lib/ai-moderation').AiKeySlotPublic[]
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, verified: false, message: 'Unauthorized' }
    }

    try {
        const { getAiModerationConfig, testAiModerationConnection, normalizeAiKeySlots, toPublicAiSlot } =
            await import('@/lib/ai-moderation')
        const config = await getAiModerationConfig()
        const target = config.slots.find(s => s.id === slotId)
        if (!target) {
            return { ok: false, verified: false, message: 'Saved key slot not found.' }
        }

        const res = await testAiModerationConnection(
            target.provider,
            target.apiKey,
            target.model,
            config.customInstructions,
            target.label
        )

        const updated = normalizeAiKeySlots(
            config.slots.map(s =>
                s.id === slotId
                    ? {
                          ...s,
                          lastStatus: res.ok ? 'ok' : 'error',
                          lastTestedAt: new Date().toISOString(),
                      }
                    : s
            )
        )

        await prisma.systemSetting.upsert({
            where: { key: 'ai_keys_pool_json' },
            update: { value: JSON.stringify(updated) },
            create: { key: 'ai_keys_pool_json', value: JSON.stringify(updated) },
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin')

        return {
            ok: true,
            verified: res.ok,
            message: res.ok ? `[${target.label}] ${res.message}` : `[${target.label}] Test failed: ${res.message}`,
            slots: updated.map(toPublicAiSlot),
        }
    } catch (err) {
        console.error('Failed to test saved AI key slot:', err)
        return { ok: false, verified: false, message: 'Error testing saved AI key.' }
    }
}

export async function updateSmsGatewaySettings(formData: FormData): Promise<{
    ok: boolean
    tested: boolean
    message: string
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, tested: false, message: 'Unauthorized: Admin access required.' }
    }

    const rawProvider = ((formData.get('smsProvider') as string) || 'fast2sms').trim().toLowerCase()
    const rawApiKey = ((formData.get('smsApiKey') as string) || '').trim()
    const senderId = ((formData.get('smsSenderId') as string) || '').trim()
    const fromNumber = ((formData.get('smsFromNumber') as string) || '').trim()
    const testPhone = ((formData.get('testPhone') as string) || '').trim()

    try {
        const { getSmsGatewayConfig, dispatchSmsOtp } = await import('@/lib/sms')
        const existing = await getSmsGatewayConfig()
        const effectiveKey = rawApiKey || existing.apiKey
        const provider =
            rawProvider === '2factor' || rawProvider === 'msg91' || rawProvider === 'twilio'
                ? rawProvider
                : 'fast2sms'

        if (!effectiveKey) {
            return {
                ok: false,
                tested: false,
                message: 'Please enter your SMS Gateway API Key / Auth Token.',
            }
        }

        if (provider === 'twilio' && (!senderId || !fromNumber)) {
            return {
                ok: false,
                tested: false,
                message: 'For Twilio, please provide both Account SID and From Phone Number.',
            }
        }

        const entries = [
            { key: 'sms_provider', value: provider },
            { key: 'sms_sender_id', value: senderId },
            { key: 'sms_from_number', value: fromNumber },
        ]
        if (rawApiKey) {
            entries.push({ key: 'sms_api_key', value: rawApiKey })
        }

        await prisma.$transaction(
            entries.map(e =>
                prisma.systemSetting.upsert({
                    where: { key: e.key },
                    update: { value: e.value },
                    create: { key: e.key, value: e.value },
                })
            )
        )

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'SMS_SETTINGS_UPDATED',
            targetType: 'SETTING',
            targetId: 'sms_gateway',
            details: `Updated SMS Gateway configuration (Provider: ${provider.toUpperCase()})`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/user/post')
        revalidatePath('/dashboard/user/profile')

        if (testPhone) {
            const testOtp = String(crypto.randomInt(100000, 1000000))
            const sendRes = await dispatchSmsOtp(testPhone, testOtp, {
                provider,
                apiKey: effectiveKey,
                senderId,
                fromNumber,
            })
            if (!sendRes.ok) {
                return {
                    ok: true,
                    tested: false,
                    message: `Settings saved, but test SMS failed: ${sendRes.error}`,
                }
            }
            return {
                ok: true,
                tested: true,
                message: `Saved & verified! Test OTP (${testOtp}) dispatched to ${testPhone}.`,
            }
        }

        return {
            ok: true,
            tested: true,
            message: `SMS Gateway (${provider.toUpperCase()}) keys saved! Enter a test number if you want to send a live test OTP.`,
        }
    } catch (err) {
        console.error('Failed to update SMS settings:', err)
        return { ok: false, tested: false, message: 'Database error saving SMS settings.' }
    }
}

export async function toggleUserPhoneVerification(userId: string, verified: boolean) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true, phone: true },
        })
        if (!user) return

        const key = `user_phone_verified_${userId}`
        if (verified && user.phone) {
            const { normalizePhoneNumber } = await import('@/lib/sms')
            const norm = normalizePhoneNumber(user.phone)
            const phoneToSave = norm.valid ? norm.e164 : user.phone.trim()
            await prisma.systemSetting.upsert({
                where: { key },
                update: {
                    value: JSON.stringify({
                        verified: true,
                        phone: phoneToSave,
                        verifiedAt: new Date().toISOString(),
                        verifiedByAdmin: session.userId,
                    }),
                },
                create: {
                    key,
                    value: JSON.stringify({
                        verified: true,
                        phone: phoneToSave,
                        verifiedAt: new Date().toISOString(),
                        verifiedByAdmin: session.userId,
                    }),
                },
            })
        } else {
            await prisma.systemSetting.deleteMany({ where: { key } })
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: verified ? 'USER_PHONE_VERIFIED_MANUALLY' : 'USER_PHONE_UNVERIFIED_MANUALLY',
            targetType: 'USER',
            targetId: userId,
            details: `${verified ? 'Manually verified' : 'Marked unverified'} phone number for ${user.email}`,
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin')
    } catch (err) {
        console.error('Failed to toggle user phone verification:', err)
    }
}

export async function updateCodeInjectionSettings(payload: {
    headerCode: string
    footerCode: string
    headerEnabled: boolean
    footerEnabled: boolean
}) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { error: 'Unauthorized: Admin access required.' }
    }

    try {
        const entries = [
            { key: 'custom_header_code', value: payload.headerCode ?? '' },
            { key: 'custom_footer_code', value: payload.footerCode ?? '' },
            { key: 'custom_header_enabled', value: payload.headerEnabled ? 'true' : 'false' },
            { key: 'custom_footer_enabled', value: payload.footerEnabled ? 'true' : 'false' },
        ]

        await prisma.$transaction(
            entries.map(entry =>
                prisma.systemSetting.upsert({
                    where: { key: entry.key },
                    update: { value: entry.value },
                    create: { key: entry.key, value: entry.value },
                })
            )
        )

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CODE_INJECTION_UPDATED',
            targetType: 'CODE_INJECTION',
            details: `Updated custom Header (${payload.headerEnabled ? 'ON' : 'OFF'}) and Footer (${payload.footerEnabled ? 'ON' : 'OFF'}) code injection`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        await delByPattern('home:*')
        revalidatePath('/dashboard/admin')
        revalidatePath('/', 'layout')
        revalidatePath('/ads')
        revalidatePath('/api/system/settings')

        return { success: true }
    } catch (err) {
        console.error('Failed to update code injection settings:', err)
        return { error: 'Failed to save header and footer code settings.' }
    }
}

export async function toggleAutoApprove(formData: FormData) {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        throw new Error('Unauthorized')
    }

    const enabled = formData.get('enabled') === 'true' ? 'true' : 'false'

    try {
        await prisma.systemSetting.upsert({
            where: { key: 'ads_auto_approve' },
            update: { value: enabled },
            create: { key: 'ads_auto_approve', value: enabled },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'AUTO_APPROVE_TOGGLED',
            targetType: 'SETTING',
            targetId: 'ads_auto_approve',
            details: `Set automatic advertisement approval to ${enabled === 'true' ? 'ENABLED' : 'MANUAL REVIEW'}`,
        })

        await invalidateLiveAdminCaches()
        await delByPattern('system:*')
        await delByPattern('home:*')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/', 'layout')
        revalidatePath('/ads')
        revalidatePath('/api/system/settings')
    } catch (err) {
        console.error('Failed to toggle auto approval setting', err)
    }
}

export async function getVisitorLocationData(dateFilter: 'today' | 'yesterday' | '7days' | 'all') {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        return []
    }

    try {
        let gteDate: Date | null = null
        let lteDate: Date | null = null

        if (dateFilter === 'today') {
            gteDate = new Date()
            gteDate.setHours(0, 0, 0, 0)
        } else if (dateFilter === 'yesterday') {
            gteDate = new Date()
            gteDate.setDate(gteDate.getDate() - 1)
            gteDate.setHours(0, 0, 0, 0)
            lteDate = new Date()
            lteDate.setDate(lteDate.getDate() - 1)
            lteDate.setHours(23, 59, 59, 999)
        } else if (dateFilter === '7days') {
            gteDate = new Date()
            gteDate.setDate(gteDate.getDate() - 7)
            gteDate.setHours(0, 0, 0, 0)
        }

        const whereCondition: any = {}
        if (gteDate || lteDate) {
            whereCondition.createdAt = {}
            if (gteDate) whereCondition.createdAt.gte = gteDate
            if (lteDate) whereCondition.createdAt.lte = lteDate
        }

        const pageViews = await prisma.pageView.findMany({
            where: whereCondition,
            select: {
                location: true,
                ip: true,
                createdAt: true,
            },
        })

        const locMap: Record<string, { location: string; count: number; ips: Set<string> }> = {}

        pageViews.forEach(pv => {
            const loc = pv.location || 'Localhost (India)'
            if (!locMap[loc]) {
                locMap[loc] = { location: loc, count: 0, ips: new Set() }
            }
            locMap[loc].count++
            if (pv.ip) locMap[loc].ips.add(pv.ip)
        })

        return Object.values(locMap)
            .map(item => ({
                location: item.location,
                views: item.count,
                visitors: item.ips.size || 1,
            }))
            .sort((a, b) => b.views - a.views)
    } catch (err) {
        console.error('Failed to get visitor location analytics:', err)
        return []
    }
}

export async function saveMonthlyFinancialsAction(formData: FormData) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        throw new Error('Unauthorized')
    }

    const monthKey = (formData.get('monthKey') as string)?.trim()
    const adsenseRevenue = parseFloat((formData.get('adsenseRevenue') as string) || '0') || 0
    const featuredAdRevenue = parseFloat((formData.get('featuredAdRevenue') as string) || '0') || 0
    const serverExpenses = parseFloat((formData.get('serverExpenses') as string) || '0') || 0

    if (!monthKey) return

    try {
        await updateMonthlyFinancials(monthKey, {
            adsenseRevenue,
            featuredAdRevenue,
            serverExpenses,
        })

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'MONTHLY_FINANCIALS_UPDATED',
            targetType: 'SETTING',
            targetId: monthKey,
            details: `Updated ${monthKey} financials: AdSense ₹${adsenseRevenue}, Featured ₹${featuredAdRevenue}, Expenses ₹${serverExpenses}`,
        })

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin')
    } catch (err) {
        console.error('Failed to save monthly financials:', err)
    }
}

export async function toggleContactMessageRead(id: string, read: boolean) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        await prisma.contactMessage.update({
            where: { id },
            data: { read },
        })
        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin')
        return { success: true }
    } catch (err) {
        console.error('Failed to toggle contact message read status:', err)
        return { error: 'Failed to update inquiry status' }
    }
}

export async function deleteContactMessage(id: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        const deleted = await prisma.contactMessage.delete({
            where: { id },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CONTACT_INQUIRY_DELETED',
            targetType: 'SETTING',
            targetId: id,
            details: `Deleted contact inquiry from ${deleted.email} ("${deleted.subject}")`,
        })
        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin')
        return { success: true }
    } catch (err) {
        console.error('Failed to delete contact message:', err)
        return { error: 'Failed to delete inquiry' }
    }
}

export async function toggleUserEmailVerification(userId: string, verified: boolean) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        const updated = await prisma.user.update({
            where: { id: userId },
            data: {
                emailVerified: verified,
                emailVerifyToken: null,
                emailVerifyExpires: null,
            },
            select: { email: true, name: true },
        })
        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: verified ? 'USER_EMAIL_VERIFIED_MANUALLY' : 'USER_EMAIL_UNVERIFIED_MANUALLY',
            targetType: 'USER',
            targetId: userId,
            details: `${verified ? 'Manually verified' : 'Marked as unverified'} email address for ${updated.email} (${updated.name || 'User'})`,
        })
        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/admin')
    } catch (err) {
        console.error('Failed to toggle user email verification:', err)
    }
}

export async function manuallyVerifyUserEmail(userId: string) {
    return toggleUserEmailVerification(userId, true)
}

export async function generateAiImageForAd(
    adId: string,
    options?: {
        selectedModel?: string
        additionalInstructions?: string
        publishNow?: boolean
        alsoSaveToLibrary?: boolean
        allowReplaceExisting?: boolean
    }
): Promise<{
    ok: boolean
    imageUrl?: string
    providerUsed?: string
    promptUsed?: string
    published?: boolean
    error?: string
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, error: 'Unauthorized: Only Admins can generate AI listing images.' }
    }

    if (!adId) {
        return { ok: false, error: 'Invalid advertisement ID.' }
    }

    try {
        const ad = await prisma.ad.findUnique({
            where: { id: adId },
            select: {
                id: true,
                slug: true,
                title: true,
                description: true,
                category: true,
                city: true,
                state: true,
                images: true,
                status: true,
            },
        })

        if (!ad) {
            return { ok: false, error: 'Advertisement not found.' }
        }

        if (!options?.allowReplaceExisting && adHasRealImage(ad.images)) {
            return { ok: false, error: 'This post already has a real photo attached.' }
        }

        const generated = await generateAndUploadAiAdImage({
            adId: ad.id,
            title: ad.title,
            category: ad.category,
            description: ad.description,
            city: ad.city,
            state: ad.state,
            selectedModel: options?.selectedModel,
            additionalInstructions: options?.additionalInstructions,
            saveAsCategoryLibraryAsset: Boolean(options?.alsoSaveToLibrary),
        })

        const shouldPublish = Boolean(options?.publishNow && ad.status !== 'ACTIVE')
        const wasAlreadyActive = ad.status === 'ACTIVE'

        await prisma.ad.update({
            where: { id: ad.id },
            data: {
                images: JSON.stringify([generated.url]),
                ...(shouldPublish ? { status: 'ACTIVE' } : {}),
            },
        })

        if (options?.alsoSaveToLibrary) {
            await addImagesToCategoryLibrary([
                {
                    url: generated.url,
                    title: ad.title.slice(0, 80),
                    category: ad.category || 'Other',
                    source: 'ai',
                    aiModel: generated.providerUsed,
                    prompt: generated.promptUsed,
                },
            ]).catch(() => null)
        }

        if (shouldPublish) {
            await clearPendingApprovalMailLock(ad.id).catch(() => null)
            await clearAdRejectionReason(ad.id).catch(() => null)
            recordAnalyticsEvent('ad_approval').catch(() => {})
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: shouldPublish ? 'AI_AD_IMAGE_GENERATED_AND_PUBLISHED' : 'AI_AD_IMAGE_GENERATED',
            targetType: 'AD',
            targetId: ad.id,
            details: `Generated & attached AI listing image via ${generated.providerUsed} for "${ad.title}" (${ad.category})${shouldPublish ? ' and published live' : ''}`,
        }).catch(() => null)

        await Promise.all([
            delByPattern('home:*'),
            invalidateLiveAdminCaches(),
            delByPattern('suggestions:*'),
        ])

        revalidatePath('/')
        revalidatePath('/ads')
        revalidatePath(`/ads/${ad.slug || ad.id}`)
        if (ad.category) {
            revalidatePath(`/ads/category/${slugify(ad.category)}`)
        }
        if (ad.state) {
            revalidatePath(`/ads/state/${slugify(ad.state)}`)
        }
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/admin/users')
        revalidatePath('/dashboard/user/ads')
        revalidatePath(`/dashboard/user/ads/${ad.id}/edit`)

        if (shouldPublish && !wasAlreadyActive) {
            const adPath = `/ads/${ad.slug || ad.id}`
            const categoryPath = `/ads/category/${slugify(ad.category)}`
            const statePath = ad.state ? `/ads/state/${slugify(ad.state)}` : null
            const urlsToPing = [adPath, categoryPath, statePath, '/'].filter(Boolean) as string[]
            pingSearchEngines(urlsToPing, { forceProduction: true })
            after(async () => {
                await notifyUserAdPublished(ad.id)
            })
        }

        return {
            ok: true,
            imageUrl: generated.url,
            providerUsed: generated.providerUsed,
            promptUsed: generated.promptUsed,
            published: shouldPublish,
        }
    } catch (err: any) {
        console.error('[GENERATE_AI_IMAGE_FOR_AD_ERROR]', err)
        return {
            ok: false,
            error: err?.message || 'Failed to generate AI image right now. Please try again.',
        }
    }
}

export async function addCategoryLibraryImagesAction(payload: {
    urls: string[]
    category: string
    title?: string
}): Promise<{ ok: boolean; added?: CategoryLibraryImage[]; error?: string }> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, error: 'Unauthorized' }
    }

    const validUrls = (payload.urls || [])
        .map(u => (typeof u === 'string' ? u.trim() : ''))
        .filter(u => u.length > 0 && !u.startsWith('blob:'))

    if (validUrls.length === 0) {
        return { ok: false, error: 'Please upload or enter at least one valid image URL.' }
    }

    const category = (payload.category || 'Other').trim()
    const baseTitle = (payload.title || `${category} Showcase`).trim()

    try {
        const added = await addImagesToCategoryLibrary(
            validUrls.map((url, idx) => ({
                url,
                title: validUrls.length > 1 ? `${baseTitle} (${idx + 1})` : baseTitle,
                category,
                source: 'uploaded' as const,
            }))
        )

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CATEGORY_IMAGES_UPLOADED',
            targetType: 'SETTING',
            targetId: 'category_image_library',
            details: `Added ${added.length} category image(s) to "${category}"`,
        }).catch(() => null)

        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/user/post')

        return { ok: true, added }
    } catch (err: any) {
        console.error('[ADD_CATEGORY_IMAGES_ERROR]', err)
        return { ok: false, error: err?.message || 'Failed to save category images.' }
    }
}

export async function updateCategoryLibraryImageAction(payload: {
    id: string
    title?: string
    category?: string
    url?: string
    isActive?: boolean
}): Promise<{ ok: boolean; error?: string }> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, error: 'Unauthorized' }
    }
    if (!payload.id) {
        return { ok: false, error: 'Missing image ID.' }
    }

    try {
        const updated = await updateImageInCategoryLibrary(payload)
        if (!updated) {
            return { ok: false, error: 'Category image entry not found.' }
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CATEGORY_IMAGE_UPDATED',
            targetType: 'SETTING',
            targetId: payload.id,
            details: `Updated category library image "${payload.title || payload.id}"${payload.category ? ` → ${payload.category}` : ''}`,
        }).catch(() => null)

        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/user/post')

        return { ok: true }
    } catch (err: any) {
        console.error('[UPDATE_CATEGORY_IMAGE_ERROR]', err)
        return { ok: false, error: err?.message || 'Failed to update category image.' }
    }
}

export async function deleteCategoryLibraryImageAction(
    id: string
): Promise<{ ok: boolean; error?: string }> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, error: 'Unauthorized' }
    }
    if (!id) {
        return { ok: false, error: 'Missing image ID.' }
    }

    try {
        const deleted = await deleteImageFromCategoryLibrary(id)
        if (!deleted) {
            return { ok: false, error: 'Image not found in library.' }
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'CATEGORY_IMAGE_DELETED',
            targetType: 'SETTING',
            targetId: id,
            details: `Deleted category library image (${id})`,
        }).catch(() => null)

        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/user/post')

        return { ok: true }
    } catch (err: any) {
        console.error('[DELETE_CATEGORY_IMAGE_ERROR]', err)
        return { ok: false, error: err?.message || 'Failed to delete category image.' }
    }
}

export async function restoreDefaultCategoryImagesAction(): Promise<{
    ok: boolean
    restoredCount?: number
    error?: string
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, error: 'Unauthorized' }
    }

    try {
        const restoredCount = await restoreDeletedBuiltinCategoryImages()
        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/user/post')
        return { ok: true, restoredCount }
    } catch (err: any) {
        return { ok: false, error: err?.message || 'Failed to restore default category images.' }
    }
}

export async function generateAdminCategoryImagesAction(payload: {
    category: string
    selectedModel?: string
    title?: string
    additionalInstructions?: string
    count?: number
}): Promise<{
    ok: boolean
    generated?: CategoryLibraryImage[]
    providerUsed?: string
    error?: string
}> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return { ok: false, error: 'Unauthorized: Only Admins can generate AI category images.' }
    }

    const category = (payload.category || 'Other').trim()
    const count = Math.min(3, Math.max(1, Number(payload.count || 1)))
    const baseTitle = (payload.title || '').trim() || `AI ${category} Showcase`

    try {
        const tasks = Array.from({ length: count }, async (_, i) => {
            const variationHint =
                count > 1
                    ? `${payload.additionalInstructions || ''} (distinct studio composition angle ${i + 1})`.trim()
                    : payload.additionalInstructions

            const gen = await generateAdminCustomAiImage({
                category,
                title: baseTitle,
                additionalInstructions: variationHint,
                selectedModel: payload.selectedModel || 'auto',
            })

            return {
                url: gen.url,
                title: count > 1 ? `${baseTitle} #${i + 1}` : baseTitle,
                category,
                source: 'ai' as const,
                aiModel: gen.providerUsed,
                prompt: gen.promptUsed,
            }
        })

        const settled = await Promise.allSettled(tasks)
        const results = settled
            .filter(
                (r): r is PromiseFulfilledResult<{
                    url: string
                    title: string
                    category: string
                    source: 'ai'
                    aiModel: string
                    prompt: string
                }> => r.status === 'fulfilled'
            )
            .map(r => r.value)

        if (results.length === 0) {
            const firstErr = settled.find(
                (r): r is PromiseRejectedResult => r.status === 'rejected'
            )?.reason
            throw firstErr instanceof Error
                ? firstErr
                : new Error('Failed to generate AI image. Please try FLUX.1 Schnell or Auto.')
        }

        const saved = await addImagesToCategoryLibrary(results)

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: 'ADMIN_AI_CATEGORY_IMAGES_GENERATED',
            targetType: 'SETTING',
            targetId: 'category_image_library',
            details: `Generated ${saved.length} AI image(s) for "${category}" using ${results[0]?.aiModel || payload.selectedModel || 'auto'}`,
        }).catch(() => null)

        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/user/post')

        return {
            ok: true,
            generated: saved,
            providerUsed: results[0]?.aiModel,
        }
    } catch (err: any) {
        console.error('[GENERATE_ADMIN_CATEGORY_IMAGES_ERROR]', err)
        return {
            ok: false,
            error: err?.message || 'Failed to generate AI image. Please verify model/key or try Flux.',
        }
    }
}

export async function adminAssignImageToAdAction(payload: {
    adId: string
    imageUrl: string
    publishNow?: boolean
}): Promise<{ ok: boolean; published?: boolean; error?: string }> {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        return { ok: false, error: 'Unauthorized' }
    }

    const cleanUrl = (payload.imageUrl || '').trim()
    if (!payload.adId || !cleanUrl || cleanUrl.includes('placeholder.svg')) {
        return { ok: false, error: 'Please select a valid real or category image to attach.' }
    }

    try {
        const ad = await prisma.ad.findUnique({
            where: { id: payload.adId },
            select: {
                id: true,
                slug: true,
                title: true,
                category: true,
                state: true,
                status: true,
            },
        })
        if (!ad) {
            return { ok: false, error: 'Advertisement not found.' }
        }

        const shouldPublish = Boolean(payload.publishNow && ad.status !== 'ACTIVE')
        const wasAlreadyActive = ad.status === 'ACTIVE'

        await prisma.ad.update({
            where: { id: ad.id },
            data: {
                images: JSON.stringify([cleanUrl]),
                ...(shouldPublish ? { status: 'ACTIVE' } : {}),
            },
        })

        if (shouldPublish) {
            await clearPendingApprovalMailLock(ad.id).catch(() => null)
            await clearAdRejectionReason(ad.id).catch(() => null)
            recordAnalyticsEvent('ad_approval').catch(() => {})
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name,
            actorRole: session.role,
            action: shouldPublish ? 'ADMIN_AD_IMAGE_ASSIGNED_AND_PUBLISHED' : 'ADMIN_AD_IMAGE_ASSIGNED',
            targetType: 'AD',
            targetId: ad.id,
            details: `Attached image to "${ad.title}" (${ad.category})${shouldPublish ? ' and published live' : ''}`,
        }).catch(() => null)

        await Promise.all([
            delByPattern('home:*'),
            invalidateLiveAdminCaches(),
            delByPattern('suggestions:*'),
        ])

        revalidatePath('/')
        revalidatePath('/ads')
        revalidatePath(`/ads/${ad.slug || ad.id}`)
        if (ad.category) {
            revalidatePath(`/ads/category/${slugify(ad.category)}`)
        }
        if (ad.state) {
            revalidatePath(`/ads/state/${slugify(ad.state)}`)
        }
        revalidatePath('/dashboard/admin/images')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/user/ads')
        revalidatePath(`/dashboard/user/ads/${ad.id}/edit`)

        if (shouldPublish && !wasAlreadyActive) {
            const adPath = `/ads/${ad.slug || ad.id}`
            const categoryPath = `/ads/category/${slugify(ad.category)}`
            const statePath = ad.state ? `/ads/state/${slugify(ad.state)}` : null
            const urlsToPing = [adPath, categoryPath, statePath, '/'].filter(Boolean) as string[]
            pingSearchEngines(urlsToPing, { forceProduction: true })
            after(async () => {
                await notifyUserAdPublished(ad.id)
            })
        }

        return { ok: true, published: shouldPublish }
    } catch (err: any) {
        console.error('[ADMIN_ASSIGN_IMAGE_TO_AD_ERROR]', err)
        return { ok: false, error: err?.message || 'Failed to attach image to advertisement.' }
    }
}

export async function purgeExpiredTrashAds() {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    try {
        const expired = await prisma.ad.findMany({
            where: {
                status: 'TRASHED',
                OR: [
                    { deletedAt: { lte: cutoff } },
                    { deletedAt: null, updatedAt: { lte: cutoff } },
                ],
            },
            select: { id: true },
        })

        const ids = expired.map(a => a.id)
        if (ids.length > 0) {
            await prisma.report.deleteMany({ where: { adId: { in: ids } } })
            await prisma.favorite.deleteMany({ where: { adId: { in: ids } } })
            await prisma.ad.deleteMany({ where: { id: { in: ids } } })

            await recordAdminAuditLog({
                actorId: session.userId,
                actorName: session.name,
                actorRole: session.role,
                action: 'TRASH_EXPIRED_PURGED',
                targetType: 'AD',
                targetId: `batch:${ids.length}`,
                details: `Permanently purged ${ids.length} expired trashed listing(s) past the 30-day retention window`,
            })
        }

        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/admin/trash')
        revalidatePath('/dashboard/admin')
    } catch (err) {
        console.error('Failed to purge expired trashed ads:', err)
    }
}

export async function fetchBusinessGrowthReportAction(): Promise<BusinessGrowthReport | null> {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') return null
    try {
        return await getBusinessGrowthReport()
    } catch (err) {
        console.error('Failed to fetch Business Growth report:', err)
        return null
    }
}
