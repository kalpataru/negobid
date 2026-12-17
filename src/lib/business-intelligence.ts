import prisma from '@/lib/prisma'
import { after } from 'next/server'
import { getExpiryCutoffDate } from '@/lib/ad-quality'
import { getCache, getOrSetCache } from '@/lib/redis'

export type TrackedEventName =
    | 'user_registration'
    | 'email_verification_success'
    | 'ad_submission'
    | 'ad_approval'
    | 'ad_rejection'
    | 'search_usage'
    | 'category_visit'
    | 'contact_seller_click'
    | 'whatsapp_click'
    | 'featured_ad_purchase'

export const ALL_TRACKED_EVENTS: TrackedEventName[] = [
    'user_registration',
    'email_verification_success',
    'ad_submission',
    'ad_approval',
    'ad_rejection',
    'search_usage',
    'category_visit',
    'contact_seller_click',
    'whatsapp_click',
    'featured_ad_purchase',
]

const EVENT_COUNTERS_KEY = 'bi_event_counters_v1'
const MONTHLY_FINANCIALS_KEY = 'bi_monthly_financials_v1'

export function getCurrentMonthKey(d = new Date()): string {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
}

/**
 * Increments a privacy-safe aggregated counter for a business event in the current month.
 * No personal identifiable information (PII) is stored.
 */
export async function recordAnalyticsEvent(
    eventName: TrackedEventName,
    monthKey = getCurrentMonthKey()
): Promise<void> {
    try {
        const existing = await prisma.systemSetting.findUnique({
            where: { key: EVENT_COUNTERS_KEY },
        })

        let store: Record<string, Record<string, number>> = {}
        if (existing?.value) {
            try {
                store = JSON.parse(existing.value)
            } catch {
                store = {}
            }
        }

        if (!store[monthKey]) {
            store[monthKey] = {}
        }
        store[monthKey][eventName] = (store[monthKey][eventName] || 0) + 1

        await prisma.systemSetting.upsert({
            where: { key: EVENT_COUNTERS_KEY },
            update: { value: JSON.stringify(store) },
            create: { key: EVENT_COUNTERS_KEY, value: JSON.stringify(store) },
        })
    } catch {
        // Non-blocking analytics increment
    }
}

export interface MonthlyFinancialInput {
    adsenseRevenue: number
    featuredAdRevenue: number
    serverExpenses: number
}

export async function updateMonthlyFinancials(
    monthKey: string,
    financials: MonthlyFinancialInput
): Promise<void> {
    const existing = await prisma.systemSetting.findUnique({
        where: { key: MONTHLY_FINANCIALS_KEY },
    })

    let store: Record<string, MonthlyFinancialInput> = {}
    if (existing?.value) {
        try {
            store = JSON.parse(existing.value)
        } catch {
            store = {}
        }
    }

    store[monthKey] = {
        adsenseRevenue: Math.max(0, Number(financials.adsenseRevenue) || 0),
        featuredAdRevenue: Math.max(0, Number(financials.featuredAdRevenue) || 0),
        serverExpenses: Math.max(0, Number(financials.serverExpenses) || 0),
    }

    await prisma.systemSetting.upsert({
        where: { key: MONTHLY_FINANCIALS_KEY },
        update: { value: JSON.stringify(store) },
        create: { key: MONTHLY_FINANCIALS_KEY, value: JSON.stringify(store) },
    })
}

export interface MonthlyGrowthRow {
    monthKey: string
    monthLabel: string
    organicVisitors: number
    organicPageviews: number
    returningVisitors: number
    newRegistrations: number
    verifiedAccounts: number
    newAdvertisements: number
    approvedAdvertisements: number
    activeAdvertisements: number
    adsenseRevenue: number
    featuredAdRevenue: number
    serverExpenses: number
    netMargin: number
    events: Record<TrackedEventName, number>
}

export interface BusinessGrowthReport {
    audienceFunnel: {
        uniqueVisitors: number
        browsingSessions: number
        totalPageviews: number
        registeredUsers: number
        verifiedUsers: number
        actualAdPosters: number
    }
    monthlyRows: MonthlyGrowthRow[]
    popularCategories: { category: string; count: number; views: number }[]
    popularCities: { city: string; state: string | null; count: number }[]
    eventTotals: Record<TrackedEventName, number>
}

function isOrganicReferrer(referrer?: string | null): boolean {
    if (!referrer) return false
    const r = referrer.toLowerCase()
    return (
        r.includes('google.') ||
        r.includes('bing.com') ||
        r.includes('yahoo.com') ||
        r.includes('duckduckgo.com') ||
        r.includes('ecosia.org') ||
        r.includes('yandex.') ||
        r.includes('baidu.com')
    )
}

const BI_GROWTH_CACHE_KEY = 'admin:bi-growth-report:v2'
let lastGoodGrowthReport: BusinessGrowthReport | null = null
let inflightGrowthPromise: Promise<BusinessGrowthReport> | null = null

export async function getBusinessGrowthReport(): Promise<BusinessGrowthReport> {
    const report = await getOrSetCache(BI_GROWTH_CACHE_KEY, 600, async () => {
        return computeBusinessGrowthReportUncached()
    })
    lastGoodGrowthReport = report
    return report
}

/**
 * Fast non-blocking getter for `/dashboard/admin` SSR:
 * - If `mustWait` is true (e.g. `tab === 'growth'`), awaits the full report.
 * - Otherwise returns cached/in-memory snapshot immediately and schedules background refresh via `after()`.
 */
export async function getQuickOrBackgroundBusinessGrowthReport(
    mustWait = false
): Promise<BusinessGrowthReport | undefined> {
    if (mustWait) {
        return getBusinessGrowthReport().catch(() => lastGoodGrowthReport || undefined)
    }

    const cached = await getCache<BusinessGrowthReport>(BI_GROWTH_CACHE_KEY).catch(() => null)
    if (cached) {
        lastGoodGrowthReport = cached
        return cached
    }

    const triggerWarm = () => {
        if (!inflightGrowthPromise) {
            inflightGrowthPromise = getBusinessGrowthReport().finally(() => {
                inflightGrowthPromise = null
            })
        }
        return inflightGrowthPromise.catch(() => undefined)
    }

    try {
        after(() => {
            void triggerWarm()
        })
    } catch {
        void triggerWarm()
    }

    return lastGoodGrowthReport || undefined
}

async function computeBusinessGrowthReportUncached(): Promise<BusinessGrowthReport> {
    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
    const expiryCutoff = getExpiryCutoffDate()

    const [
        totalPageviews,
        registeredUsers,
        verifiedUsers,
        actualAdPosters,
        activeAdsNow,
        recentPageViews,
        recentUsers,
        recentAds,
        catGroups,
        cityGroups,
        eventCountersSetting,
        financialsSetting,
    ] = await Promise.all([
        prisma.pageView.count().catch(() => 0),
        prisma.user.count().catch(() => 0),
        prisma.user.count({ where: { emailVerified: true } }).catch(() => 0),
        prisma.user.count({ where: { ads: { some: {} } } }).catch(() => 0),
        prisma.ad.count({ where: { status: 'ACTIVE', updatedAt: { gte: expiryCutoff } } }).catch(() => 0),
        prisma.pageView
            .findMany({
                where: { createdAt: { gte: sixMonthsAgo } },
                select: { ip: true, referrer: true, url: true, createdAt: true },
                orderBy: { createdAt: 'desc' },
                take: 2000,
            })
            .catch(() => []),
        prisma.user
            .findMany({
                where: { createdAt: { gte: sixMonthsAgo } },
                select: { createdAt: true, emailVerified: true },
                take: 3000,
            })
            .catch(() => []),
        prisma.ad
            .findMany({
                where: { createdAt: { gte: sixMonthsAgo } },
                select: { createdAt: true, status: true, isFeatured: true },
                take: 3000,
            })
            .catch(() => []),
        prisma.ad
            .groupBy({
                by: ['category'],
                where: { status: 'ACTIVE' },
                _count: { _all: true },
                _sum: { views: true },
            })
            .catch(() => []),
        prisma.ad
            .groupBy({
                by: ['city', 'state'],
                where: { status: 'ACTIVE', city: { not: null } },
                _count: { _all: true },
                orderBy: { _count: { city: 'desc' } },
                take: 12,
            })
            .catch(() => []),
        prisma.systemSetting.findUnique({ where: { key: EVENT_COUNTERS_KEY } }).catch(() => null),
        prisma.systemSetting.findUnique({ where: { key: MONTHLY_FINANCIALS_KEY } }).catch(() => null),
    ])

    let savedEvents: Record<string, Record<string, number>> = {}
    if (eventCountersSetting?.value) {
        try {
            savedEvents = JSON.parse(eventCountersSetting.value)
        } catch {
            savedEvents = {}
        }
    }

    let savedFinancials: Record<string, MonthlyFinancialInput> = {}
    if (financialsSetting?.value) {
        try {
            savedFinancials = JSON.parse(financialsSetting.value)
        } catch {
            savedFinancials = {}
        }
    }

    // Calculate Unique Visitors & 30-Minute Sessions across recent pageviews
    const allVisitorIps = new Set<string>()
    const ipTimestamps = new Map<string, number[]>()

    for (const pv of recentPageViews) {
        const ip = pv.ip || 'anonymous'
        allVisitorIps.add(ip)
        const ts = new Date(pv.createdAt).getTime()
        const arr = ipTimestamps.get(ip) || []
        arr.push(ts)
        ipTimestamps.set(ip, arr)
    }

    let totalSessions = 0
    for (const timestamps of ipTimestamps.values()) {
        timestamps.sort((a, b) => a - b)
        let sessionsForIp = 1
        for (let i = 1; i < timestamps.length; i++) {
            if (timestamps[i] - timestamps[i - 1] > 30 * 60 * 1000) {
                sessionsForIp++
            }
        }
        totalSessions += sessionsForIp
    }

    // Generate last 6 months rows (newest first)
    const monthlyRows: MonthlyGrowthRow[] = []
    const eventTotals: Record<TrackedEventName, number> = {
        user_registration: 0,
        email_verification_success: 0,
        ad_submission: 0,
        ad_approval: 0,
        ad_rejection: 0,
        search_usage: 0,
        category_visit: 0,
        contact_seller_click: 0,
        whatsapp_click: 0,
        featured_ad_purchase: 0,
    }

    for (let offset = 0; offset < 6; offset++) {
        const mDate = new Date(now.getFullYear(), now.getMonth() - offset, 1)
        const mKey = getCurrentMonthKey(mDate)
        const mLabel = mDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

        const mStart = new Date(mDate.getFullYear(), mDate.getMonth(), 1, 0, 0, 0, 0)
        const mEnd = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0, 23, 59, 59, 999)

        const mViews = recentPageViews.filter(pv => {
            const d = new Date(pv.createdAt)
            return d >= mStart && d <= mEnd
        })

        const organicViews = mViews.filter(pv => isOrganicReferrer(pv.referrer))
        const organicIps = new Set(organicViews.map(pv => pv.ip || 'anon'))

        const mVisitorHitCounts = new Map<string, number>()
        let categoryVisitFromLogs = 0
        let searchUsageFromLogs = 0
        for (const pv of mViews) {
            const ip = pv.ip || 'anon'
            mVisitorHitCounts.set(ip, (mVisitorHitCounts.get(ip) || 0) + 1)
            if (pv.url.includes('/ads/category/')) categoryVisitFromLogs++
            if (pv.url.includes('search=') || pv.url.includes('/city/')) searchUsageFromLogs++
        }

        let returningVisitors = 0
        for (const hits of mVisitorHitCounts.values()) {
            if (hits >= 2) returningVisitors++
        }

        const mUsers = recentUsers.filter(u => {
            const d = new Date(u.createdAt)
            return d >= mStart && d <= mEnd
        })
        const mVerifiedUsers = mUsers.filter(u => u.emailVerified).length

        const mAds = recentAds.filter(a => {
            const d = new Date(a.createdAt)
            return d >= mStart && d <= mEnd
        })
        const mApprovedAds = mAds.filter(a => a.status === 'ACTIVE' || a.status === 'SOLD').length
        const mRejectedAds = mAds.filter(a => a.status === 'REJECTED').length
        const mFeaturedAds = mAds.filter(a => a.isFeatured).length

        const monthSavedEvents = savedEvents[mKey] || {}
        const rowEvents: Record<TrackedEventName, number> = {
            user_registration: Math.max(mUsers.length, monthSavedEvents.user_registration || 0),
            email_verification_success: Math.max(
                mVerifiedUsers,
                monthSavedEvents.email_verification_success || 0
            ),
            ad_submission: Math.max(mAds.length, monthSavedEvents.ad_submission || 0),
            ad_approval: Math.max(mApprovedAds, monthSavedEvents.ad_approval || 0),
            ad_rejection: Math.max(mRejectedAds, monthSavedEvents.ad_rejection || 0),
            search_usage: Math.max(searchUsageFromLogs, monthSavedEvents.search_usage || 0),
            category_visit: Math.max(categoryVisitFromLogs, monthSavedEvents.category_visit || 0),
            contact_seller_click: monthSavedEvents.contact_seller_click || 0,
            whatsapp_click: monthSavedEvents.whatsapp_click || 0,
            featured_ad_purchase: Math.max(
                mFeaturedAds,
                monthSavedEvents.featured_ad_purchase || 0
            ),
        }

        for (const evt of ALL_TRACKED_EVENTS) {
            eventTotals[evt] += rowEvents[evt]
        }

        const fin = savedFinancials[mKey] || {
            adsenseRevenue: 0,
            featuredAdRevenue: 0,
            serverExpenses: 0,
        }
        const netMargin = fin.adsenseRevenue + fin.featuredAdRevenue - fin.serverExpenses

        monthlyRows.push({
            monthKey: mKey,
            monthLabel: mLabel,
            organicVisitors: organicIps.size,
            organicPageviews: organicViews.length,
            returningVisitors,
            newRegistrations: mUsers.length,
            verifiedAccounts: mVerifiedUsers,
            newAdvertisements: mAds.length,
            approvedAdvertisements: mApprovedAds,
            activeAdvertisements: offset === 0 ? activeAdsNow : mApprovedAds,
            adsenseRevenue: fin.adsenseRevenue,
            featuredAdRevenue: fin.featuredAdRevenue,
            serverExpenses: fin.serverExpenses,
            netMargin,
            events: rowEvents,
        })
    }

    const popularCategories = (catGroups || [])
        .map(c => ({
            category: c.category,
            count: c._count._all,
            views: c._sum?.views || 0,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12)

    const popularCities = (cityGroups || [])
        .filter(c => c.city)
        .map(c => ({
            city: c.city!,
            state: c.state,
            count: c._count._all,
        }))

    return {
        audienceFunnel: {
            uniqueVisitors: Math.max(allVisitorIps.size, 1),
            browsingSessions: Math.max(totalSessions, allVisitorIps.size),
            totalPageviews,
            registeredUsers,
            verifiedUsers,
            actualAdPosters,
        },
        monthlyRows,
        popularCategories,
        popularCities,
        eventTotals,
    }
}
