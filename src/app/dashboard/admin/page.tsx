import prisma from '@/lib/prisma'
import { after } from 'next/server'
import { BASE_URL } from '@/lib/seo'
import { adHasRealImage, parseImages } from '@/lib/image-helper'
import AdminAnalyticsClient, { AnalyticsDataProps } from '@/components/admin/admin-analytics-client'
import type { AdminTodayPulseProps, TodayMostViewedAdItem } from '@/components/admin/admin-today-quick-stats'
import { getCache, setCache, getOrSetCache, delCache, checkRedisStatus } from '@/lib/redis'
import { stripLegacyTrackersFromCustomCode } from '@/lib/code-injection-defaults'
import { getAdminAuditLogs } from '@/lib/audit-log'
import { getQuickOrBackgroundBusinessGrowthReport } from '@/lib/business-intelligence'
import { getAiModerationConfig } from '@/lib/ai-moderation'

const lastAnalyticsSnapshotByRange = new Map<string, AnalyticsDataProps>()
const inflightAnalyticsByRange = new Map<string, Promise<AnalyticsDataProps>>()

export const dynamic = 'force-dynamic'

const ADMIN_CONFIG_SETTING_KEYS = [
    'moderator_delete_limit',
    'google_ads_enabled',
    'exclude_admin_ip_tracking',
    'excluded_ip_list',
    'contact_email',
    'ads_auto_approve',
    'custom_header_code',
    'custom_footer_code',
    'custom_header_enabled',
    'custom_footer_enabled',
    'razorpay_key_id',
    'razorpay_key_secret',
    'require_email_verification_for_ads',
    'require_images_for_ads',
    'privacy_controls_panel_enabled',
    'ai_auto_approve_enabled',
    'ai_provider',
    'ai_model',
    'ai_custom_instructions',
    'ai_api_key',
    'sms_verification_enabled',
    'sms_provider',
    'sms_api_key',
    'sms_sender_id',
    'sms_from_number',
    'admin_pending_email_alerts',
    'admin_pending_alert_email',
    'admin_pending_email_interval_minutes',
    'user_ad_published_email_enabled',
]

function getIstDayBounds(): { todayStartUtc: Date; yesterdayStartUtc: Date } {
    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
    const nowUtcMs = Date.now()
    const istNow = new Date(nowUtcMs + IST_OFFSET_MS)
    const istMidnightUtcMs =
        Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate(), 0, 0, 0, 0) -
        IST_OFFSET_MS
    return {
        todayStartUtc: new Date(istMidnightUtcMs),
        yesterdayStartUtc: new Date(istMidnightUtcMs - 24 * 60 * 60 * 1000),
    }
}

async function computeModeratorStats(moderators: any[]) {
    if (!moderators || moderators.length === 0) return []

    const modIds = moderators.map(m => m.id)

    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)
    const endOfToday = new Date()
    endOfToday.setHours(23, 59, 59, 999)

    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    return getOrSetCache('admin:moderator-stats', 300, async () => {
        try {
            // Bulk groupBy queries eliminate 9*N N+1 database queries
            const [
                actionsToday,
                actionsMonth,
                actionsAll,
                viewsToday,
                viewsMonth,
                viewsAll,
            ] = await Promise.all([
                prisma.moderatorAction.groupBy({
                    by: ['moderatorId', 'actionType'],
                    where: { moderatorId: { in: modIds }, createdAt: { gte: startOfToday, lte: endOfToday } },
                    _count: { _all: true },
                }),
                prisma.moderatorAction.groupBy({
                    by: ['moderatorId', 'actionType'],
                    where: { moderatorId: { in: modIds }, createdAt: { gte: startOfMonth } },
                    _count: { _all: true },
                }),
                prisma.moderatorAction.groupBy({
                    by: ['moderatorId', 'actionType'],
                    where: { moderatorId: { in: modIds } },
                    _count: { _all: true },
                }),
                prisma.pageView.groupBy({
                    by: ['userId'],
                    where: { userId: { in: modIds }, createdAt: { gte: startOfToday, lte: endOfToday } },
                    _sum: { timeSpent: true },
                }),
                prisma.pageView.groupBy({
                    by: ['userId'],
                    where: { userId: { in: modIds }, createdAt: { gte: startOfMonth } },
                    _sum: { timeSpent: true },
                }),
                prisma.pageView.groupBy({
                    by: ['userId'],
                    where: { userId: { in: modIds } },
                    _sum: { timeSpent: true },
                }),
            ])

            const getActionCount = (list: any[], modId: string, type: string) =>
                list.find(x => x.moderatorId === modId && x.actionType === type)?._count?._all || 0

            const getTimeSpent = (list: any[], modId: string) =>
                ((list.find(x => x.userId === modId)?._sum?.timeSpent || 0) / 3600).toFixed(2)

            return moderators.map(mod => ({
                id: mod.id,
                name: mod.name,
                email: mod.email,
                approvedToday: getActionCount(actionsToday, mod.id, 'APPROVED'),
                approvedMonth: getActionCount(actionsMonth, mod.id, 'APPROVED'),
                approvedAll: getActionCount(actionsAll, mod.id, 'APPROVED'),
                deletedToday: getActionCount(actionsToday, mod.id, 'DELETED'),
                deletedMonth: getActionCount(actionsMonth, mod.id, 'DELETED'),
                deletedAll: getActionCount(actionsAll, mod.id, 'DELETED'),
                hoursToday: getTimeSpent(viewsToday, mod.id),
                hoursMonth: getTimeSpent(viewsMonth, mod.id),
                hoursAll: getTimeSpent(viewsAll, mod.id),
            }))
        } catch {
            return moderators.map(mod => ({
                id: mod.id,
                name: mod.name,
                email: mod.email,
                approvedToday: 0,
                approvedMonth: 0,
                approvedAll: 0,
                deletedToday: 0,
                deletedMonth: 0,
                deletedAll: 0,
                hoursToday: '0.00',
                hoursMonth: '0.00',
                hoursAll: '0.00',
            }))
        }
    })
}

async function computeAdminAnalytics(range: string, rangeDays: number): Promise<AnalyticsDataProps> {
    const periodStartDate = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000)
    periodStartDate.setHours(0, 0, 0, 0)
    const fortySecondsAgo = new Date(Date.now() - 40 * 1000)
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000)
    const settingsList: { key: string; value: string }[] = []

    const [
        modsData,
        subsData,
        contactMsgsData,
        totUsersData,
        totAdsData,
        trashCountData,
        recAdsData,
        catBreakdownData,
        pvLogsData,
        pvPeriodData,
        uPeriodData,
        mPeriodData,
        totPvData,
        totMsgsData,
        liveUsersCount
    ] = await Promise.all([
        prisma.user.findMany({
            where: { role: 'MODERATOR' },
            select: { id: true, name: true, email: true }
        }),
        prisma.subscriber.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
        prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
        prisma.user.count(),
        prisma.ad.count(),
        prisma.ad.count({ where: { status: 'TRASHED' } }),
        prisma.ad.findMany({
            take: 6,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true, email: true } } }
        }),
        prisma.ad.groupBy({
            by: ['category'],
            _count: { _all: true },
            _sum: { views: true },
            where: { status: 'ACTIVE' }
        }),
        prisma.pageView.findMany({
            take: 50,
            orderBy: { createdAt: 'desc' }
        }),
        prisma.pageView.findMany({
            where: { createdAt: { gte: periodStartDate } },
            select: {
                createdAt: true,
                ip: true,
                referrer: true,
                device: true,
                userAgent: true,
                url: true,
                location: true,
                timeSpent: true
            },
            orderBy: { createdAt: 'desc' },
            take: 1500
        }),
        prisma.user.findMany({
            where: { createdAt: { gte: periodStartDate } },
            select: { createdAt: true },
            take: 2500
        }),
        prisma.message.findMany({
            where: { createdAt: { gte: periodStartDate } },
            select: { createdAt: true },
            take: 2500
        }),
        prisma.pageView.count(),
        prisma.message.count(),
        prisma.pageView.count({
            where: {
                createdAt: { gte: twoHoursAgo },
                updatedAt: { gte: fortySecondsAgo },
            }
        })
    ])

    // Map system settings
    const settingsMap = new Map((settingsList || []).map(s => [s.key, s.value]))
    const moderatorDeleteLimit = settingsMap.get('moderator_delete_limit') || '5'
    const isGoogleAdsEnabled = settingsMap.get('google_ads_enabled') !== 'false'
    const isExcludeAdminIp = settingsMap.get('exclude_admin_ip_tracking') !== 'false'
    const excludedIpList = settingsMap.get('excluded_ip_list') || ''
    const contactEmail = settingsMap.get('contact_email') || 'info@myadsindia.com'
    const isAutoApproveAds = settingsMap.get('ads_auto_approve') === 'true'
    const customHeaderCode = stripLegacyTrackersFromCustomCode(settingsMap.get('custom_header_code'))
    const customFooterCode = stripLegacyTrackersFromCustomCode(settingsMap.get('custom_footer_code'))
    const isCustomHeaderEnabled = settingsMap.get('custom_header_enabled') !== 'false'
    const isCustomFooterEnabled = settingsMap.get('custom_footer_enabled') !== 'false'
    const razorpayKeyId =
        settingsMap.get('razorpay_key_id') ||
        process.env.RAZORPAY_KEY_ID?.trim() ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
        ''
    const hasRazorpaySecret = Boolean(
        settingsMap.get('razorpay_key_secret') || process.env.RAZORPAY_KEY_SECRET?.trim()
    )
    const isRequireEmailForAds = settingsMap.get('require_email_verification_for_ads') === 'true'
    const isRequireImagesForAds = settingsMap.get('require_images_for_ads') !== 'false'
    const isPrivacyControlsPanelEnabled = settingsMap.get('privacy_controls_panel_enabled') === 'true'
    const isAiAutoApproveEnabled = settingsMap.get('ai_auto_approve_enabled') === 'true'
    const aiProvider = (settingsMap.get('ai_provider') || 'gemini') as 'gemini' | 'openai' | 'groq'
    const aiModel = settingsMap.get('ai_model') || 'auto'
    const aiCustomInstructions = settingsMap.get('ai_custom_instructions') || ''
    const hasAiApiKey = Boolean(
        settingsMap.get('ai_api_key')?.trim() ||
        process.env.GEMINI_API_KEY?.trim() ||
        process.env.OPENAI_API_KEY?.trim() ||
        process.env.GROQ_API_KEY?.trim()
    )
    const isSmsVerificationEnabled = settingsMap.get('sms_verification_enabled') === 'true'
    const smsProvider = (settingsMap.get('sms_provider') || 'fast2sms') as 'fast2sms' | '2factor' | 'msg91' | 'twilio'
    const hasSmsApiKey = Boolean(settingsMap.get('sms_api_key')?.trim() || process.env.SMS_API_KEY?.trim())
    const smsSenderId = settingsMap.get('sms_sender_id') || ''
    const smsFromNumber = settingsMap.get('sms_from_number') || ''
    const isAdminPendingAlertsEnabled = settingsMap.get('admin_pending_email_alerts') !== 'false'
    const adminPendingAlertEmail = settingsMap.get('admin_pending_alert_email') || ''
    const adminPendingEmailIntervalMinutes = settingsMap.get('admin_pending_email_interval_minutes') || '60'
    const isUserAdPublishedEmailEnabled = settingsMap.get('user_ad_published_email_enabled') !== 'false'

    // Compute Moderator performance
    const moderatorStats = await computeModeratorStats(modsData || [])

    const pageViews = pvLogsData || []
    const pageViewsPeriod = pvPeriodData || []
    const usersPeriod = uPeriodData || []
    const messagesPeriod = mPeriodData || []
    const totalPageViews = totPvData || 0
    const totalMessagesCount = totMsgsData || 0
    const totalUsers = totUsersData || 0
    const trashedCount = trashCountData || 0
    const subscribers = subsData || []
    const contactMessages = contactMsgsData || []
    const recentAds = recAdsData || []
    const categoryBreakdown = catBreakdownData || []

    // Live & Stay Duration Metrics
    const liveActiveUsers = Math.max(liveUsersCount || 0, pageViews.filter(pv => new Date(pv.updatedAt) >= fortySecondsAgo).length)

    const activeStayRecords = pageViewsPeriod.filter(pv => pv.timeSpent > 0)
    const averageStayTime = activeStayRecords.length > 0
        ? Math.round(activeStayRecords.reduce((sum, r) => sum + r.timeSpent, 0) / activeStayRecords.length)
        : 0

    const bounces = pageViewsPeriod.filter(pv => pv.timeSpent < 5).length
    const bounceRate = pageViewsPeriod.length > 0 ? Math.round((bounces / pageViewsPeriod.length) * 100) : 0

    // Unique Visitors in selected range
    const periodUniqueIPs = Array.from(new Set(pageViewsPeriod.map(pv => pv.ip).filter(Boolean))) as string[]
    const periodUniqueVisitorsCount = periodUniqueIPs.length

    // Time Series Graph Buckets
    const numBuckets = range === '6m' ? 12 : range === '7d' ? 7 : 30
    const stepDays = range === '6m' ? 15 : 1

    const chartData: {
        label: string
        pageViews: number
        uniqueVisitors: number
        newUsers: number
        chatMessages: number
    }[] = []

    for (let i = numBuckets - 1; i >= 0; i--) {
        const start = new Date(Date.now() - (i + 1) * stepDays * 24 * 60 * 60 * 1000)
        start.setHours(0, 0, 0, 0)
        const end = new Date(Date.now() - i * stepDays * 24 * 60 * 60 * 1000)
        end.setHours(23, 59, 59, 999)

        const bucketViews = pageViewsPeriod.filter(pv => pv.createdAt >= start && pv.createdAt <= end)
        const bucketIPs = new Set(bucketViews.map(pv => pv.ip).filter(Boolean)).size
        const bucketUsers = usersPeriod.filter(u => u.createdAt >= start && u.createdAt <= end).length
        const bucketMessages = messagesPeriod.filter(m => m.createdAt >= start && m.createdAt <= end).length

        chartData.push({
            label: start.toLocaleDateString([], { month: 'short', day: 'numeric' }),
            pageViews: bucketViews.length,
            uniqueVisitors: bucketIPs,
            newUsers: bucketUsers,
            chatMessages: bucketMessages
        })
    }

    // Traffic Source & Search Engine Referrers Categorization
    let searchEngineVisits = 0
    let socialMediaVisits = 0
    let directVisits = 0
    let referralSiteVisits = 0

    const searchEngineBreakdown: Record<string, number> = {
        Google: 0,
        Bing: 0,
        Yahoo: 0,
        DuckDuckGo: 0,
        Ecosia: 0,
        Baidu: 0,
        Yandex: 0
    }

    const socialBreakdown: Record<string, number> = {
        WhatsApp: 0,
        Facebook: 0,
        'Twitter/X': 0,
        Instagram: 0,
        LinkedIn: 0,
        Reddit: 0,
        YouTube: 0
    }

    const referralSiteCounts: Record<string, number> = {}

    pageViewsPeriod.forEach(pv => {
        const ref = pv.referrer?.toLowerCase() || ''
        if (!ref) {
            directVisits++
            return
        }

        try {
            const refHost = new URL(pv.referrer!).hostname.toLowerCase()
            const baseHost = new URL(BASE_URL).hostname.toLowerCase()

            if (refHost === baseHost || refHost.includes('localhost') || refHost.includes('127.0.0.1')) {
                directVisits++
            } else if (refHost.includes('google')) {
                searchEngineVisits++
                searchEngineBreakdown.Google++
            } else if (refHost.includes('bing')) {
                searchEngineVisits++
                searchEngineBreakdown.Bing++
            } else if (refHost.includes('yahoo')) {
                searchEngineVisits++
                searchEngineBreakdown.Yahoo++
            } else if (refHost.includes('duckduckgo')) {
                searchEngineVisits++
                searchEngineBreakdown.DuckDuckGo++
            } else if (refHost.includes('baidu')) {
                searchEngineVisits++
                searchEngineBreakdown.Baidu++
            } else if (refHost.includes('yandex')) {
                searchEngineVisits++
                searchEngineBreakdown.Yandex++
            } else if (refHost.includes('ecosia')) {
                searchEngineVisits++
                searchEngineBreakdown.Ecosia++
            } else if (refHost.includes('whatsapp') || refHost.includes('wa.me')) {
                socialMediaVisits++
                socialBreakdown.WhatsApp++
            } else if (refHost.includes('facebook') || refHost.includes('fb.me')) {
                socialMediaVisits++
                socialBreakdown.Facebook++
            } else if (refHost.includes('twitter') || refHost.includes('t.co') || refHost.includes('x.com')) {
                socialMediaVisits++
                socialBreakdown['Twitter/X']++
            } else if (refHost.includes('instagram')) {
                socialMediaVisits++
                socialBreakdown.Instagram++
            } else if (refHost.includes('linkedin')) {
                socialMediaVisits++
                socialBreakdown.LinkedIn++
            } else if (refHost.includes('reddit')) {
                socialMediaVisits++
                socialBreakdown.Reddit++
            } else if (refHost.includes('youtube')) {
                socialMediaVisits++
                socialBreakdown.YouTube++
            } else {
                referralSiteVisits++
                referralSiteCounts[refHost] = (referralSiteCounts[refHost] || 0) + 1
            }
        } catch {
            directVisits++
        }
    })

    const periodTotalViews = pageViewsPeriod.length || 1

    // Device / Browser Breakdown
    let chrome = 0, safari = 0, firefox = 0, edge = 0, otherBrowser = 0
    let mobile = 0, desktop = 0, tablet = 0

    pageViewsPeriod.forEach(pv => {
        const dev = pv.device || 'Desktop'
        if (dev === 'Mobile') mobile++
        else if (dev === 'Tablet') tablet++
        else desktop++

        const ua = pv.userAgent?.toLowerCase() || ''
        if (ua.includes('edg/')) edge++
        else if (ua.includes('chrome') || ua.includes('chromium')) chrome++
        else if (ua.includes('safari') && !ua.includes('chrome')) safari++
        else if (ua.includes('firefox')) firefox++
        else otherBrowser++
    })

    // Top Pages
    const pageCounts: Record<string, number> = {}
    pageViewsPeriod.forEach(pv => {
        let path = pv.url
        if (path.startsWith('/ads/') && path !== '/ads') {
            path = '/ads/[listing-detail]'
        }
        pageCounts[path] = (pageCounts[path] || 0) + 1
    })

    const topPages = Object.entries(pageCounts)
        .map(([url, count]) => ({ url, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)

    // Location & State Breakdown
    const locationCounts: Record<string, { location: string; views: number; ips: Set<string> }> = {}
    const stateCounts: Record<string, { views: number; ips: Set<string> }> = {}

    pageViewsPeriod.forEach(pv => {
        const loc = pv.location || 'India (Local)'
        if (!locationCounts[loc]) locationCounts[loc] = { location: loc, views: 0, ips: new Set() }
        locationCounts[loc].views++
        if (pv.ip) locationCounts[loc].ips.add(pv.ip)

        const parts = loc.split(',')
        const stateName = (parts.length > 1 ? parts[0] : loc).trim()
        if (!stateCounts[stateName]) stateCounts[stateName] = { views: 0, ips: new Set() }
        stateCounts[stateName].views++
        if (pv.ip) stateCounts[stateName].ips.add(pv.ip)
    })

    const initialGlobeData = Object.values(locationCounts).map(item => ({
        location: item.location,
        views: item.views,
        visitors: item.ips.size || 1
    })).sort((a, b) => b.views - a.views)

    const stateBreakdown = Object.entries(stateCounts).map(([name, data]) => ({
        name,
        views: data.views,
        visitors: data.ips.size || 1,
        percent: periodTotalViews > 0 ? Math.round((data.views / periodTotalViews) * 100) : 0
    })).sort((a, b) => b.views - a.views)

    const topReferralSites = Object.entries(referralSiteCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)

    return {
        range,
        rangeDays,
        periodStartDate: periodStartDate.toISOString(),
        liveActiveUsers,
        totalPageViews,
        periodViewsCount: pageViewsPeriod.length,
        periodUniqueVisitorsCount,
        periodUsersCount: usersPeriod.length,
        totalUsers,
        periodMessagesCount: messagesPeriod.length,
        totalMessagesCount,
        averageStayTime,
        bounceRate,
        chartData,
        searchEngineVisits,
        searchEngineBreakdown,
        socialMediaVisits,
        socialBreakdown,
        referralSiteVisits,
        directVisits,
        topReferralSites,
        deviceStats: {
            desktop,
            desktopPercent: periodTotalViews > 0 ? Math.round((desktop / periodTotalViews) * 100) : 0,
            mobile,
            mobilePercent: periodTotalViews > 0 ? Math.round((mobile / periodTotalViews) * 100) : 0,
            tablet,
            tabletPercent: periodTotalViews > 0 ? Math.round((tablet / periodTotalViews) * 100) : 0
        },
        browserStats: {
            chrome,
            chromePercent: periodTotalViews > 0 ? Math.round((chrome / periodTotalViews) * 100) : 0,
            safari,
            safariPercent: periodTotalViews > 0 ? Math.round((safari / periodTotalViews) * 100) : 0,
            firefox,
            firefoxPercent: periodTotalViews > 0 ? Math.round((firefox / periodTotalViews) * 100) : 0,
            edge,
            edgePercent: periodTotalViews > 0 ? Math.round((edge / periodTotalViews) * 100) : 0,
            others: otherBrowser,
            othersPercent: periodTotalViews > 0 ? Math.round((otherBrowser / periodTotalViews) * 100) : 0
        },
        topPages,
        pageViewsLogs: pageViews.map(pv => ({
            id: pv.id,
            ip: pv.ip,
            location: pv.location,
            device: pv.device,
            userAgent: pv.userAgent,
            referrer: pv.referrer,
            url: pv.url,
            timeSpent: pv.timeSpent,
            createdAt: pv.createdAt ? new Date(pv.createdAt).toISOString() : new Date().toISOString(),
            updatedAt: pv.updatedAt ? new Date(pv.updatedAt).toISOString() : new Date().toISOString()
        })),
        stateBreakdown,
        initialGlobeData,
        categoryBreakdown: categoryBreakdown.map(c => ({
            category: c.category,
            count: c._count?._all || 0,
            views: c._sum?.views || 0
        })),
        recentAds: recentAds.map(ad => ({
            id: ad.id,
            slug: ad.slug || null,
            title: ad.title,
            price: ad.price,
            category: ad.category,
            status: ad.status,
            hasRealImage: adHasRealImage(ad.images),
            createdAt: ad.createdAt ? new Date(ad.createdAt).toISOString() : new Date().toISOString(),
            userName: ad.user?.name || 'Seller',
            userEmail: ad.user?.email || ''
        })),
        subscribers: subscribers.map(s => ({
            id: s.id,
            email: s.email,
            createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString()
        })),
        contactMessages: contactMessages.map(m => ({
            id: m.id,
            name: m.name,
            email: m.email,
            subject: m.subject,
            message: m.message,
            read: Boolean(m.read),
            createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString()
        })),
        moderatorStats,
        systemSettings: {
            isGoogleAdsEnabled,
            isExcludeAdminIp,
            excludedIpList,
            moderatorDeleteLimit,
            contactEmail,
            isAutoApproveAds,
            customHeaderCode,
            customFooterCode,
            isCustomHeaderEnabled,
            isCustomFooterEnabled,
            razorpayKeyId,
            hasRazorpaySecret,
            isRequireEmailForAds,
            isRequireImagesForAds,
            isPrivacyControlsPanelEnabled,
            isAiAutoApproveEnabled,
            aiProvider,
            aiModel,
            aiCustomInstructions,
            hasAiApiKey,
            isSmsVerificationEnabled,
            smsProvider,
            hasSmsApiKey,
            smsSenderId,
            smsFromNumber,
            isAdminPendingAlertsEnabled,
            adminPendingAlertEmail,
            adminPendingEmailIntervalMinutes,
            isUserAdPublishedEmailEnabled,
        },
        trashedCount
    }
}

export default async function AdminDashboard({
    searchParams,
}: {
    searchParams: Promise<{ range?: string; refresh?: string; tab?: string }>
}) {
    const { range: rawRange, refresh, tab } = await searchParams
    const range = (rawRange === '30d' || rawRange === '6m') ? rawRange : '7d'
    const rangeDays = range === '6m' ? 180 : range === '30d' ? 30 : 7
    const shouldRefresh = refresh === 'true'

    const cacheKey = `admin:analytics:v4:${range}`
    const statsCacheKey = 'admin:live-marketplace-stats:v2'
    const pulseCacheKey = 'admin:today-pulse:v2'

    if (shouldRefresh) {
        lastAnalyticsSnapshotByRange.delete(range)
        await delCache([
            cacheKey,
            statsCacheKey,
            pulseCacheKey,
            'admin:bi-growth-report:v2',
            'admin:system-monitoring:v2',
        ])
    }

    let isCached = true

    const refreshAnalyticsAndCache = async (): Promise<AnalyticsDataProps> => {
        const existing = inflightAnalyticsByRange.get(range)
        if (existing) return existing
        const p = computeAdminAnalytics(range, rangeDays)
            .then(async fresh => {
                lastAnalyticsSnapshotByRange.set(range, fresh)
                await setCache(cacheKey, fresh, 600).catch(() => {})
                return fresh
            })
            .finally(() => {
                inflightAnalyticsByRange.delete(range)
            })
        inflightAnalyticsByRange.set(range, p)
        return p
    }

    const fetchAnalyticsTask = (async (): Promise<AnalyticsDataProps> => {
        if (!shouldRefresh) {
            const cached = await getCache<AnalyticsDataProps>(cacheKey).catch(() => null)
            if (cached) {
                lastAnalyticsSnapshotByRange.set(range, cached)
                return cached
            }
            const staleSnapshot = lastAnalyticsSnapshotByRange.get(range)
            if (staleSnapshot) {
                try {
                    after(() => {
                        void refreshAnalyticsAndCache().catch(() => {})
                    })
                } catch {
                    void refreshAnalyticsAndCache().catch(() => {})
                }
                return staleSnapshot
            }
        }
        isCached = false
        return refreshAnalyticsAndCache()
    })()

    const fetchConfigTask = Promise.all([
        prisma.systemSetting
            .findMany({
                where: {
                    OR: [
                        { key: { in: ADMIN_CONFIG_SETTING_KEYS } },
                        { key: { startsWith: 'mod_invite_' } },
                    ],
                },
            })
            .catch(() => []),
        getAiModerationConfig(),
    ])

    const fetchMarketplaceStatsTask = getOrSetCache(statsCacheKey, 120, async () => {
        const now = Date.now()
        const d24hMs = now - 24 * 60 * 60 * 1000
        const d7dMs = now - 7 * 24 * 60 * 60 * 1000
        const d30d = new Date(now - 30 * 24 * 60 * 60 * 1000)

        const [
            totalUsersLive,
            recentUsers30d,
            adStatusGroups,
            reportedGroups,
            featuredAdsCount,
            recentAds30d,
            topLocGroups,
            auditLogs,
        ] = await Promise.all([
            prisma.user.count(),
            prisma.user.findMany({
                where: { createdAt: { gte: d30d } },
                select: { createdAt: true },
                take: 5000,
            }),
            prisma.ad.groupBy({
                by: ['status'],
                _count: { _all: true },
            }),
            prisma.report.groupBy({ by: ['adId'] }).catch(() => []),
            prisma.ad.count({ where: { isFeatured: true, status: 'ACTIVE' } }),
            prisma.ad.findMany({
                where: { createdAt: { gte: d30d } },
                select: { createdAt: true },
                take: 5000,
            }),
            prisma.ad.groupBy({
                by: ['city', 'state'],
                where: { status: 'ACTIVE' },
                _count: { _all: true },
                orderBy: { _count: { city: 'desc' } },
                take: 10,
            }),
            getAdminAuditLogs(40),
        ])

        let newUsers24h = 0
        let newUsers7d = 0
        for (const u of recentUsers30d) {
            const t = u.createdAt.getTime()
            if (t >= d7dMs) newUsers7d++
            if (t >= d24hMs) newUsers24h++
        }

        let dailyPostingCount = 0
        let weeklyPostingCount = 0
        for (const a of recentAds30d) {
            const t = a.createdAt.getTime()
            if (t >= d7dMs) weeklyPostingCount++
            if (t >= d24hMs) dailyPostingCount++
        }

        const statusMap = new Map(adStatusGroups.map(g => [g.status, g._count._all]))
        const trashedAds = statusMap.get('TRASHED') || 0
        const totalAllStatuses = adStatusGroups.reduce((sum, g) => sum + g._count._all, 0)

        const activeLocations = (topLocGroups || [])
            .map(g => ({
                location: [g.city, g.state].filter(Boolean).join(', ') || 'India',
                count: g._count._all,
            }))
            .sort((a, b) => b.count - a.count)

        return {
            totalUsers: totalUsersLive,
            newUsers24h,
            newUsers7d,
            newUsers30d: recentUsers30d.length,
            totalAds: Math.max(0, totalAllStatuses - trashedAds),
            pendingAdsCount: statusMap.get('PENDING') || 0,
            approvedAdsCount: statusMap.get('ACTIVE') || 0,
            rejectedAdsCount: statusMap.get('REJECTED') || 0,
            expiredAdsCount: statusMap.get('EXPIRED') || 0,
            reportedAdsCount: reportedGroups.length,
            featuredAdsCount,
            dailyPostingCount,
            weeklyPostingCount,
            monthlyPostingCount: recentAds30d.length,
            activeLocations,
            auditLogs,
        }
    })

    const fetchTodayPulseTask = getOrSetCache<AdminTodayPulseProps>(pulseCacheKey, 60, async () => {
        const { todayStartUtc, yesterdayStartUtc } = getIstDayBounds()
        const sixtySecAgo = new Date(Date.now() - 60 * 1000)
        const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000)

        const [
            liveNowCount,
            todayViewsRows,
            todayUsersList,
            yesterdayUsersCount,
            todayAdsList,
            yesterdayAdsCount,
            pendingCount,
            unpublishedNoImageCount,
            reportedGroups,
            unreadContactCount,
            topActiveAdsFallback,
        ] = await Promise.all([
            prisma.pageView.count({
                where: {
                    createdAt: { gte: twoHoursAgo },
                    updatedAt: { gte: sixtySecAgo },
                },
            }),
            prisma.pageView.findMany({
                where: { createdAt: { gte: todayStartUtc } },
                select: { ip: true, url: true },
                orderBy: { createdAt: 'desc' },
                take: 1200,
            }),
            prisma.user.findMany({
                where: { createdAt: { gte: todayStartUtc } },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    emailVerified: true,
                    createdAt: true,
                },
                orderBy: { createdAt: 'desc' },
                take: 30,
            }),
            prisma.user.count({
                where: { createdAt: { gte: yesterdayStartUtc, lt: todayStartUtc } },
            }),
            prisma.ad.findMany({
                where: { createdAt: { gte: todayStartUtc }, status: { not: 'TRASHED' } },
                select: { status: true },
            }),
            prisma.ad.count({
                where: {
                    createdAt: { gte: yesterdayStartUtc, lt: todayStartUtc },
                    status: { not: 'TRASHED' },
                },
            }),
            prisma.ad.count({ where: { status: 'PENDING', deletedAt: null } }),
            prisma.ad.count({ where: { status: 'UNPUBLISHED', deletedAt: null } }),
            prisma.report.groupBy({ by: ['adId'] }).catch(() => []),
            prisma.contactMessage.count({ where: { read: false } }).catch(() => 0),
            prisma.ad.findMany({
                where: { status: 'ACTIVE', deletedAt: null },
                select: {
                    id: true,
                    slug: true,
                    title: true,
                    category: true,
                    city: true,
                    state: true,
                    price: true,
                    images: true,
                    views: true,
                    createdAt: true,
                },
                orderBy: [{ views: 'desc' }, { updatedAt: 'desc' }],
                take: 8,
            }),
        ])

        const todayUniqueVisitors = new Set(
            todayViewsRows.map(r => r.ip).filter(Boolean)
        ).size

        // Count today's ad detail pageviews (`/ads/<slug-or-id>`) excluding `/ads/category/...`, `/ads/state/...`, `/ads/city/...`
        const adHitCounts = new Map<string, number>()
        for (const pv of todayViewsRows) {
            const rawUrl = (pv.url || '').split('?')[0]
            if (!rawUrl.startsWith('/ads/')) continue
            const rest = rawUrl.slice(5)
            if (
                !rest ||
                rest.includes('/') ||
                rest === 'category' ||
                rest === 'state' ||
                rest === 'city' ||
                rest === 'topic'
            ) {
                continue
            }
            adHitCounts.set(rest, (adHitCounts.get(rest) || 0) + 1)
        }

        const topHitTokens = Array.from(adHitCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([token]) => token)

        let matchedTodayAds: typeof topActiveAdsFallback = []
        if (topHitTokens.length > 0) {
            matchedTodayAds = await prisma.ad
                .findMany({
                    where: {
                        status: 'ACTIVE',
                        deletedAt: null,
                        OR: [{ slug: { in: topHitTokens } }, { id: { in: topHitTokens } }],
                    },
                    select: {
                        id: true,
                        slug: true,
                        title: true,
                        category: true,
                        city: true,
                        state: true,
                        price: true,
                        images: true,
                        views: true,
                        createdAt: true,
                    },
                })
                .catch(() => [])
        }

        const mergedMap = new Map<string, TodayMostViewedAdItem>()
        for (const ad of [...matchedTodayAds, ...topActiveAdsFallback]) {
            if (mergedMap.has(ad.id)) continue
            const hitsBySlug = ad.slug ? adHitCounts.get(ad.slug) || 0 : 0
            const hitsById = adHitCounts.get(ad.id) || 0
            const viewsToday = hitsBySlug + hitsById
            const imgs = parseImages(ad.images)
            mergedMap.set(ad.id, {
                id: ad.id,
                slug: ad.slug,
                title: ad.title,
                category: ad.category,
                city: ad.city,
                state: ad.state,
                price: ad.price || 0,
                imageUrl: imgs[0] || null,
                viewsToday,
                totalViews: ad.views || 0,
                isPostedToday: ad.createdAt >= todayStartUtc,
            })
        }

        const mostViewedAdsToday = Array.from(mergedMap.values())
            .sort((a, b) => {
                if (b.viewsToday !== a.viewsToday) return b.viewsToday - a.viewsToday
                return b.totalViews - a.totalViews
            })
            .slice(0, 6)

        return {
            liveUsersNow: liveNowCount,
            todayUniqueVisitors,
            todayPageViews: todayViewsRows.length,
            todayRegisteredUsers: todayUsersList.length,
            yesterdayRegisteredUsers: yesterdayUsersCount,
            todayAdsPosted: todayAdsList.length,
            yesterdayAdsPosted: yesterdayAdsCount,
            todayAdsLive: todayAdsList.filter(a => a.status === 'ACTIVE').length,
            todayAdsPending: todayAdsList.filter(a => a.status === 'PENDING').length,
            todayAdsUnpublished: todayAdsList.filter(a => a.status === 'UNPUBLISHED').length,
            pendingApprovalsCount: pendingCount,
            unpublishedNoImageCount,
            flaggedReportsCount: reportedGroups.length,
            unreadInquiriesCount: unreadContactCount,
            mostViewedAdsToday,
            todayRecentUsers: todayUsersList.slice(0, 6).map(u => ({
                id: u.id,
                name: u.name || 'New User',
                email: u.email,
                emailVerified: Boolean(u.emailVerified),
                createdAt: u.createdAt.toISOString(),
            })),
        }
    })

    const fetchGrowthTask = getQuickOrBackgroundBusinessGrowthReport(
        tab === 'growth' || shouldRefresh
    ).catch(() => undefined)

    const [
        rawAnalyticsPayload,
        [freshSettings, aiModConfig],
        redisStatus,
        liveMarketplaceStats,
        todayPulse,
        businessGrowth,
    ] = await Promise.all([
        fetchAnalyticsTask,
        fetchConfigTask,
        checkRedisStatus().catch(() => ({ connected: false, latencyMs: null })),
        fetchMarketplaceStatsTask.catch(() => null),
        fetchTodayPulseTask.catch(() => undefined),
        fetchGrowthTask,
    ])

    const analyticsPayload = rawAnalyticsPayload || (await computeAdminAnalytics(range, rangeDays))

    try {
        const settingsMap = new Map(freshSettings.map(s => [s.key, s.value]))
        analyticsPayload.systemSettings = {
            isGoogleAdsEnabled: settingsMap.get('google_ads_enabled') !== 'false',
            isExcludeAdminIp: settingsMap.get('exclude_admin_ip_tracking') !== 'false',
            excludedIpList: settingsMap.get('excluded_ip_list') || '',
            moderatorDeleteLimit: settingsMap.get('moderator_delete_limit') || '5',
            contactEmail: settingsMap.get('contact_email') || 'info@myadsindia.com',
            isAutoApproveAds: settingsMap.get('ads_auto_approve') === 'true',
            customHeaderCode: stripLegacyTrackersFromCustomCode(settingsMap.get('custom_header_code')),
            customFooterCode: stripLegacyTrackersFromCustomCode(settingsMap.get('custom_footer_code')),
            isCustomHeaderEnabled: settingsMap.get('custom_header_enabled') !== 'false',
            isCustomFooterEnabled: settingsMap.get('custom_footer_enabled') !== 'false',
            razorpayKeyId:
                settingsMap.get('razorpay_key_id') ||
                process.env.RAZORPAY_KEY_ID?.trim() ||
                process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
                '',
            hasRazorpaySecret: Boolean(
                settingsMap.get('razorpay_key_secret') || process.env.RAZORPAY_KEY_SECRET?.trim()
            ),
            isRequireEmailForAds: settingsMap.get('require_email_verification_for_ads') === 'true',
            isRequireImagesForAds: settingsMap.get('require_images_for_ads') !== 'false',
            isPrivacyControlsPanelEnabled: settingsMap.get('privacy_controls_panel_enabled') === 'true',
            isAiAutoApproveEnabled: aiModConfig.enabled,
            aiProvider: aiModConfig.provider,
            aiModel: aiModConfig.model,
            aiCustomInstructions: aiModConfig.customInstructions,
            hasAiApiKey: aiModConfig.hasKey,
            aiKeySlots: aiModConfig.publicSlots,
            isSmsVerificationEnabled: settingsMap.get('sms_verification_enabled') === 'true',
            smsProvider: (settingsMap.get('sms_provider') || 'fast2sms') as 'fast2sms' | '2factor' | 'msg91' | 'twilio',
            hasSmsApiKey: Boolean(settingsMap.get('sms_api_key')?.trim() || process.env.SMS_API_KEY?.trim()),
            smsSenderId: settingsMap.get('sms_sender_id') || '',
            smsFromNumber: settingsMap.get('sms_from_number') || '',
            isAdminPendingAlertsEnabled: settingsMap.get('admin_pending_email_alerts') !== 'false',
            adminPendingAlertEmail: settingsMap.get('admin_pending_alert_email') || '',
            adminPendingEmailIntervalMinutes: settingsMap.get('admin_pending_email_interval_minutes') || '60',
            isUserAdPublishedEmailEnabled: settingsMap.get('user_ad_published_email_enabled') !== 'false',
        }

        const nowInviteMs = Date.now()
        analyticsPayload.pendingModeratorInvites = freshSettings
            .filter(s => s.key.startsWith('mod_invite_'))
            .map(row => {
                try {
                    const parsed = JSON.parse(row.value)
                    const token = parsed.token || row.key.replace(/^mod_invite_/, '')
                    if (!parsed?.email || (parsed.expiresAt && new Date(parsed.expiresAt).getTime() < nowInviteMs)) {
                        return null
                    }
                    return {
                        token,
                        email: parsed.email,
                        userName: parsed.userName || null,
                        userExists: Boolean(parsed.userExists),
                        invitedBy: parsed.invitedBy || 'Admin',
                        createdAt: parsed.createdAt || new Date().toISOString(),
                        expiresAt: parsed.expiresAt || new Date(nowInviteMs + 7 * 86400000).toISOString(),
                        inviteLink: `${BASE_URL}/auth/accept-moderator?token=${token}`,
                    }
                } catch {
                    return null
                }
            })
            .filter((x): x is NonNullable<typeof x> => x !== null)
    } catch {
        // Fallback to cached systemSettings if DB is momentarily busy
    }

    analyticsPayload.redisStatus = {
        connected: redisStatus.connected,
        latencyMs: redisStatus.latencyMs,
        isCached: isCached && !shouldRefresh,
    }

    if (liveMarketplaceStats) {
        analyticsPayload.marketplaceStats = {
            ...liveMarketplaceStats,
            popularCategories: [...(analyticsPayload.categoryBreakdown || [])].sort(
                (a, b) => b.count - a.count
            ),
        }
    }

    if (todayPulse) {
        analyticsPayload.todayPulse = todayPulse
        analyticsPayload.liveActiveUsers = Math.max(
            analyticsPayload.liveActiveUsers || 0,
            todayPulse.liveUsersNow
        )
    }

    if (businessGrowth) {
        analyticsPayload.businessGrowth = businessGrowth
    }

    return (
        <AdminAnalyticsClient data={analyticsPayload} initialTab={tab} />
    )
}
