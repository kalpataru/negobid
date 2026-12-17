import prisma from '@/lib/prisma'
import {
    sendAdminPendingDigestEmail,
    sendUserAdPublishedEmail,
    sendUserAdRejectedEmail,
    type PendingDigestAdItem,
} from '@/lib/mail'
import { parseImages, DEFAULT_AD_PLACEHOLDER } from '@/lib/image-helper'
import { delCache, rateLimit } from '@/lib/redis'
import { AdRejectionInput, resolveRejectionReason } from '@/lib/rejection-reasons'

export type PendingApprovalTrigger =
    | 'NEW_AD'
    | 'EDITED_AD'
    | 'RENEWED_AD'
    | 'REPUBLISHED_AD'
    | 'FLAGGED_REPORTS'

const TRIGGER_LABELS: Record<PendingApprovalTrigger, string> = {
    NEW_AD: 'New Ad Submitted',
    EDITED_AD: 'Edited Ad Requiring Re-Approval',
    RENEWED_AD: 'Rejected Ad Renewed by Seller',
    REPUBLISHED_AD: 'Unpublished Ad Republished',
    FLAGGED_REPORTS: 'Auto-Paused After 3+ Community Reports',
}

export const DEFAULT_PENDING_EMAIL_INTERVAL_MINUTES = 60

export const PENDING_EMAIL_INTERVAL_OPTIONS: { value: string; label: string }[] = [
    { value: '60', label: 'Instant + 1-Hour Cooldown (Default)' },
    { value: '15', label: 'Instant + 15-Minute Cooldown' },
    { value: '30', label: 'Instant + 30-Minute Cooldown' },
    { value: '180', label: 'Instant + 3-Hour Cooldown' },
    { value: '360', label: 'Instant + 6-Hour Cooldown' },
    { value: '720', label: 'Instant + 12-Hour Cooldown' },
    { value: '1440', label: 'Instant + 24-Hour Cooldown' },
    { value: '0', label: 'Instant (1-Minute Burst Guard)' },
]

export function normalizePendingIntervalMinutes(raw?: string | null): number {
    if (raw === undefined || raw === null || raw.trim() === '') {
        return DEFAULT_PENDING_EMAIL_INTERVAL_MINUTES
    }
    const parsed = parseInt(raw.trim(), 10)
    if (Number.isNaN(parsed) || parsed < 0) {
        return DEFAULT_PENDING_EMAIL_INTERVAL_MINUTES
    }
    if (parsed > 10080) return 10080
    return parsed
}

export function formatPendingIntervalLabel(minutes: number): string {
    if (minutes <= 0) return 'Instant (1m Burst Guard)'
    if (minutes < 60) return `Instant · ${minutes}m Cooldown`
    if (minutes === 60) return 'Instant · 1-Hour Cooldown'
    if (minutes === 1440) return 'Instant · 24-Hour Cooldown'
    if (minutes % 60 === 0) return `Instant · ${minutes / 60}h Cooldown`
    return `Instant · ${minutes}m Cooldown`
}

// Process-level deduplication guards to prevent duplicate emails on concurrent actions/retries
const publishedMailMemoryLock = new Map<string, number>()
const rejectedMailMemoryLock = new Map<string, number>()
const PUBLISHED_MAIL_LOCK_SECONDS = 300
const REJECTED_MAIL_LOCK_SECONDS = 120
const DIGEST_LOCK_KEY = 'admin_pending_digest_lock'
const DIGEST_STATE_KEY = 'admin_pending_digest_state'
const DIGEST_STALE_LOCK_MS = 3 * 60 * 1000
const PUBLISHED_SENDING_STALE_MS = 5 * 60 * 1000

let lastDigestCheckMemoryMs = 0
const DIGEST_CHECK_THROTTLE_MS = 60 * 1000

interface StoredPendingDigestState {
    lastSentAtMs: number
    lastSentIso: string
    notifiedAdIds: string[]
    windowAnchorMs: number
}

interface StoredPendingAdMeta {
    trigger: PendingApprovalTrigger
    reviewNote?: string | null
    queuedAt: string
}

function parseDigestState(raw?: string | null): StoredPendingDigestState {
    if (!raw) {
        return {
            lastSentAtMs: 0,
            lastSentIso: '',
            notifiedAdIds: [],
            windowAnchorMs: 0,
        }
    }
    try {
        const p = JSON.parse(raw)
        return {
            lastSentAtMs: typeof p?.lastSentAtMs === 'number' ? p.lastSentAtMs : 0,
            lastSentIso: typeof p?.lastSentIso === 'string' ? p.lastSentIso : '',
            notifiedAdIds: Array.isArray(p?.notifiedAdIds) ? p.notifiedAdIds.slice(0, 200) : [],
            windowAnchorMs: typeof p?.windowAnchorMs === 'number' ? p.windowAnchorMs : 0,
        }
    } catch {
        return {
            lastSentAtMs: 0,
            lastSentIso: '',
            notifiedAdIds: [],
            windowAnchorMs: 0,
        }
    }
}

export async function clearPendingApprovalMailLock(adId: string): Promise<void> {
    if (!adId) return
    await Promise.all([
        delCache(`ratelimit:pending_admin_mail:${adId}`).catch(() => null),
        prisma.systemSetting
            .deleteMany({
                where: {
                    key: {
                        in: [`ad_pending_meta_${adId}`, `ad_pending_notified_${adId}`],
                    },
                },
            })
            .catch(() => null),
    ])
}

export async function clearPublishedAdMailLock(adId: string): Promise<void> {
    if (!adId) return
    publishedMailMemoryLock.delete(adId)
    await Promise.all([
        delCache(`ratelimit:published_user_mail:${adId}`).catch(() => null),
        prisma.systemSetting
            .deleteMany({ where: { key: `ad_live_notified_${adId}` } })
            .catch(() => null),
    ])
}

function extractFirstValidEmail(raw?: string | null): string | null {
    if (!raw) return null
    for (const part of raw.split(/[,;\s]+/)) {
        const cleaned = part.trim().toLowerCase()
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
            return cleaned
        }
    }
    return null
}

async function acquireAtomicDigestLock(nowMs: number): Promise<boolean> {
    try {
        await prisma.systemSetting.create({
            data: {
                key: DIGEST_LOCK_KEY,
                value: JSON.stringify({ lockedAtMs: nowMs }),
            },
        })
        return true
    } catch (err: any) {
        if (err?.code === 'P2002') {
            const existing = await prisma.systemSetting
                .findUnique({ where: { key: DIGEST_LOCK_KEY } })
                .catch(() => null)
            if (existing?.value) {
                try {
                    const parsed = JSON.parse(existing.value)
                    if (typeof parsed?.lockedAtMs === 'number' && nowMs - parsed.lockedAtMs > DIGEST_STALE_LOCK_MS) {
                        await prisma.systemSetting.deleteMany({ where: { key: DIGEST_LOCK_KEY } }).catch(() => null)
                        await prisma.systemSetting.create({
                            data: {
                                key: DIGEST_LOCK_KEY,
                                value: JSON.stringify({ lockedAtMs: nowMs }),
                            },
                        })
                        return true
                    }
                } catch {
                    // ignore
                }
            }
            return false
        }
        return false
    }
}

async function releaseAtomicDigestLock(): Promise<void> {
    await prisma.systemSetting.deleteMany({ where: { key: DIGEST_LOCK_KEY } }).catch(() => null)
}

/**
 * Evaluates the Admin Pending Approval queue with three strict guarantees:
 * 1. INSTANT FIRST ALERT: Sends immediately when an unnotified pending ad arrives and no pending
 *    email has been sent within the cooldown window (default: 60 minutes / 1 hour).
 * 2. NO REPEATED EMAILS WITHIN COOLDOWN: Enforces at least `effectiveIntervalMs` (default 1 hour)
 *    between emails; any additional posts arriving during the hour are batched into one follow-up
 *    email once the 1-hour cooldown finishes.
 * 3. STRICTLY ONE EMAIL PER PENDING POST: Tracks `ad_pending_notified_<adId>` in PostgreSQL so an
 *    already-emailed pending post is NEVER emailed a second time while waiting for approval.
 */
export async function dispatchDueAdminPendingDigest(options?: {
    force?: boolean
    reason?: string
}): Promise<{
    sent: boolean
    pendingCount: number
    unnotifiedCount?: number
    reason: string
    nextDueInSeconds?: number
    lastSentIso?: string
}> {
    const force = Boolean(options?.force)
    const nowMs = Date.now()

    try {
        const [settingsRows, totalPendingCount] = await Promise.all([
            prisma.systemSetting
                .findMany({
                    where: {
                        key: {
                            in: [
                                'admin_pending_email_alerts',
                                'admin_pending_alert_email',
                                'admin_pending_email_interval_minutes',
                                'contact_email',
                                DIGEST_STATE_KEY,
                            ],
                        },
                    },
                })
                .catch(() => []),
            prisma.ad
                .count({
                    where: {
                        status: 'PENDING',
                        deletedAt: null,
                    },
                })
                .catch(() => 0),
        ])

        const settingsMap = new Map(settingsRows.map(r => [r.key, r.value]))
        const alertsEnabled = settingsMap.get('admin_pending_email_alerts') !== 'false'
        const state = parseDigestState(settingsMap.get(DIGEST_STATE_KEY))

        if (!alertsEnabled && !force) {
            return {
                sent: false,
                pendingCount: totalPendingCount,
                reason: 'alerts_disabled',
                lastSentIso: state.lastSentIso || undefined,
            }
        }

        // If queue is empty, clear notifiedAdIds list (while preserving lastSentAtMs so the 1-hour cooldown remains respected!)
        if (totalPendingCount <= 0) {
            if (state.windowAnchorMs !== 0 || state.notifiedAdIds.length > 0) {
                const clearedState: StoredPendingDigestState = {
                    ...state,
                    notifiedAdIds: [],
                    windowAnchorMs: 0,
                }
                await prisma.systemSetting
                    .upsert({
                        where: { key: DIGEST_STATE_KEY },
                        update: { value: JSON.stringify(clearedState) },
                        create: { key: DIGEST_STATE_KEY, value: JSON.stringify(clearedState) },
                    })
                    .catch(() => null)
            }
            return {
                sent: false,
                pendingCount: 0,
                unnotifiedCount: 0,
                reason: 'no_pending_ads',
                lastSentIso: state.lastSentIso || undefined,
            }
        }

        const intervalMinutes = normalizePendingIntervalMinutes(
            settingsMap.get('admin_pending_email_interval_minutes')
        )
        // Default 60 minutes (1 hour) minimum gap between emails; even '0' enforces a 60s burst guard
        const effectiveIntervalMs = intervalMinutes <= 0 ? 60 * 1000 : intervalMinutes * 60 * 1000

        const pendingAds = await prisma.ad.findMany({
            where: {
                status: 'PENDING',
                deletedAt: null,
            },
            orderBy: { updatedAt: 'desc' },
            take: 100,
            select: {
                id: true,
                slug: true,
                title: true,
                category: true,
                price: true,
                city: true,
                state: true,
                location: true,
                images: true,
                createdAt: true,
                updatedAt: true,
                user: {
                    select: {
                        name: true,
                        email: true,
                        emailVerified: true,
                    },
                },
            },
        })

        if (pendingAds.length === 0) {
            return {
                sent: false,
                pendingCount: 0,
                unnotifiedCount: 0,
                reason: 'no_pending_ads',
                lastSentIso: state.lastSentIso || undefined,
            }
        }

        // Check per-ad notification locks so NO pending post ever triggers or appears in a second email
        const notifiedLockKeys = pendingAds.map(a => `ad_pending_notified_${a.id}`)
        const notifiedRows = await prisma.systemSetting
            .findMany({
                where: { key: { in: notifiedLockKeys } },
                select: { key: true },
            })
            .catch(() => [])

        const alreadyNotifiedIds = new Set<string>([
            ...state.notifiedAdIds,
            ...notifiedRows.map(r => r.key.replace(/^ad_pending_notified_/, '')),
        ])

        const unnotifiedPendingAds = pendingAds.filter(ad => !alreadyNotifiedIds.has(ad.id))

        if (!force) {
            // Rule 3: Never send repeated emails for already-notified pending posts
            if (unnotifiedPendingAds.length === 0) {
                return {
                    sent: false,
                    pendingCount: totalPendingCount,
                    unnotifiedCount: 0,
                    reason: 'all_pending_ads_already_notified',
                    lastSentIso: state.lastSentIso || undefined,
                }
            }

            // Rule 2: Do not send repeatedly within the cooldown window (default: 1 hour).
            // Rule 1: If no email was sent within the last hour, proceed IMMEDIATELY (instant send!).
            if (state.lastSentAtMs > 0 && nowMs - state.lastSentAtMs < effectiveIntervalMs) {
                const waitSec = Math.ceil((effectiveIntervalMs - (nowMs - state.lastSentAtMs)) / 1000)
                return {
                    sent: false,
                    pendingCount: totalPendingCount,
                    unnotifiedCount: unnotifiedPendingAds.length,
                    reason: 'hourly_cooldown',
                    nextDueInSeconds: waitSec,
                    lastSentIso: state.lastSentIso || undefined,
                }
            }
        }

        const locked = await acquireAtomicDigestLock(nowMs)
        if (!locked) {
            return {
                sent: false,
                pendingCount: totalPendingCount,
                unnotifiedCount: unnotifiedPendingAds.length,
                reason: 'locked_by_other_worker',
                lastSentIso: state.lastSentIso || undefined,
            }
        }

        try {
            // Re-verify state & per-ad locks atomically inside the lock to eliminate concurrent worker races
            const [freshStateRow, freshNotifiedRows] = await Promise.all([
                prisma.systemSetting
                    .findUnique({ where: { key: DIGEST_STATE_KEY } })
                    .catch(() => null),
                prisma.systemSetting
                    .findMany({
                        where: { key: { in: notifiedLockKeys } },
                        select: { key: true },
                    })
                    .catch(() => []),
            ])

            const freshState = parseDigestState(freshStateRow?.value)
            const freshNotifiedSet = new Set<string>([
                ...freshState.notifiedAdIds,
                ...freshNotifiedRows.map(r => r.key.replace(/^ad_pending_notified_/, '')),
            ])
            const adsToDispatch = force
                ? unnotifiedPendingAds.length > 0
                    ? unnotifiedPendingAds
                    : pendingAds
                : pendingAds.filter(ad => !freshNotifiedSet.has(ad.id))

            if (!force) {
                if (adsToDispatch.length === 0) {
                    return {
                        sent: false,
                        pendingCount: totalPendingCount,
                        unnotifiedCount: 0,
                        reason: 'already_notified_in_race',
                        lastSentIso: freshState.lastSentIso || undefined,
                    }
                }
                if (freshState.lastSentAtMs > 0 && nowMs - freshState.lastSentAtMs < effectiveIntervalMs) {
                    const waitSec = Math.ceil((effectiveIntervalMs - (nowMs - freshState.lastSentAtMs)) / 1000)
                    return {
                        sent: false,
                        pendingCount: totalPendingCount,
                        unnotifiedCount: adsToDispatch.length,
                        reason: 'already_dispatched_in_race',
                        nextDueInSeconds: waitSec,
                        lastSentIso: freshState.lastSentIso || undefined,
                    }
                }
            } else if (adsToDispatch.length === 0) {
                return {
                    sent: false,
                    pendingCount: 0,
                    unnotifiedCount: 0,
                    reason: 'no_pending_ads',
                    lastSentIso: freshState.lastSentIso || undefined,
                }
            }

            const [primaryAdminUser, metaRows] = await Promise.all([
                prisma.user
                    .findFirst({
                        where: { role: 'ADMIN' },
                        orderBy: { createdAt: 'asc' },
                        select: { email: true },
                    })
                    .catch(() => null),
                prisma.systemSetting
                    .findMany({
                        where: {
                            key: { in: adsToDispatch.map(a => `ad_pending_meta_${a.id}`) },
                        },
                    })
                    .catch(() => []),
            ])

            const metaMap = new Map<string, StoredPendingAdMeta>()
            for (const row of metaRows) {
                const id = row.key.replace(/^ad_pending_meta_/, '')
                try {
                    metaMap.set(id, JSON.parse(row.value) as StoredPendingAdMeta)
                } catch {
                    // ignore
                }
            }

            const targetAdminEmail =
                extractFirstValidEmail(settingsMap.get('admin_pending_alert_email')) ||
                extractFirstValidEmail(process.env.ADMIN_LOGIN_ID) ||
                extractFirstValidEmail(process.env.ADMIN_EMAIL) ||
                extractFirstValidEmail(primaryAdminUser?.email) ||
                extractFirstValidEmail(settingsMap.get('contact_email')) ||
                'support@negobid.com'

            const digestItems: PendingDigestAdItem[] = adsToDispatch.map(ad => {
                const imgs = parseImages(ad.images).filter(
                    u => u && u !== DEFAULT_AD_PLACEHOLDER && /^https?:\/\//i.test(u)
                )
                const loc = [ad.city, ad.state].filter(Boolean).join(', ') || ad.location || 'India'
                const meta = metaMap.get(ad.id)
                return {
                    adId: ad.id,
                    adSlug: ad.slug,
                    adTitle: ad.title,
                    category: ad.category,
                    price: ad.price,
                    location: loc,
                    sellerName: ad.user?.name || 'Seller',
                    sellerEmail: ad.user?.email || '',
                    sellerEmailVerified: Boolean(ad.user?.emailVerified),
                    triggerLabel: meta?.trigger ? TRIGGER_LABELS[meta.trigger] : 'Awaiting Moderation',
                    reviewNote: meta?.reviewNote || null,
                    thumbnailUrl: imgs[0] || null,
                    createdAtIso: ad.createdAt ? new Date(ad.createdAt).toISOString() : undefined,
                }
            })

            const sendResult = await sendAdminPendingDigestEmail({
                toEmails: [targetAdminEmail],
                totalPendingCount: adsToDispatch.length,
                intervalLabel: formatPendingIntervalLabel(intervalMinutes),
                items: digestItems,
            })

            if (!sendResult.success) {
                return {
                    sent: false,
                    pendingCount: totalPendingCount,
                    unnotifiedCount: adsToDispatch.length,
                    reason: 'send_failed_will_retry',
                    lastSentIso: freshState.lastSentIso || undefined,
                }
            }

            const completedAtMs = Date.now()
            const completedIso = new Date(completedAtMs).toISOString()
            const mergedNotifiedIds = Array.from(
                new Set([
                    ...adsToDispatch.map(a => a.id),
                    ...freshState.notifiedAdIds.filter(id => pendingAds.some(p => p.id === id)),
                ])
            ).slice(0, 200)

            const updatedState: StoredPendingDigestState = {
                lastSentAtMs: completedAtMs,
                lastSentIso: completedIso,
                notifiedAdIds: mergedNotifiedIds,
                windowAnchorMs: 0,
            }

            // Persist both per-ad locks (guarantees 1 email per pending post forever) and global cooldown timestamp
            await Promise.all([
                prisma.systemSetting
                    .createMany({
                        data: adsToDispatch.map(ad => ({
                            key: `ad_pending_notified_${ad.id}`,
                            value: completedIso,
                        })),
                        skipDuplicates: true,
                    })
                    .catch(() => null),
                prisma.systemSetting
                    .upsert({
                        where: { key: DIGEST_STATE_KEY },
                        update: { value: JSON.stringify(updatedState) },
                        create: { key: DIGEST_STATE_KEY, value: JSON.stringify(updatedState) },
                    })
                    .catch(() => null),
            ])

            return {
                sent: true,
                pendingCount: totalPendingCount,
                unnotifiedCount: adsToDispatch.length,
                reason: 'sent_pending_alert',
                lastSentIso: completedIso,
            }
        } finally {
            await releaseAtomicDigestLock()
        }
    } catch (err) {
        console.error('Failed in dispatchDueAdminPendingDigest:', err)
        return { sent: false, pendingCount: 0, reason: 'exception' }
    }
}

export function maybeTriggerDueAdminPendingDigest(): void {
    const now = Date.now()
    if (now - lastDigestCheckMemoryMs < DIGEST_CHECK_THROTTLE_MS) {
        return
    }
    lastDigestCheckMemoryMs = now
    dispatchDueAdminPendingDigest({ reason: 'heartbeat' }).catch(() => {})
}

export async function notifyAdminPendingApproval(params: {
    adId: string
    trigger: PendingApprovalTrigger
    reviewNote?: string | null
}): Promise<void> {
    try {
        if (!params.adId) return

        const metaPayload: StoredPendingAdMeta = {
            trigger: params.trigger,
            reviewNote: params.reviewNote || null,
            queuedAt: new Date().toISOString(),
        }
        await prisma.systemSetting
            .upsert({
                where: { key: `ad_pending_meta_${params.adId}` },
                update: { value: JSON.stringify(metaPayload) },
                create: { key: `ad_pending_meta_${params.adId}`, value: JSON.stringify(metaPayload) },
            })
            .catch(() => null)

        await dispatchDueAdminPendingDigest({ reason: `queued_${params.trigger}` })
    } catch (err) {
        console.error('Failed to queue admin pending approval notification:', err)
    }
}

/**
 * Sends STRICTLY AT MOST ONE "Your Ad is Live!" confirmation email to the seller per active
 * publish cycle, enforced via an atomic PostgreSQL unique constraint (`SystemSetting.key`).
 */
export async function notifyUserAdPublished(adId: string): Promise<void> {
    try {
        if (!adId) return

        const now = Date.now()
        const prevPublishedAt = publishedMailMemoryLock.get(adId)
        if (prevPublishedAt && now - prevPublishedAt < PUBLISHED_MAIL_LOCK_SECONDS * 1000) {
            return
        }
        publishedMailMemoryLock.set(adId, now)

        const notifiedKey = `ad_live_notified_${adId}`
        const [toggleSetting, existingLockRow, ad] = await Promise.all([
            prisma.systemSetting
                .findUnique({ where: { key: 'user_ad_published_email_enabled' } })
                .catch(() => null),
            prisma.systemSetting
                .findUnique({ where: { key: notifiedKey } })
                .catch(() => null),
            prisma.ad.findUnique({
                where: { id: adId },
                select: {
                    id: true,
                    slug: true,
                    title: true,
                    category: true,
                    price: true,
                    city: true,
                    state: true,
                    location: true,
                    images: true,
                    status: true,
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
            }),
        ])

        if (toggleSetting?.value === 'false') {
            publishedMailMemoryLock.delete(adId)
            return
        }

        if (!ad || ad.status !== 'ACTIVE' || !ad.user?.email) {
            publishedMailMemoryLock.delete(adId)
            return
        }

        if (existingLockRow) {
            if (existingLockRow.value === 'true') {
                return
            }
            try {
                const parsed = JSON.parse(existingLockRow.value)
                if (parsed?.state === 'SENT') return
                if (
                    parsed?.state === 'SENDING' &&
                    typeof parsed?.atMs === 'number' &&
                    now - parsed.atMs < PUBLISHED_SENDING_STALE_MS
                ) {
                    return
                }
                await prisma.systemSetting.deleteMany({ where: { key: notifiedKey } }).catch(() => null)
            } catch {
                return
            }
        }

        // Atomic PostgreSQL unique-constraint claim so racing lambdas/moderators can NEVER send 2 emails
        try {
            await prisma.systemSetting.create({
                data: {
                    key: notifiedKey,
                    value: JSON.stringify({ state: 'SENDING', atMs: now }),
                },
            })
        } catch (claimErr: any) {
            if (claimErr?.code === 'P2002') {
                return
            }
            throw claimErr
        }

        const images = parseImages(ad.images).filter(
            u => u && u !== DEFAULT_AD_PLACEHOLDER && /^https?:\/\//i.test(u)
        )
        const locationSummary =
            [ad.city, ad.state].filter(Boolean).join(', ') || ad.location || 'India'

        const sendRes = await sendUserAdPublishedEmail({
            toEmail: ad.user.email,
            userName: ad.user.name || 'Seller',
            adId: ad.id,
            adSlug: ad.slug,
            adTitle: ad.title,
            category: ad.category,
            price: ad.price,
            location: locationSummary,
            thumbnailUrl: images[0] || null,
        })

        if (sendRes.success) {
            await prisma.systemSetting
                .upsert({
                    where: { key: notifiedKey },
                    update: { value: 'true' },
                    create: { key: notifiedKey, value: 'true' },
                })
                .catch(() => null)
        } else {
            publishedMailMemoryLock.delete(adId)
            await prisma.systemSetting.deleteMany({ where: { key: notifiedKey } }).catch(() => null)
        }
    } catch (err) {
        publishedMailMemoryLock.delete(adId)
        console.error('Failed to dispatch user ad published email:', err)
    }
}

export interface StoredAdRejectionReason {
    code: string
    label: string
    message: string
    rejectedAt: string
    rejectedBy?: string
}

export async function saveAdRejectionReason(
    adId: string,
    input?: AdRejectionInput | null,
    rejectedBy?: string
): Promise<StoredAdRejectionReason> {
    const resolved = resolveRejectionReason(input)
    const record: StoredAdRejectionReason = {
        code: resolved.code,
        label: resolved.label,
        message: resolved.message,
        rejectedAt: new Date().toISOString(),
        rejectedBy: rejectedBy || 'Moderator',
    }
    const key = `ad_reject_reason_${adId}`
    const serialized = JSON.stringify(record)
    await prisma.systemSetting
        .upsert({
            where: { key },
            update: { value: serialized },
            create: { key, value: serialized },
        })
        .catch(err => {
            console.error('Failed to persist ad rejection reason:', err)
        })
    return record
}

export async function clearAdRejectionReason(adId: string): Promise<void> {
    if (!adId) return
    await prisma.systemSetting
        .deleteMany({
            where: { key: `ad_reject_reason_${adId}` },
        })
        .catch(() => null)
}

export async function getAdRejectionReason(adId: string): Promise<StoredAdRejectionReason | null> {
    if (!adId) return null
    try {
        const row = await prisma.systemSetting.findUnique({
            where: { key: `ad_reject_reason_${adId}` },
        })
        if (!row?.value) return null
        return JSON.parse(row.value) as StoredAdRejectionReason
    } catch {
        return null
    }
}

export async function getAdRejectionReasonsMap(
    adIds: string[]
): Promise<Map<string, StoredAdRejectionReason>> {
    const map = new Map<string, StoredAdRejectionReason>()
    if (!adIds || adIds.length === 0) return map
    try {
        const keys = adIds.map(id => `ad_reject_reason_${id}`)
        const rows = await prisma.systemSetting.findMany({
            where: { key: { in: keys } },
        })
        for (const row of rows) {
            const adId = row.key.replace(/^ad_reject_reason_/, '')
            try {
                const parsed = JSON.parse(row.value) as StoredAdRejectionReason
                if (parsed && (parsed.label || parsed.message)) {
                    map.set(adId, parsed)
                }
            } catch {
                // Ignore malformed JSON
            }
        }
    } catch {
        // Non-blocking
    }
    return map
}

export async function notifyUserAdRejected(params: {
    adId: string
    reasonLabel: string
    reasonMessage: string
    isAiAutoRejected?: boolean
    howToFixSteps?: string[]
}): Promise<void> {
    try {
        if (!params.adId) return
        const now = Date.now()
        const prevRejectedAt = rejectedMailMemoryLock.get(params.adId)
        if (prevRejectedAt && now - prevRejectedAt < REJECTED_MAIL_LOCK_SECONDS * 1000) {
            return
        }
        rejectedMailMemoryLock.set(params.adId, now)

        const rejectLock = await rateLimit(
            `rejected_user_mail:${params.adId}`,
            1,
            REJECTED_MAIL_LOCK_SECONDS
        ).catch(() => ({ success: true, remaining: 0 }))
        if (!rejectLock.success) {
            return
        }
        const ad = await prisma.ad.findUnique({
            where: { id: params.adId },
            select: {
                id: true,
                title: true,
                category: true,
                price: true,
                city: true,
                state: true,
                location: true,
                images: true,
                status: true,
                user: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
            },
        })

        if (!ad || ad.status !== 'REJECTED' || !ad.user?.email) {
            return
        }

        const images = parseImages(ad.images).filter(
            u => u && u !== DEFAULT_AD_PLACEHOLDER && /^https?:\/\//i.test(u)
        )
        const locationSummary =
            [ad.city, ad.state].filter(Boolean).join(', ') || ad.location || 'India'

        await sendUserAdRejectedEmail({
            toEmail: ad.user.email,
            userName: ad.user.name || 'Seller',
            adId: ad.id,
            adTitle: ad.title,
            category: ad.category,
            price: ad.price,
            location: locationSummary,
            thumbnailUrl: images[0] || null,
            reasonLabel: params.reasonLabel,
            reasonMessage: params.reasonMessage,
            isAiAutoRejected: params.isAiAutoRejected,
            howToFixSteps: params.howToFixSteps,
        })
    } catch (err) {
        console.error('Failed to dispatch user ad rejected email:', err)
    }
}
