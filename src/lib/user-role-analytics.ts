import prisma from '@/lib/prisma'
import {
    MAX_ACTIVE_FREE_ADS,
    MAX_FREE_ADS_PER_USER,
    getDaysUntilExpiry,
    isAdExpired,
    isAdPostedThisMonth,
} from '@/lib/ad-quality'
import { getAdRejectionReasonsMap } from '@/lib/admin-notifications'
import { getBusinessTypeLabel, maskGstinForPublic } from '@/lib/negobid-meta'
import { DEFAULT_USER_PRIVACY, type UserPrivacySettings } from '@/lib/privacy-origin'
import { SELLER_BADGE_MAP, resolveSellerIdentityTier } from '@/lib/seller-badge-meta'
import { getCanonicalSellerHandle } from '@/lib/seo'

export interface DailyViewPoint {
    dateKey: string
    label: string
    views: number
}

export interface LocationTrafficItem {
    location: string
    count: number
}

export interface VisitorActivityItem {
    id: string
    visitorUserId: string | null
    visitorName: string
    contactPerson: string | null
    roleLabel: string
    gstVerified: boolean
    isRegistered: boolean
    isPrivate: boolean
    profileHref: string | null
    chatHref: string | null
    targetKind: 'STOREFRONT' | 'PRODUCT' | 'RFQ'
    targetAdId: string | null
    targetLabel: string
    targetHref: string
    location: string
    device: string
    timeSpentSeconds: number
    visitCount: number
    visitedAt: string
    // Buyer-RFQ specific enrichment: did this visiting seller already place a bid?
    hasPlacedBid?: boolean
    bidUnitPrice?: number | null
    bidCurrency?: string | null
}

export interface DashboardListingItem {
    id: string
    listingType: string
    title: string
    slug: string | null
    category: string
    price: number
    currencyCode: string
    budgetMin: number | null
    budgetMax: number | null
    quantity: number | null
    unit: string | null
    moq: number | null
    moqUnit: string | null
    city: string | null
    state: string | null
    location: string | null
    status: string
    displayStatus: string
    isFeatured: boolean
    views: number
    savesCount: number
    inquiriesCount: number
    bidCount: number
    lowestBidUnitPrice: number | null
    awardedBidId: string | null
    rfqPrivacyMode: string
    images: string
    daysLeft: number
    expired: boolean
    rejectionLabel: string | null
    createdAt: string
}

export interface SellerSubmittedBidItem {
    id: string
    adId: string
    adTitle: string
    adSlug: string | null
    adCategory: string
    adCityState: string
    adQuantity: number | null
    adUnit: string | null
    unitPrice: number
    totalPrice: number | null
    currencyCode: string
    deliveryDays: number
    status: string
    contactUnlocked: boolean
    conversationId: string | null
    updatedAt: string
}

export interface IncomingRfqBidSummary {
    id: string
    adId: string
    rfqTitle: string
    rfqSlug: string | null
    sellerId: string
    sellerName: string
    sellerHandle: string
    sellerRoleLabel: string
    sellerGstVerified: boolean
    unitPrice: number
    totalPrice: number | null
    currencyCode: string
    deliveryDays: number
    sampleAvailable: boolean
    status: string
    conversationId: string | null
    createdAt: string
}

export interface NegotiationThreadSummary {
    id: string
    contextType: string
    dealStatus: string
    partnerId: string | null
    partnerName: string
    partnerCompany: string | null
    adTitle: string | null
    adHref: string | null
    lastMessagePreview: string
    lastInquiryType: string | null
    lastOfferPrice: number | null
    updatedAt: string
}

export interface SavedProductSummary {
    id: string
    adId: string
    title: string
    slug: string | null
    listingType: string
    price: number
    currencyCode: string
    category: string
    companyName: string | null
    cityState: string
    images: string
}

export interface UserDualDashboardPayload {
    defaultMode: 'seller' | 'buyer'
    account: {
        id: string
        name: string
        companyName: string | null
        username: string | null
        canonicalHandle: string
        email: string
        phone: string | null
        emailVerified: boolean
        role: string
        businessRole: string
        businessType: string | null
        businessTypeLabel: string
        maskedGstin: string | null
        gstVerified: boolean
        bidCredits: number
        tier: string
        badgeMeta: {
            icon: string
            fullLabel: string
            pillBg: string
            pillBorder: string
            pillColor: string
        } | null
        completenessScore: number
        isFreeUser: boolean
        isFreeLimitReached: boolean
        currentLiveFreeSlots: number
        usedFreeSlots: number
        maxActiveFreeAds: number
        maxMonthlyFreeAds: number
    }
    seller: {
        activeProductsCount: number
        totalProductsCount: number
        pendingOrPausedProductsCount: number
        productViewsTotal: number
        storefrontViewsCount: number
        totalSellerViews: number
        viewsLast7Days: number
        uniqueVisitorsCount: number
        registeredVisitorsCount: number
        avgDwellSeconds: number
        productSavesReceived: number
        inquiriesThreadsCount: number
        counterOffersReceivedCount: number
        sampleRequestsReceivedCount: number
        bidsSubmittedCount: number
        bidsShortlistedCount: number
        bidsWonCount: number
        winRatePercent: number
        pipelineValueInr: number
        wonRevenueValueInr: number
        dailyTrend7d: DailyViewPoint[]
        topVisitorLocations: LocationTrafficItem[]
        deviceBreakdown: { desktop: number; mobile: number; tablet: number }
        recentVisitors: VisitorActivityItem[]
        products: DashboardListingItem[]
        submittedBids: SellerSubmittedBidItem[]
        dealThreads: NegotiationThreadSummary[]
    }
    buyer: {
        activeRfqsCount: number
        totalRfqsCount: number
        awardedRfqsCount: number
        rfqViewsTotal: number
        viewsLast7Days: number
        uniqueSellersVisitedCount: number
        registeredSellersVisitedCount: number
        avgDwellSeconds: number
        rfqBookmarksBySellers: number
        incomingBidsCount: number
        shortlistedBidsCount: number
        estimatedSavingsInr: number
        awardedSpendInr: number
        activeSupplierChatsCount: number
        counterOffersSentCount: number
        sampleRequestsSentCount: number
        savedItemsCount: number
        dailyTrend7d: DailyViewPoint[]
        topSupplierLocations: LocationTrafficItem[]
        deviceBreakdown: { desktop: number; mobile: number; tablet: number }
        recentVisitingSellers: VisitorActivityItem[]
        rfqs: DashboardListingItem[]
        incomingBids: IncomingRfqBidSummary[]
        supplierThreads: NegotiationThreadSummary[]
        savedItems: SavedProductSummary[]
    }
}

function buildLast7DayBuckets(now: Date): { key: string; label: string }[] {
    const buckets: { key: string; label: string }[] = []
    for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
        const key = d.toISOString().slice(0, 10)
        const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        buckets.push({ key, label })
    }
    return buckets
}

function normalizePath(rawUrl: string): string {
    if (!rawUrl) return '/'
    try {
        const qIdx = rawUrl.indexOf('?')
        const clean = (qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl).trim()
        return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean
    } catch {
        return rawUrl
    }
}

export async function loadUserDualDashboardData(
    userId: string,
    requestedMode?: string | null
): Promise<UserDualDashboardPayload | null> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            phone: true,
            emailVerified: true,
            role: true,
            companyName: true,
            gstin: true,
            gstVerified: true,
            businessRole: true,
            businessType: true,
            bidCredits: true,
            ads: {
                where: { status: { not: 'TRASHED' }, deletedAt: null },
                orderBy: { createdAt: 'desc' },
                take: 250,
                select: {
                    id: true,
                    listingType: true,
                    title: true,
                    slug: true,
                    category: true,
                    price: true,
                    currencyCode: true,
                    budgetMin: true,
                    budgetMax: true,
                    quantity: true,
                    unit: true,
                    moq: true,
                    moqUnit: true,
                    city: true,
                    state: true,
                    location: true,
                    status: true,
                    isFeatured: true,
                    views: true,
                    bidCount: true,
                    awardedBidId: true,
                    rfqPrivacyMode: true,
                    images: true,
                    createdAt: true,
                    updatedAt: true,
                },
            },
        },
    })

    if (!user) return null

    const allAds = user.ads || []
    const sellerAdsRaw = allAds.filter(a => a.listingType !== 'BUYER_REQUIREMENT')
    const buyerRfqsRaw = allAds.filter(a => a.listingType === 'BUYER_REQUIREMENT')
    const allMyAdIds = allAds.map(a => a.id)
    const myRfqIds = buyerRfqsRaw.map(a => a.id)
    const rejectedAdIds = allAds.filter(a => a.status === 'REJECTED').map(a => a.id)

    const canonicalHandle = getCanonicalSellerHandle(user)

    // Build URL lookup tables for indexed PageView query
    const sellerUrlTargets = new Map<
        string,
        { kind: 'STOREFRONT' | 'PRODUCT'; adId: string | null; label: string; href: string }
    >()
    const storefrontHref = `/seller/${canonicalHandle}`
    sellerUrlTargets.set(`/seller/${user.id}`.toLowerCase(), {
        kind: 'STOREFRONT',
        adId: null,
        label: user.companyName || `${user.name || 'My'} Storefront`,
        href: storefrontHref,
    })
    sellerUrlTargets.set(storefrontHref.toLowerCase(), {
        kind: 'STOREFRONT',
        adId: null,
        label: user.companyName || `${user.name || 'My'} Storefront`,
        href: storefrontHref,
    })
    if (user.username) {
        sellerUrlTargets.set(`/seller/${user.username}`.toLowerCase(), {
            kind: 'STOREFRONT',
            adId: null,
            label: user.companyName || `${user.name || 'My'} Storefront`,
            href: storefrontHref,
        })
    }

    for (const ad of sellerAdsRaw) {
        const href = `/ads/${ad.slug || ad.id}`
        sellerUrlTargets.set(`/ads/${ad.id}`.toLowerCase(), {
            kind: 'PRODUCT',
            adId: ad.id,
            label: ad.title,
            href,
        })
        if (ad.slug) {
            sellerUrlTargets.set(`/ads/${ad.slug}`.toLowerCase(), {
                kind: 'PRODUCT',
                adId: ad.id,
                label: ad.title,
                href,
            })
        }
    }

    const buyerUrlTargets = new Map<
        string,
        { kind: 'RFQ'; adId: string; label: string; href: string }
    >()
    for (const rfq of buyerRfqsRaw) {
        const href = `/ads/${rfq.slug || rfq.id}`
        buyerUrlTargets.set(`/ads/${rfq.id}`.toLowerCase(), {
            kind: 'RFQ',
            adId: rfq.id,
            label: rfq.title,
            href,
        })
        if (rfq.slug) {
            buyerUrlTargets.set(`/ads/${rfq.slug}`.toLowerCase(), {
                kind: 'RFQ',
                adId: rfq.id,
                label: rfq.title,
                href,
            })
        }
    }

    // Collect exact URL variants (original case + lowercase) for Prisma `in` index scan
    const candidateUrlsSet = new Set<string>([
        `/seller/${user.id}`,
        storefrontHref,
        ...(user.username ? [`/seller/${user.username}`] : []),
        ...allAds.flatMap(a => [`/ads/${a.id}`, ...(a.slug ? [`/ads/${a.slug}`] : [])]),
    ])
    const candidateUrls = Array.from(candidateUrlsSet)

    const [
        planRow,
        rejectionMap,
        favGroupByAd,
        mySavedRows,
        mySubmittedBidsRows,
        incomingBidsRows,
        conversationsRows,
        pageViewsRows,
    ] = await Promise.all([
        prisma.systemSetting
            .findUnique({ where: { key: `user_plan_${userId}` } })
            .catch(() => null),
        rejectedAdIds.length > 0 ? getAdRejectionReasonsMap(rejectedAdIds) : Promise.resolve(new Map()),
        allMyAdIds.length > 0
            ? prisma.favorite.groupBy({
                  by: ['adId'],
                  _count: { _all: true },
                  where: { adId: { in: allMyAdIds } },
              })
            : Promise.resolve([]),
        prisma.favorite.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 8,
            include: {
                ad: {
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        listingType: true,
                        price: true,
                        currencyCode: true,
                        category: true,
                        companyName: true,
                        city: true,
                        state: true,
                        images: true,
                        status: true,
                        deletedAt: true,
                    },
                },
            },
        }),
        prisma.bid.findMany({
            where: { sellerId: userId },
            orderBy: { updatedAt: 'desc' },
            take: 50,
            include: {
                ad: {
                    select: {
                        id: true,
                        slug: true,
                        title: true,
                        category: true,
                        quantity: true,
                        unit: true,
                        city: true,
                        state: true,
                    },
                },
            },
        }),
        myRfqIds.length > 0
            ? prisma.bid.findMany({
                  where: {
                      adId: { in: myRfqIds },
                      status: { not: 'WITHDRAWN' },
                  },
                  orderBy: [{ unitPrice: 'asc' }, { createdAt: 'desc' }],
                  take: 80,
                  include: {
                      ad: { select: { id: true, title: true, slug: true } },
                      seller: {
                          select: {
                              id: true,
                              name: true,
                              username: true,
                              companyName: true,
                              businessType: true,
                              gstin: true,
                              gstVerified: true,
                          },
                      },
                  },
              })
            : Promise.resolve([]),
        prisma.conversation.findMany({
            where: {
                participants: { some: { id: userId } },
            },
            orderBy: { updatedAt: 'desc' },
            take: 40,
            include: {
                ad: {
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        listingType: true,
                        userId: true,
                    },
                },
                participants: {
                    select: {
                        id: true,
                        name: true,
                        companyName: true,
                    },
                },
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 8,
                    select: {
                        id: true,
                        content: true,
                        senderId: true,
                        inquiryType: true,
                        offerPrice: true,
                        createdAt: true,
                    },
                },
            },
        }),
        candidateUrls.length > 0
            ? prisma.pageView.findMany({
                  where: { url: { in: candidateUrls } },
                  orderBy: { createdAt: 'desc' },
                  take: 400,
                  select: {
                      id: true,
                      url: true,
                      ip: true,
                      location: true,
                      device: true,
                      timeSpent: true,
                      userId: true,
                      createdAt: true,
                  },
              })
            : Promise.resolve([]),
    ])

    // Resolve visitor user profiles & privacy flags in batch (excluding self)
    const externalPageViews = pageViewsRows.filter(pv => pv.userId !== userId)
    const visitorUserIds = Array.from(
        new Set(
            externalPageViews
                .map(pv => pv.userId)
                .filter((uid): uid is string => Boolean(uid && uid !== userId))
        )
    )

    const [visitorUsers, visitorPrivacyRows, totalMyFavoritesCount] = await Promise.all([
        visitorUserIds.length > 0
            ? prisma.user.findMany({
                  where: { id: { in: visitorUserIds } },
                  select: {
                      id: true,
                      name: true,
                      username: true,
                      companyName: true,
                      businessRole: true,
                      businessType: true,
                      gstin: true,
                      gstVerified: true,
                  },
              })
            : Promise.resolve([]),
        visitorUserIds.length > 0
            ? prisma.systemSetting.findMany({
                  where: { key: { in: visitorUserIds.map(id => `user_privacy_${id}`) } },
              })
            : Promise.resolve([]),
        prisma.favorite.count({ where: { userId } }),
    ])

    const visitorUserMap = new Map(visitorUsers.map(u => [u.id, u]))
    const visitorPrivacyMap = new Map<string, UserPrivacySettings>()
    for (const row of visitorPrivacyRows) {
        const uid = row.key.replace(/^user_privacy_/, '')
        try {
            const parsed = JSON.parse(row.value) as Partial<UserPrivacySettings>
            visitorPrivacyMap.set(uid, {
                ...DEFAULT_USER_PRIVACY,
                ...parsed,
            })
        } catch {
            // ignore malformed JSON
        }
    }

    // Per-Ad favorite counts & conversation counts
    const favCountByAdId = new Map<string, number>()
    for (const g of favGroupByAd) {
        favCountByAdId.set(g.adId, g._count._all)
    }

    const convoCountByAdId = new Map<string, number>()
    for (const c of conversationsRows) {
        if (c.adId) {
            convoCountByAdId.set(c.adId, (convoCountByAdId.get(c.adId) || 0) + 1)
        }
    }

    // Lowest bid per Buyer RFQ & lookup by (adId + sellerId)
    const lowestBidByRfqId = new Map<string, number>()
    const bidByRfqAndSeller = new Map<string, { unitPrice: number; currencyCode: string }>()
    for (const b of incomingBidsRows) {
        if (b.status !== 'REJECTED') {
            const cur = lowestBidByRfqId.get(b.adId)
            if (cur === undefined || b.unitPrice < cur) {
                lowestBidByRfqId.set(b.adId, b.unitPrice)
            }
        }
        bidByRfqAndSeller.set(`${b.adId}:${b.sellerId}`, {
            unitPrice: b.unitPrice,
            currencyCode: b.currencyCode || 'INR',
        })
    }

    // Split PageViews into Seller PageViews vs Buyer RFQ PageViews
    const now = new Date()
    const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000
    const buckets7d = buildLast7DayBuckets(now)

    const sellerPageViews: typeof externalPageViews = []
    const buyerPageViews: typeof externalPageViews = []

    for (const pv of externalPageViews) {
        const norm = normalizePath(pv.url).toLowerCase()
        if (sellerUrlTargets.has(norm)) {
            sellerPageViews.push(pv)
        } else if (buyerUrlTargets.has(norm)) {
            buyerPageViews.push(pv)
        }
    }

    function aggregateTraffic(
        pvs: typeof externalPageViews,
        mode: 'seller' | 'buyer'
    ): {
        viewsLast7Days: number
        uniqueVisitors: number
        registeredVisitors: number
        avgDwellSeconds: number
        dailyTrend7d: DailyViewPoint[]
        topLocations: LocationTrafficItem[]
        deviceBreakdown: { desktop: number; mobile: number; tablet: number }
        recentVisitors: VisitorActivityItem[]
    } {
        const uniqueSet = new Set<string>()
        const regSet = new Set<string>()
        const dayCounts = new Map<string, number>(buckets7d.map(b => [b.key, 0]))
        const locCounts = new Map<string, number>()
        let desktop = 0
        let mobile = 0
        let tablet = 0
        let dwellSum = 0
        let dwellCnt = 0
        let views7d = 0

        for (const pv of pvs) {
            const visitorKey = pv.userId ? `u:${pv.userId}` : pv.ip ? `ip:${pv.ip}` : `pv:${pv.id}`
            uniqueSet.add(visitorKey)
            if (pv.userId) regSet.add(pv.userId)

            const ts = pv.createdAt.getTime()
            if (ts >= sevenDaysAgoMs) {
                views7d += 1
                const dayKey = pv.createdAt.toISOString().slice(0, 10)
                if (dayCounts.has(dayKey)) {
                    dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1)
                }
            }

            const loc = (pv.location || '').trim()
            if (loc && loc !== 'Localhost') {
                locCounts.set(loc, (locCounts.get(loc) || 0) + 1)
            }

            const dev = (pv.device || 'Desktop').toLowerCase()
            if (dev.includes('mobile')) mobile += 1
            else if (dev.includes('tablet')) tablet += 1
            else desktop += 1

            if (pv.timeSpent && pv.timeSpent > 0) {
                dwellSum += Math.min(pv.timeSpent, 900)
                dwellCnt += 1
            }
        }

        // Group consecutive visits by (visitorKey + normalizedUrl) so repeat views collapse cleanly
        const groupedVisitorsMap = new Map<string, VisitorActivityItem>()
        for (const pv of pvs) {
            const norm = normalizePath(pv.url).toLowerCase()
            const target =
                mode === 'seller' ? sellerUrlTargets.get(norm) : buyerUrlTargets.get(norm)
            if (!target) continue

            const visitorKey = pv.userId ? `u:${pv.userId}` : pv.ip ? `ip:${pv.ip}` : `pv:${pv.id}`
            const groupKey = `${visitorKey}::${target.href}`
            const existing = groupedVisitorsMap.get(groupKey)
            if (existing) {
                existing.visitCount += 1
                existing.timeSpentSeconds += Math.min(pv.timeSpent || 0, 900)
                continue
            }

            if (groupedVisitorsMap.size >= 12) continue

            let visitorName = 'Guest B2B Visitor'
            let contactPerson: string | null = null
            let roleLabel = mode === 'seller' ? 'Prospective Buyer' : 'Supplier Visitor'
            let gstVerified = false
            let isRegistered = false
            let isPrivate = false
            let profileHref: string | null = null
            let chatHref: string | null = null

            if (pv.userId) {
                isRegistered = true
                const vu = visitorUserMap.get(pv.userId)
                const priv = visitorPrivacyMap.get(pv.userId)
                if (vu) {
                    const hideIdentity = Boolean(priv?.hideNamePublicly || priv?.hideSellerProfile)
                    if (hideIdentity) {
                        isPrivate = true
                        visitorName = priv?.publicAlias || 'Private Verified Member'
                        roleLabel = 'Verified Member'
                        gstVerified = Boolean(vu.gstVerified || vu.gstin)
                    } else {
                        visitorName =
                            vu.companyName || vu.name || vu.username || 'Verified Member'
                        contactPerson =
                            vu.companyName && vu.name && vu.name !== vu.companyName ? vu.name : null
                        roleLabel = vu.businessType
                            ? getBusinessTypeLabel(vu.businessType)
                            : vu.businessRole === 'BUYER'
                              ? 'Verified Buyer'
                              : 'Business Member'
                        gstVerified = Boolean(vu.gstVerified || vu.gstin)
                        profileHref = `/seller/${getCanonicalSellerHandle(vu)}`
                        chatHref = `/dashboard/messages?create=${vu.id}`
                    }
                }
            }

            const matchedBid =
                mode === 'buyer' && pv.userId && target.adId
                    ? bidByRfqAndSeller.get(`${target.adId}:${pv.userId}`)
                    : undefined

            groupedVisitorsMap.set(groupKey, {
                id: pv.id,
                visitorUserId: pv.userId,
                visitorName,
                contactPerson,
                roleLabel,
                gstVerified,
                isRegistered,
                isPrivate,
                profileHref,
                chatHref,
                targetKind: target.kind,
                targetAdId: target.adId,
                targetLabel: target.label,
                targetHref: target.href,
                location:
                    pv.location && pv.location !== 'Localhost' ? pv.location : 'India',
                device: pv.device || 'Desktop',
                timeSpentSeconds: Math.min(pv.timeSpent || 0, 900),
                visitCount: 1,
                visitedAt: pv.createdAt.toISOString(),
                hasPlacedBid: Boolean(matchedBid),
                bidUnitPrice: matchedBid?.unitPrice ?? null,
                bidCurrency: matchedBid?.currencyCode ?? null,
            })
        }

        const topLocations = Array.from(locCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([location, count]) => ({ location, count }))

        const dailyTrend7d: DailyViewPoint[] = buckets7d.map(b => ({
            dateKey: b.key,
            label: b.label,
            views: dayCounts.get(b.key) || 0,
        }))

        return {
            viewsLast7Days: views7d,
            uniqueVisitors: uniqueSet.size,
            registeredVisitors: regSet.size,
            avgDwellSeconds: dwellCnt > 0 ? Math.round(dwellSum / dwellCnt) : 0,
            dailyTrend7d,
            topLocations,
            deviceBreakdown: { desktop, mobile, tablet },
            recentVisitors: Array.from(groupedVisitorsMap.values()),
        }
    }

    const sellerTraffic = aggregateTraffic(sellerPageViews, 'seller')
    const buyerTraffic = aggregateTraffic(buyerPageViews, 'buyer')

    // Map Listings into clean DashboardListingItem objects
    const mapListingItem = (ad: (typeof allAds)[number]): DashboardListingItem => {
        const expired = isAdExpired(ad)
        const daysLeft = getDaysUntilExpiry(ad)
        const displayStatus = expired && ad.status === 'ACTIVE' ? 'EXPIRED' : ad.status
        return {
            id: ad.id,
            listingType: ad.listingType,
            title: ad.title,
            slug: ad.slug,
            category: ad.category,
            price: ad.price,
            currencyCode: ad.currencyCode || 'INR',
            budgetMin: ad.budgetMin,
            budgetMax: ad.budgetMax,
            quantity: ad.quantity,
            unit: ad.unit,
            moq: ad.moq,
            moqUnit: ad.moqUnit,
            city: ad.city,
            state: ad.state,
            location: ad.location,
            status: ad.status,
            displayStatus,
            isFeatured: ad.isFeatured,
            views: ad.views || 0,
            savesCount: favCountByAdId.get(ad.id) || 0,
            inquiriesCount: convoCountByAdId.get(ad.id) || 0,
            bidCount: ad.bidCount || 0,
            lowestBidUnitPrice: lowestBidByRfqId.get(ad.id) ?? null,
            awardedBidId: ad.awardedBidId,
            rfqPrivacyMode: ad.rfqPrivacyMode || 'MASKED',
            images: ad.images,
            daysLeft,
            expired,
            rejectionLabel:
                ad.status === 'REJECTED'
                    ? rejectionMap.get(ad.id)?.label || 'Edit & Repost Needed'
                    : null,
            createdAt: ad.createdAt.toISOString(),
        }
    }

    const sellerProducts = sellerAdsRaw.map(mapListingItem)
    const buyerRfqs = buyerRfqsRaw.map(mapListingItem)

    // Split Conversations & Count Counter-Offers / Sample Requests
    const mySubmittedBidIds = new Set(mySubmittedBidsRows.map(b => b.id))
    const sellerThreads: NegotiationThreadSummary[] = []
    const buyerThreads: NegotiationThreadSummary[] = []
    let counterOffersReceivedCount = 0
    let sampleRequestsReceivedCount = 0
    let counterOffersSentCount = 0
    let sampleRequestsSentCount = 0

    for (const c of conversationsRows) {
        const partner = c.participants.find(p => p.id !== userId) || null
        const lastMsg = c.messages[0]
        const isMySellerProductConvo =
            Boolean(c.ad && c.ad.userId === userId && c.ad.listingType !== 'BUYER_REQUIREMENT')
        const isMySellerBidConvo = Boolean(c.bidId && mySubmittedBidIds.has(c.bidId))
        const isSellerSide = isMySellerProductConvo || isMySellerBidConvo

        for (const m of c.messages) {
            if (isSellerSide && m.senderId !== userId) {
                if (m.inquiryType === 'COUNTER_OFFER') counterOffersReceivedCount += 1
                if (m.inquiryType === 'SAMPLE_REQUEST') sampleRequestsReceivedCount += 1
            } else if (!isSellerSide && m.senderId === userId) {
                if (m.inquiryType === 'COUNTER_OFFER') counterOffersSentCount += 1
                if (m.inquiryType === 'SAMPLE_REQUEST') sampleRequestsSentCount += 1
            }
        }

        const summary: NegotiationThreadSummary = {
            id: c.id,
            contextType: c.contextType || 'BUSINESS_INQUIRY',
            dealStatus: c.dealStatus || 'NEGOTIATING',
            partnerId: partner?.id || null,
            partnerName: partner?.companyName || partner?.name || 'Business Partner',
            partnerCompany: partner?.companyName || null,
            adTitle: c.ad?.title || null,
            adHref: c.ad ? `/ads/${c.ad.slug || c.ad.id}` : null,
            lastMessagePreview: lastMsg?.content
                ? lastMsg.content.slice(0, 110)
                : 'Deal conversation opened',
            lastInquiryType: lastMsg?.inquiryType || null,
            lastOfferPrice: lastMsg?.offerPrice ?? null,
            updatedAt: c.updatedAt.toISOString(),
        }

        if (isSellerSide) {
            if (sellerThreads.length < 8) sellerThreads.push(summary)
        } else {
            if (buyerThreads.length < 8) buyerThreads.push(summary)
        }
    }

    // Seller Bid Funnel & Pipeline Revenue
    const bidsSubmittedCount = mySubmittedBidsRows.length
    const bidsShortlistedCount = mySubmittedBidsRows.filter(
        b => b.status === 'SHORTLISTED' || b.status === 'ACCEPTED' || b.contactUnlocked
    ).length
    const bidsWonCount = mySubmittedBidsRows.filter(b => b.status === 'ACCEPTED').length
    const winRatePercent =
        bidsSubmittedCount > 0 ? Math.round((bidsWonCount / bidsSubmittedCount) * 100) : 0

    let pipelineValueInr = 0
    let wonRevenueValueInr = 0
    for (const b of mySubmittedBidsRows) {
        const estVal =
            b.totalPrice && b.totalPrice > 0
                ? b.totalPrice
                : b.unitPrice * Math.max(b.ad?.quantity || 1, 1)
        if (b.status === 'ACCEPTED') {
            wonRevenueValueInr += estVal
        } else if (b.status === 'SUBMITTED' || b.status === 'SHORTLISTED') {
            pipelineValueInr += estVal
        }
    }

    const submittedBids: SellerSubmittedBidItem[] = mySubmittedBidsRows.slice(0, 10).map(b => ({
        id: b.id,
        adId: b.adId,
        adTitle: b.ad.title,
        adSlug: b.ad.slug,
        adCategory: b.ad.category,
        adCityState: [b.ad.city, b.ad.state].filter(Boolean).join(', ') || 'India',
        adQuantity: b.ad.quantity,
        adUnit: b.ad.unit,
        unitPrice: b.unitPrice,
        totalPrice: b.totalPrice,
        currencyCode: b.currencyCode || 'INR',
        deliveryDays: b.deliveryDays,
        status: b.status,
        contactUnlocked: b.contactUnlocked,
        conversationId: b.conversationId,
        updatedAt: b.updatedAt.toISOString(),
    }))

    // Buyer Procurement Savings & Awarded Spend
    let estimatedSavingsInr = 0
    let awardedSpendInr = 0
    const bidByIdMap = new Map(incomingBidsRows.map(b => [b.id, b]))

    for (const rfq of buyerRfqsRaw) {
        const qty = Math.max(rfq.quantity || 1, 1)
        const targetCeilingUnit = rfq.budgetMax || rfq.price || 0
        const lowestUnit = lowestBidByRfqId.get(rfq.id)
        if (targetCeilingUnit > 0 && lowestUnit !== undefined && lowestUnit < targetCeilingUnit) {
            estimatedSavingsInr += (targetCeilingUnit - lowestUnit) * qty
        }
        if (rfq.awardedBidId) {
            const awardedBid = bidByIdMap.get(rfq.awardedBidId)
            if (awardedBid) {
                awardedSpendInr +=
                    awardedBid.totalPrice && awardedBid.totalPrice > 0
                        ? awardedBid.totalPrice
                        : awardedBid.unitPrice * qty
            }
        }
    }

    const incomingBids: IncomingRfqBidSummary[] = incomingBidsRows.slice(0, 12).map(b => ({
        id: b.id,
        adId: b.adId,
        rfqTitle: b.ad.title,
        rfqSlug: b.ad.slug,
        sellerId: b.sellerId,
        sellerName: b.seller.companyName || b.seller.name || 'Verified Supplier',
        sellerHandle: getCanonicalSellerHandle(b.seller),
        sellerRoleLabel: getBusinessTypeLabel(b.seller.businessType),
        sellerGstVerified: Boolean(b.seller.gstVerified || b.seller.gstin),
        unitPrice: b.unitPrice,
        totalPrice: b.totalPrice,
        currencyCode: b.currencyCode || 'INR',
        deliveryDays: b.deliveryDays,
        sampleAvailable: b.sampleAvailable,
        status: b.status,
        conversationId: b.conversationId,
        createdAt: b.createdAt.toISOString(),
    }))

    const savedItems: SavedProductSummary[] = mySavedRows
        .filter(f => f.ad && !f.ad.deletedAt && f.ad.status !== 'TRASHED')
        .map(f => ({
            id: f.id,
            adId: f.ad.id,
            title: f.ad.title,
            slug: f.ad.slug,
            listingType: f.ad.listingType,
            price: f.ad.price,
            currencyCode: f.ad.currencyCode || 'INR',
            category: f.ad.category,
            companyName: f.ad.companyName,
            cityState: [f.ad.city, f.ad.state].filter(Boolean).join(', ') || 'India',
            images: f.ad.images,
        }))

    // Account Tier & Quota
    let savedPlanKey: string | null = null
    if (planRow?.value) {
        try {
            savedPlanKey = JSON.parse(planRow.value)?.planType || null
        } catch {
            savedPlanKey = null
        }
    }
    const myTier = resolveSellerIdentityTier(user.role, savedPlanKey)
    const badgeMeta = myTier !== 'FREE' ? SELLER_BADGE_MAP[myTier] : null
    const isFreeUser = (!user.role || user.role === 'USER') && myTier === 'FREE'
    const activeAllCount = allAds.filter(a => a.status === 'ACTIVE' && !isAdExpired(a)).length
    const pendingAllCount = allAds.filter(a => a.status === 'PENDING').length
    const currentLiveFreeSlots = activeAllCount + pendingAllCount
    const usedFreeSlots = allAds.filter(
        a => a.status !== 'DRAFT' && a.status !== 'REJECTED' && isAdPostedThisMonth(a.createdAt)
    ).length
    const isFreeLimitReached =
        isFreeUser &&
        (currentLiveFreeSlots >= MAX_ACTIVE_FREE_ADS || usedFreeSlots >= MAX_FREE_ADS_PER_USER)

    const hasVerifiedEmail = Boolean(user.emailVerified || user.role === 'ADMIN')
    const hasPhone = Boolean(user.phone && user.phone.trim().length >= 8)
    const hasUsername = Boolean(user.username && user.username.trim().length >= 3)
    const hasCompany = Boolean(user.companyName && user.companyName.trim().length >= 2)
    const hasGstin = Boolean(user.gstin && user.gstin.trim().length >= 15)
    const completenessScore = Math.min(
        100,
        20 +
            (hasVerifiedEmail ? 25 : 0) +
            (hasPhone ? 15 : 0) +
            (hasUsername ? 10 : 0) +
            (hasCompany ? 15 : 0) +
            (hasGstin ? 15 : 0)
    )

    const storefrontViewsCount = sellerPageViews.filter(pv => {
        const norm = normalizePath(pv.url).toLowerCase()
        return sellerUrlTargets.get(norm)?.kind === 'STOREFRONT'
    }).length
    const productViewsTotal = sellerProducts.reduce((sum, p) => sum + p.views, 0)
    const productSavesReceived = sellerProducts.reduce((sum, p) => sum + p.savesCount, 0)
    const rfqViewsTotal = buyerRfqs.reduce((sum, r) => sum + r.views, 0)
    const rfqBookmarksBySellers = buyerRfqs.reduce((sum, r) => sum + r.savesCount, 0)

    // Smart Default Mode resolution
    let defaultMode: 'seller' | 'buyer' = 'seller'
    if (requestedMode === 'buyer') {
        defaultMode = 'buyer'
    } else if (requestedMode === 'seller') {
        defaultMode = 'seller'
    } else if (
        user.businessRole === 'BUYER' ||
        (buyerRfqs.length > 0 && sellerProducts.length === 0 && bidsSubmittedCount === 0)
    ) {
        defaultMode = 'buyer'
    }

    return {
        defaultMode,
        account: {
            id: user.id,
            name: user.name || 'Business Partner',
            companyName: user.companyName,
            username: user.username,
            canonicalHandle,
            email: user.email,
            phone: user.phone,
            emailVerified: hasVerifiedEmail,
            role: user.role,
            businessRole: user.businessRole || 'BOTH',
            businessType: user.businessType,
            businessTypeLabel: getBusinessTypeLabel(user.businessType),
            maskedGstin: maskGstinForPublic(user.gstin),
            gstVerified: Boolean(user.gstVerified || user.gstin),
            bidCredits: user.bidCredits ?? 25,
            tier: myTier,
            badgeMeta: badgeMeta
                ? {
                      icon: badgeMeta.icon,
                      fullLabel: badgeMeta.fullLabel,
                      pillBg: badgeMeta.pillBg,
                      pillBorder: badgeMeta.pillBorder,
                      pillColor: badgeMeta.pillColor,
                  }
                : null,
            completenessScore,
            isFreeUser,
            isFreeLimitReached,
            currentLiveFreeSlots,
            usedFreeSlots,
            maxActiveFreeAds: MAX_ACTIVE_FREE_ADS,
            maxMonthlyFreeAds: MAX_FREE_ADS_PER_USER,
        },
        seller: {
            activeProductsCount: sellerProducts.filter(p => p.displayStatus === 'ACTIVE').length,
            totalProductsCount: sellerProducts.length,
            pendingOrPausedProductsCount: sellerProducts.filter(
                p => p.displayStatus === 'PENDING' || p.displayStatus === 'UNPUBLISHED'
            ).length,
            productViewsTotal,
            storefrontViewsCount,
            totalSellerViews: productViewsTotal + storefrontViewsCount,
            viewsLast7Days: sellerTraffic.viewsLast7Days,
            uniqueVisitorsCount: sellerTraffic.uniqueVisitors,
            registeredVisitorsCount: sellerTraffic.registeredVisitors,
            avgDwellSeconds: sellerTraffic.avgDwellSeconds,
            productSavesReceived,
            inquiriesThreadsCount: sellerThreads.length,
            counterOffersReceivedCount,
            sampleRequestsReceivedCount,
            bidsSubmittedCount,
            bidsShortlistedCount,
            bidsWonCount,
            winRatePercent,
            pipelineValueInr: Math.round(pipelineValueInr),
            wonRevenueValueInr: Math.round(wonRevenueValueInr),
            dailyTrend7d: sellerTraffic.dailyTrend7d,
            topVisitorLocations: sellerTraffic.topLocations,
            deviceBreakdown: sellerTraffic.deviceBreakdown,
            recentVisitors: sellerTraffic.recentVisitors,
            products: sellerProducts,
            submittedBids,
            dealThreads: sellerThreads,
        },
        buyer: {
            activeRfqsCount: buyerRfqs.filter(
                r => r.displayStatus === 'ACTIVE' && !r.awardedBidId
            ).length,
            totalRfqsCount: buyerRfqs.length,
            awardedRfqsCount: buyerRfqs.filter(r => Boolean(r.awardedBidId)).length,
            rfqViewsTotal,
            viewsLast7Days: buyerTraffic.viewsLast7Days,
            uniqueSellersVisitedCount: buyerTraffic.uniqueVisitors,
            registeredSellersVisitedCount: buyerTraffic.registeredVisitors,
            avgDwellSeconds: buyerTraffic.avgDwellSeconds,
            rfqBookmarksBySellers,
            incomingBidsCount: incomingBidsRows.length,
            shortlistedBidsCount: incomingBidsRows.filter(
                b => b.status === 'SHORTLISTED' || b.status === 'ACCEPTED' || b.contactUnlocked
            ).length,
            estimatedSavingsInr: Math.round(estimatedSavingsInr),
            awardedSpendInr: Math.round(awardedSpendInr),
            activeSupplierChatsCount: buyerThreads.length,
            counterOffersSentCount,
            sampleRequestsSentCount,
            savedItemsCount: totalMyFavoritesCount,
            dailyTrend7d: buyerTraffic.dailyTrend7d,
            topSupplierLocations: buyerTraffic.topLocations,
            deviceBreakdown: buyerTraffic.deviceBreakdown,
            recentVisitingSellers: buyerTraffic.recentVisitors,
            rfqs: buyerRfqs,
            incomingBids,
            supplierThreads: buyerThreads,
            savedItems,
        },
    }
}
