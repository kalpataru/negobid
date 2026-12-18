import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import Link from 'next/link'
import {
    deleteAd,
    markAsSold,
    toggleAdFeature,
    renewAd,
    toggleUserAdPublishStatus,
} from '@/app/actions/ad'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import RazorpayCheckoutButton from '@/components/razorpay-checkout-button'
import PendingAiAutoRefresher from '@/components/pending-ai-auto-refresher'
import MyAdsAlertBridge from '@/components/my-ads-alert-bridge'
import {
    getAdExpiryDate,
    getDaysUntilExpiry,
    isAdExpired,
    isAdPostedThisMonth,
    MAX_FREE_ADS_PER_USER,
    MAX_ACTIVE_FREE_ADS,
    MAX_FREE_PHOTOS_PER_AD,
} from '@/lib/ad-quality'
import { SELLER_BADGE_MAP, resolveSellerIdentityTier } from '@/lib/seller-badge-meta'
import { getAdRejectionReasonsMap } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export default async function MyAdsPage({
    searchParams,
}: {
    searchParams: Promise<{
        error?: string
        success?: string
        status?: string
        type?: string
        popup?: string
        adTitle?: string
    }>
}) {
    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }
    if (!session) return <div>Unauthorized</div>

    const resolvedParams = await searchParams
    const errorMsg = resolvedParams?.error
    const successMsg = resolvedParams?.success
    const popupKind = resolvedParams?.popup
    const popupAdTitle = resolvedParams?.adTitle
    const statusFilter = (resolvedParams?.status || 'ALL').toUpperCase()
    const typeFilter = (resolvedParams?.type || 'ALL').toUpperCase()

    let ads: any[] = []
    let effectiveRole = session.role || 'USER'
    let isPremiumMember = effectiveRole === 'PREMIUM' || effectiveRole === 'ADMIN' || effectiveRole === 'MODERATOR'
    let userEmail = ''
    let isUserEmailVerified = true
    const canSeeViews = true
    let savedPlanKey: string | null = null
    try {
        const [adsData, userData, planRow] = await Promise.all([
            prisma.ad.findMany({
                where: {
                    userId: session.userId,
                    status: { not: 'TRASHED' },
                },
                orderBy: { createdAt: 'desc' },
                take: 300,
                select: {
                    id: true,
                    listingType: true,
                    title: true,
                    price: true,
                    budgetMin: true,
                    budgetMax: true,
                    currencyCode: true,
                    bidCount: true,
                    awardedBidId: true,
                    category: true,
                    status: true,
                    isFeatured: true,
                    views: true,
                    city: true,
                    location: true,
                    images: true,
                    slug: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            prisma.user.findUnique({
                where: { id: session.userId },
                select: { role: true, email: true, emailVerified: true },
            }),
            prisma.systemSetting
                .findUnique({ where: { key: `user_plan_${session.userId}` } })
                .catch(() => null),
        ])
        ads = adsData || []
        effectiveRole = userData?.role || session.role || 'USER'
        userEmail = userData?.email || ''
        isUserEmailVerified =
            effectiveRole === 'ADMIN' || effectiveRole === 'MODERATOR' || Boolean(userData?.emailVerified)
        isPremiumMember = effectiveRole === 'PREMIUM' || effectiveRole === 'ADMIN' || effectiveRole === 'MODERATOR'
        if (planRow?.value) {
            try {
                savedPlanKey = JSON.parse(planRow.value)?.planType || null
            } catch {
                savedPlanKey = null
            }
        }
    } catch (err) {
        console.error('Error fetching my ads in MyAdsPage:', err)
    }

    const myTier = resolveSellerIdentityTier(effectiveRole, savedPlanKey)
    const myBadgeMeta = myTier !== 'FREE' ? SELLER_BADGE_MAP[myTier] : null

    const postedIn30DaysCount = ads.filter(
        a => a.status !== 'DRAFT' && a.status !== 'REJECTED' && isAdPostedThisMonth(a.createdAt)
    ).length
    const activeCount = ads.filter(a => a.status === 'ACTIVE' && !isAdExpired(a)).length
    const pendingCount = ads.filter(a => a.status === 'PENDING').length
    const liveSlotUsedCount = activeCount + pendingCount
    const draftCount = ads.filter(a => a.status === 'DRAFT').length
    const unpublishedCount = ads.filter(a => a.status === 'UNPUBLISHED').length
    const rejectedCount = ads.filter(a => a.status === 'REJECTED').length
    const soldOrExpiredCount = ads.filter(
        a => a.status === 'SOLD' || a.status === 'EXPIRED' || a.status === 'REJECTED' || (a.status === 'ACTIVE' && isAdExpired(a))
    ).length
    const isFreeUser = effectiveRole === 'USER' && myTier === 'FREE'
    const isLimitReached =
        isFreeUser &&
        (liveSlotUsedCount >= MAX_ACTIVE_FREE_ADS || postedIn30DaysCount >= MAX_FREE_ADS_PER_USER)

    const rejectedIds = ads.filter(a => a.status === 'REJECTED').map(a => a.id)
    const rejectionReasonsMap =
        rejectedIds.length > 0 ? await getAdRejectionReasonsMap(rejectedIds) : new Map()

    const sellerProductsTotal = ads.filter(a => a.listingType !== 'BUYER_REQUIREMENT').length
    const buyerRfqsTotal = ads.filter(a => a.listingType === 'BUYER_REQUIREMENT').length
    const typeScopedAds = ads.filter(a => {
        if (typeFilter === 'SELLER_BUSINESS') return a.listingType !== 'BUYER_REQUIREMENT'
        if (typeFilter === 'BUYER_REQUIREMENT') return a.listingType === 'BUYER_REQUIREMENT'
        return true
    })

    const filteredAds = typeScopedAds.filter(ad => {
        const expired = isAdExpired(ad)
        if (statusFilter === 'ACTIVE') return ad.status === 'ACTIVE' && !expired
        if (statusFilter === 'PENDING') return ad.status === 'PENDING'
        if (statusFilter === 'DRAFT') return ad.status === 'DRAFT'
        if (statusFilter === 'UNPUBLISHED') return ad.status === 'UNPUBLISHED'
        if (statusFilter === 'REJECTED') return ad.status === 'REJECTED'
        if (statusFilter === 'OTHER') {
            return ad.status === 'SOLD' || ad.status === 'EXPIRED' || ad.status === 'REJECTED' || (a_expired(ad, expired))
        }
        return true
    })

    function a_expired(adItem: any, exp: boolean) {
        return adItem.status === 'ACTIVE' && exp
    }

    const nowMs = Date.now()
    const hasFreshPendingAd = ads.some(
        a =>
            a.status === 'PENDING' &&
            nowMs - new Date(a.updatedAt || a.createdAt).getTime() < 35000
    )

    return (
        <div className="animate-slide-up">
            <PendingAiAutoRefresher active={hasFreshPendingAd} />
            <MyAdsAlertBridge
                popup={popupKind}
                adTitle={popupAdTitle}
                errorMsg={errorMsg}
                successMsg={successMsg}
                userEmail={userEmail}
            />

            {/* Unverified Email Notice when user has saved drafts */}
            {!isUserEmailVerified && (
                <div
                    role="alert"
                    style={{
                        padding: '0.88rem 1.15rem',
                        marginBottom: '1rem',
                        borderRadius: '14px',
                        border: '1.5px solid hsl(38 92% 48% / 0.5)',
                        background: 'linear-gradient(135deg, hsl(38 92% 50% / 0.12) 0%, hsl(var(--bg-card)) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                    }}
                >
                    <div style={{ fontSize: '0.83rem', color: 'hsl(var(--text-primary))', lineHeight: 1.48, flex: '1 1 240px' }}>
                        <strong>✉️ Email Not Verified ({userEmail}):</strong> Please verify your email inbox before publishing any saved draft or unpublished post.
                    </div>
                    <Link
                        href="/auth/verify-email"
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 800, fontSize: '0.77rem', borderRadius: '999px', padding: '0.42rem 0.9rem' }}
                    >
                        Verify Email &rarr;
                    </Link>
                </div>
            )}
            {/* Page Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.7rem', gap: '0.6rem', flexWrap: 'wrap' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                        <h1 style={{ fontSize: 'clamp(1.35rem, 3.5vw, 1.75rem)', margin: 0, fontWeight: 850 }}>
                            My Products, Businesses &amp; RFQs
                        </h1>
                        {myBadgeMeta && (
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.28rem',
                                    padding: '0.18rem 0.65rem',
                                    borderRadius: '9999px',
                                    fontSize: '0.72rem',
                                    fontWeight: 850,
                                    background: myBadgeMeta.pillBg,
                                    border: `1px solid ${myBadgeMeta.pillBorder}`,
                                    color: myBadgeMeta.pillColor,
                                }}
                            >
                                <span>{myBadgeMeta.icon}</span>
                                <span>{myBadgeMeta.fullLabel}</span>
                            </span>
                        )}
                    </div>
                    <p style={{ color: 'var(--muted)', fontSize: '0.86rem', margin: 0 }}>
                        Manage, edit, boost, unpublish, renew, or close your Seller Product Listings and Buyer Requirements (RFQs).
                    </p>
                </div>
                <Link
                    href="/dashboard/user/post"
                    className="btn btn-primary btn-sm"
                    style={{ padding: '0.58rem 1.2rem', borderRadius: 'var(--radius-full)', fontWeight: 800 }}
                >
                    🚀 Post New Ad
                </Link>
            </div>

            {/* Free Ad Quota Banner (Max 5 Free Ads / Month for Free Accounts) */}
            {isFreeUser && (
                <div
                    className="card"
                    style={{
                        padding: '0.82rem 1rem',
                        marginBottom: '0.7rem',
                        borderRadius: '14px',
                        border: isLimitReached
                            ? '1.5px solid hsl(38 92% 48% / 0.5)'
                            : '1.5px solid hsl(var(--primary) / 0.25)',
                        background: isLimitReached
                            ? 'linear-gradient(135deg, hsl(38 92% 50% / 0.1) 0%, hsl(var(--bg-card)) 100%)'
                            : 'linear-gradient(135deg, hsl(var(--primary) / 0.06) 0%, hsl(var(--bg-card)) 100%)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.6rem',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '1.1rem' }}>{isLimitReached ? '🛑' : '📊'}</span>
                            <span style={{ fontWeight: 850, fontSize: '0.9rem', color: 'hsl(var(--text-primary))' }}>
                                Live Posts: {liveSlotUsedCount} / {MAX_ACTIVE_FREE_ADS} • 30-Day Posts: {postedIn30DaysCount} / {MAX_FREE_ADS_PER_USER}
                            </span>
                        </div>
                        <span
                            className="badge"
                            style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.2rem 0.65rem',
                                borderRadius: '999px',
                                background: isLimitReached ? 'hsl(38 92% 50% / 0.2)' : 'hsl(142 70% 45% / 0.15)',
                                color: isLimitReached ? 'hsl(28 90% 34%)' : 'hsl(142 75% 28%)',
                            }}
                        >
                            {liveSlotUsedCount >= MAX_ACTIVE_FREE_ADS
                                ? `Live Limit Reached (${liveSlotUsedCount}/${MAX_ACTIVE_FREE_ADS} Live)`
                                : postedIn30DaysCount >= MAX_FREE_ADS_PER_USER
                                ? `30-Day Limit Reached (${postedIn30DaysCount}/${MAX_FREE_ADS_PER_USER})`
                                : `${MAX_ACTIVE_FREE_ADS - liveSlotUsedCount} Live Slot(s) Available`}
                        </span>
                    </div>

                    {/* Visual Progress Bar */}
                    <div style={{ width: '100%', height: '7px', borderRadius: '999px', background: 'hsl(var(--bg-surface))', overflow: 'hidden', border: '1px solid hsl(var(--border))' }}>
                        <div
                            style={{
                                width: `${Math.min(
                                    100,
                                    Math.max(
                                        (liveSlotUsedCount / MAX_ACTIVE_FREE_ADS) * 100,
                                        (postedIn30DaysCount / MAX_FREE_ADS_PER_USER) * 100
                                    )
                                )}%`,
                                height: '100%',
                                borderRadius: '999px',
                                background: isLimitReached
                                    ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                                    : 'linear-gradient(90deg, hsl(var(--primary)), #10b981)',
                                transition: 'width 0.3s ease',
                            }}
                        />
                    </div>

                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                        {isLimitReached
                            ? `You have reached the Starter Free limit (max ${MAX_ACTIVE_FREE_ADS} live posts at once · max ${MAX_FREE_ADS_PER_USER} posts in 30 days). Upgrade from ₹149/month for up to 25 live ads & AI tools, or click "⏸️ Unpublish" / "🗑️ Delete" below.`
                            : `Starter Free includes up to ${MAX_ACTIVE_FREE_ADS} live posts at once, max ${MAX_FREE_ADS_PER_USER} posts in 30 days, and up to ${MAX_FREE_PHOTOS_PER_AD} photos per post. Upgrade to Smart Seller (₹149/mo) or Pro Seller (₹299/mo) for more live slots, photos & Seller Badges.`}
                    </p>
                </div>
            )}

            {/* Status Feedback Alerts */}
            {errorMsg && (
                <div
                    role="alert"
                    style={{
                        padding: '0.85rem 1.15rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--danger) / 0.1)',
                        color: 'hsl(var(--danger))',
                        border: '1px solid hsl(var(--danger) / 0.28)',
                        marginBottom: '1rem',
                        fontSize: '0.85rem',
                        fontWeight: 750,
                    }}
                >
                    ⚠️ {errorMsg}
                </div>
            )}
            {successMsg && (
                <div
                    role="status"
                    style={{
                        padding: '0.85rem 1.15rem',
                        borderRadius: '12px',
                        background: 'hsl(142 70% 45% / 0.12)',
                        color: 'hsl(142 75% 28%)',
                        border: '1px solid hsl(142 70% 45% / 0.3)',
                        marginBottom: '1rem',
                        fontSize: '0.85rem',
                        fontWeight: 750,
                    }}
                >
                    ✓ {successMsg}
                </div>
            )}

            {ads.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
                    <span style={{ fontSize: '2.6rem' }}>📦</span>
                    <h3 style={{ marginTop: '0.75rem', marginBottom: '0.35rem' }}>No Listings Yet</h3>
                    <p style={{ marginBottom: '1.25rem', color: 'var(--muted)', fontSize: '0.88rem' }}>
                        You haven&apos;t posted any ads on NegoBid. Get started today!
                    </p>
                    <Link href="/dashboard/user/post" className="btn btn-primary btn-sm">
                        Create Your First Ad
                    </Link>
                </div>
            ) : (
                <>
                    {/* Role Type Filter Tabs: All vs Seller Products vs Buyer RFQs */}
                    <div
                        style={{
                            display: 'flex',
                            gap: '0.45rem',
                            flexWrap: 'wrap',
                            marginBottom: '0.65rem',
                        }}
                    >
                        {[
                            { key: 'ALL', label: `All Posts (${ads.length})`, color: 'hsl(var(--text-primary))' },
                            {
                                key: 'SELLER_BUSINESS',
                                label: `🏪 Seller Products & Services (${sellerProductsTotal})`,
                                color: '#c2410c',
                            },
                            {
                                key: 'BUYER_REQUIREMENT',
                                label: `🎯 Buyer Requirements / RFQs (${buyerRfqsTotal})`,
                                color: '#1358eb',
                            },
                        ].map(rt => {
                            const active = typeFilter === rt.key
                            const qp = new URLSearchParams()
                            if (rt.key !== 'ALL') qp.set('type', rt.key)
                            if (statusFilter !== 'ALL') qp.set('status', statusFilter)
                            const href = `/dashboard/user/ads${qp.toString() ? `?${qp.toString()}` : ''}`
                            return (
                                <Link
                                    key={rt.key}
                                    href={href}
                                    style={{
                                        padding: '0.42rem 0.9rem',
                                        borderRadius: '10px',
                                        fontSize: '0.79rem',
                                        fontWeight: 850,
                                        textDecoration: 'none',
                                        background: active ? 'hsl(var(--bg-surface))' : 'hsl(var(--bg-card))',
                                        color: active ? rt.color : 'hsl(var(--text-secondary))',
                                        border: active
                                            ? `1.5px solid ${rt.color}`
                                            : '1px solid hsl(var(--border))',
                                    }}
                                >
                                    {rt.label}
                                </Link>
                            )
                        })}
                    </div>

                    {/* Quick Status Filter Tabs */}
                    <div
                        style={{
                            display: 'flex',
                            gap: '0.4rem',
                            overflowX: 'auto',
                            paddingBottom: '0.2rem',
                            marginBottom: '0.9rem',
                            scrollbarWidth: 'none',
                        }}
                    >
                        {[
                            { key: 'ALL', label: `All Listings (${ads.length})` },
                            { key: 'ACTIVE', label: `🟢 Active (${activeCount})` },
                            { key: 'PENDING', label: `⏳ In Review (${pendingCount})` },
                            ...(draftCount > 0
                                ? [{ key: 'DRAFT', label: `📝 Saved Drafts (${draftCount})` }]
                                : []),
                            { key: 'UNPUBLISHED', label: `⏸️ Unpublished (${unpublishedCount})` },
                            ...(rejectedCount > 0
                                ? [{ key: 'REJECTED', label: `❌ Needs Fix (${rejectedCount})` }]
                                : []),
                            { key: 'OTHER', label: `⏰ Sold / Expired (${soldOrExpiredCount})` },
                        ].map(tab => {
                            const active = statusFilter === tab.key
                            const qp = new URLSearchParams()
                            if (typeFilter !== 'ALL') qp.set('type', typeFilter)
                            if (tab.key !== 'ALL') qp.set('status', tab.key)
                            const tabHref = `/dashboard/user/ads${qp.toString() ? `?${qp.toString()}` : ''}`
                            return (
                                <Link
                                    key={tab.key}
                                    href={tabHref}
                                    style={{
                                        padding: '0.4rem 0.85rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.78rem',
                                        fontWeight: 750,
                                        whiteSpace: 'nowrap',
                                        textDecoration: 'none',
                                        background: active ? 'hsl(var(--primary))' : 'hsl(var(--bg-card))',
                                        color: active ? '#ffffff' : 'hsl(var(--text-secondary))',
                                        border: `1.5px solid ${active ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                                    }}
                                >
                                    {tab.label}
                                </Link>
                            )
                        })}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {filteredAds.map(ad => {
                        const images = parseImages(ad.images)
                        const image = images[0]
                        const expired = isAdExpired(ad)
                        const expiryDate = getAdExpiryDate(ad)
                        const daysLeft = getDaysUntilExpiry(ad)
                        const displayStatus = expired && ad.status === 'ACTIVE' ? 'EXPIRED' : ad.status
                        const canRenew = expired || ad.status === 'EXPIRED' || daysLeft <= 30
                        const rejectionInfo =
                            ad.status === 'REJECTED' ? rejectionReasonsMap.get(ad.id) : null

                        return (
                            <div key={ad.id} className="card glass-hover" style={{ padding: '1rem 1.15rem', position: 'relative', borderRadius: '16px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                    {/* Top: Thumbnail, Status Badges, Title & Price */}
                                    <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start', minWidth: 0 }}>
                                        <div
                                            style={{
                                                width: '68px',
                                                height: '68px',
                                                borderRadius: '12px',
                                                background: 'hsl(var(--bg-surface))',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                overflow: 'hidden',
                                                border: '1px solid var(--border)',
                                                flexShrink: 0,
                                            }}
                                        >
                                            {image ? (
                                                <img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={ad.title} />
                                            ) : (
                                                '📦'
                                            )}
                                        </div>

                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                                                <span
                                                    style={{
                                                        fontSize: '0.63rem',
                                                        fontWeight: 850,
                                                        padding: '0.12rem 0.48rem',
                                                        borderRadius: '999px',
                                                        background:
                                                            ad.listingType === 'BUYER_REQUIREMENT'
                                                                ? 'hsl(220 85% 50% / 0.12)'
                                                                : 'hsl(25 95% 53% / 0.12)',
                                                        color:
                                                            ad.listingType === 'BUYER_REQUIREMENT'
                                                                ? 'hsl(var(--secondary))'
                                                                : '#c2410c',
                                                    }}
                                                >
                                                    {ad.listingType === 'BUYER_REQUIREMENT'
                                                        ? `🎯 Buyer RFQ · ${ad.bidCount || 0} Bids`
                                                        : '🏪 Seller Product'}
                                                </span>
                                                <span className="badge badge-primary" style={{ fontSize: '0.64rem', padding: '0.12rem 0.45rem' }}>
                                                    {ad.category}
                                                </span>
                                                <span
                                                    className={`badge ${
                                                        displayStatus === 'ACTIVE'
                                                            ? 'badge-success'
                                                            : displayStatus === 'PENDING'
                                                            ? 'badge-primary'
                                                            : 'badge-blue'
                                                    }`}
                                                    style={{
                                                        fontSize: '0.64rem',
                                                        padding: '0.12rem 0.45rem',
                                                        ...(displayStatus === 'EXPIRED' || displayStatus === 'REJECTED'
                                                            ? {
                                                                  background: 'hsl(var(--danger) / 0.12)',
                                                                  color: 'hsl(var(--danger))',
                                                                  fontWeight: 800,
                                                              }
                                                            : displayStatus === 'UNPUBLISHED'
                                                            ? {
                                                                  background: 'hsl(38 92% 50% / 0.16)',
                                                                  color: 'hsl(30 90% 34%)',
                                                                  fontWeight: 800,
                                                              }
                                                            : displayStatus === 'DRAFT'
                                                            ? {
                                                                  background: 'rgba(124, 58, 237, 0.12)',
                                                                  color: '#6d28d9',
                                                                  fontWeight: 800,
                                                              }
                                                            : {}),
                                                    }}
                                                >
                                                    {displayStatus === 'ACTIVE'
                                                        ? '🟢 Active'
                                                        : displayStatus === 'PENDING'
                                                        ? '⏳ Pending Review'
                                                        : displayStatus === 'DRAFT'
                                                        ? '📝 Saved Draft'
                                                        : displayStatus === 'UNPUBLISHED'
                                                        ? '⏸️ Unpublished'
                                                        : displayStatus === 'REJECTED'
                                                        ? '❌ Rejected — Needs Update'
                                                        : displayStatus}
                                                </span>
                                                {ad.isFeatured && !expired && (
                                                    <span className="badge badge-featured" style={{ fontSize: '0.64rem', padding: '0.12rem 0.45rem' }}>
                                                        ⭐ Boosted
                                                    </span>
                                                )}
                                            </div>

                                            <h3
                                                style={{
                                                    fontSize: '0.98rem',
                                                    fontWeight: 800,
                                                    marginBottom: '0.25rem',
                                                    lineHeight: 1.35,
                                                    wordBreak: 'break-word',
                                                }}
                                            >
                                                <Link href={`/ads/${ad.slug || ad.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                                                    {ad.title}
                                                </Link>
                                            </h3>

                                            <div style={{ display: 'flex', gap: '0.45rem', fontSize: '0.75rem', color: 'var(--muted)', alignItems: 'center', flexWrap: 'wrap' }}>
                                                <span style={{ fontWeight: 900, fontSize: '0.95rem', color: 'hsl(var(--primary-dark))' }}>
                                                    {formatPrice(ad.price)}
                                                </span>
                                                <span>•</span>
                                                <span>📍 {ad.city || ad.location || 'India'}</span>
                                                <span>•</span>
                                                {canSeeViews ? (
                                                    <span style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                                                        👁️ <strong>{(ad.views || 0).toLocaleString('en-IN')}</strong> views
                                                    </span>
                                                ) : (
                                                    <Link
                                                        href="/pricing#powerups"
                                                        style={{
                                                            color: 'hsl(var(--primary))',
                                                            fontWeight: 750,
                                                            textDecoration: 'none',
                                                            fontSize: '0.72rem',
                                                        }}
                                                    >
                                                        🔒 Pay ₹99 or Upgrade to See Views
                                                    </Link>
                                                )}
                                                <span>•</span>
                                                <span
                                                    style={{
                                                        color: expired
                                                            ? 'hsl(var(--danger))'
                                                            : daysLeft <= 14
                                                            ? 'hsl(38 92% 42%)'
                                                            : 'var(--muted)',
                                                        fontWeight: expired || daysLeft <= 14 ? 700 : 500,
                                                    }}
                                                >
                                                    {expired
                                                        ? `⏰ Expired ${expiryDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                                                        : daysLeft > 0
                                                        ? `⏳ ${daysLeft}d left`
                                                        : '🔄 Ready to Renew'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Rejection Reason & Fix Prompt for Rejected Listings */}
                                    {ad.status === 'REJECTED' && (
                                        <div
                                            style={{
                                                padding: '0.78rem 0.95rem',
                                                borderRadius: '12px',
                                                background: 'hsl(var(--danger) / 0.07)',
                                                border: '1.5px solid hsl(var(--danger) / 0.28)',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '0.75rem',
                                                flexWrap: 'wrap',
                                            }}
                                        >
                                            <div style={{ flex: 1, minWidth: '210px' }}>
                                                <div
                                                    style={{
                                                        fontSize: '0.76rem',
                                                        fontWeight: 850,
                                                        color: 'hsl(var(--danger))',
                                                        marginBottom: '0.18rem',
                                                    }}
                                                >
                                                    ⚠️ Why your ad was not approved:{' '}
                                                    {rejectionInfo?.label || 'Listing Correction Needed'}
                                                </div>
                                                <div
                                                    style={{
                                                        fontSize: '0.79rem',
                                                        color: 'hsl(var(--text-primary))',
                                                        lineHeight: 1.45,
                                                    }}
                                                >
                                                    {rejectionInfo?.message ||
                                                        'Please review your photos, title, and description, then click Edit & Repost to submit again for approval.'}
                                                </div>
                                            </div>
                                            <Link
                                                href={`/dashboard/user/ads/${ad.id}/edit`}
                                                className="btn btn-primary btn-sm"
                                                style={{
                                                    padding: '0.42rem 0.88rem',
                                                    fontSize: '0.78rem',
                                                    fontWeight: 850,
                                                    borderRadius: '10px',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                ✏️ Fix &amp; Repost Ad
                                            </Link>
                                        </div>
                                    )}

                                    {/* Bottom Row: Left-Aligned Responsive Mobile-Friendly Action Bar */}
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'flex-start',
                                            borderTop: '1px solid hsl(var(--border) / 0.65)',
                                            paddingTop: '0.7rem',
                                            flexWrap: 'wrap',
                                            gap: '0.45rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                            {ad.status !== 'DRAFT' && (
                                                <Link
                                                    href={`/ads/${ad.slug || ad.id}`}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ padding: '0.38rem 0.7rem', fontSize: '0.77rem', fontWeight: 700 }}
                                                >
                                                    🔗 View
                                                </Link>
                                            )}

                                            <Link
                                                href={
                                                    ad.status === 'DRAFT'
                                                        ? `/dashboard/user/post?draft=${ad.id}`
                                                        : `/dashboard/user/ads/${ad.id}/edit`
                                                }
                                                className="btn btn-secondary btn-sm"
                                                style={{ padding: '0.38rem 0.7rem', fontSize: '0.77rem', fontWeight: 750 }}
                                            >
                                                {ad.status === 'DRAFT' ? '✏️ Continue & Post' : '✏️ Edit'}
                                            </Link>

                                            {ad.status === 'DRAFT' && (
                                                <form action={toggleUserAdPublishStatus.bind(null, ad.id)}>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-primary btn-sm"
                                                        style={{
                                                            padding: '0.38rem 0.8rem',
                                                            fontSize: '0.77rem',
                                                            fontWeight: 800,
                                                            background: 'hsl(142 70% 36%)',
                                                            border: 'none',
                                                        }}
                                                    >
                                                        🚀 Publish Now
                                                    </button>
                                                </form>
                                            )}

                                            {/* Unpublish / Republish Button */}
                                            {(ad.status === 'ACTIVE' || ad.status === 'PENDING') && (
                                                <form action={toggleUserAdPublishStatus.bind(null, ad.id)}>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-secondary btn-sm"
                                                        style={{
                                                            padding: '0.38rem 0.75rem',
                                                            fontSize: '0.77rem',
                                                            fontWeight: 750,
                                                            color: 'hsl(30 90% 36%)',
                                                            borderColor: 'hsl(38 92% 50% / 0.45)',
                                                            background: 'hsl(38 92% 50% / 0.08)',
                                                        }}
                                                        title="Pause and unpublish this ad to free up a slot for a new ad"
                                                    >
                                                        ⏸️ Unpublish
                                                    </button>
                                                </form>
                                            )}

                                            {ad.status === 'UNPUBLISHED' && (
                                                <form action={toggleUserAdPublishStatus.bind(null, ad.id)}>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-primary btn-sm"
                                                        style={{
                                                            padding: '0.38rem 0.8rem',
                                                            fontSize: '0.77rem',
                                                            fontWeight: 800,
                                                            background: 'hsl(142 70% 36%)',
                                                            border: 'none',
                                                        }}
                                                    >
                                                        ▶️ Republish
                                                    </button>
                                                </form>
                                            )}

                                            {canRenew && ad.status !== 'SOLD' && ad.status !== 'UNPUBLISHED' && ad.status !== 'DRAFT' && (
                                                <form action={renewAd.bind(null, ad.id)}>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-primary btn-sm"
                                                        style={{
                                                            padding: '0.38rem 0.75rem',
                                                            fontSize: '0.77rem',
                                                            fontWeight: 800,
                                                        }}
                                                    >
                                                        🔄 Renew
                                                    </button>
                                                </form>
                                            )}

                                            {ad.status === 'ACTIVE' && !expired && (
                                                <a
                                                    href={`https://negobid.com/ads/${ad.slug || ad.id}` ? `https://wa.me/?text=${encodeURIComponent(`Check out my listing "${ad.title}" (${formatPrice(ad.price)}) on NegoBid: https://negobid.com/ads/${ad.slug || ad.id}`)}` : '#'}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-secondary btn-sm"
                                                    style={{
                                                        padding: '0.38rem 0.7rem',
                                                        fontSize: '0.77rem',
                                                        fontWeight: 750,
                                                        color: '#15803d',
                                                        borderColor: 'rgba(34, 197, 94, 0.35)',
                                                        background: 'rgba(34, 197, 94, 0.08)',
                                                        textDecoration: 'none',
                                                    }}
                                                    title="Share your ad link on WhatsApp to reach more buyers"
                                                >
                                                    📲 Share
                                                </a>
                                            )}

                                            {ad.status === 'ACTIVE' && !expired && (
                                                <form action={markAsSold.bind(null, ad.id)}>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-secondary btn-sm"
                                                        style={{
                                                            padding: '0.38rem 0.7rem',
                                                            fontSize: '0.77rem',
                                                            fontWeight: 700,
                                                        }}
                                                    >
                                                        🤝 Mark Sold
                                                    </button>
                                                </form>
                                            )}

                                            {ad.status === 'ACTIVE' && !expired && (
                                                isPremiumMember || ad.isFeatured ? (
                                                    <form action={toggleAdFeature.bind(null, ad.id)}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-sm btn-primary"
                                                            style={{
                                                                padding: '0.38rem 0.7rem',
                                                                fontSize: '0.77rem',
                                                                background: ad.isFeatured
                                                                    ? 'hsl(var(--success))'
                                                                    : 'linear-gradient(135deg, hsl(var(--warning)), hsl(var(--primary)))',
                                                                border: 'none',
                                                            }}
                                                        >
                                                            {ad.isFeatured ? '⚡ Boosted' : '⭐ Boost'}
                                                        </button>
                                                    </form>
                                                ) : (
                                                    <RazorpayCheckoutButton
                                                        amountInPaise={9900}
                                                        planName={`Featured Spotlight: ${ad.title}`}
                                                        description="7-Day Featured Ad Spotlight on NegoBid"
                                                        planType="FEATURED_BOOST"
                                                        adId={ad.id}
                                                        label="⭐ Boost ₹99"
                                                        className="btn btn-sm btn-primary"
                                                        compactFeedback
                                                        style={{
                                                            padding: '0.38rem 0.7rem',
                                                            fontSize: '0.77rem',
                                                            background: 'linear-gradient(135deg, hsl(var(--warning)), hsl(var(--primary)))',
                                                            border: 'none',
                                                        }}
                                                    />
                                                )
                                            )}

                                            <form action={deleteAd.bind(null, ad.id)}>
                                                <button
                                                    type="submit"
                                                    className="btn btn-sm"
                                                    style={{
                                                        padding: '0.38rem 0.75rem',
                                                        fontSize: '0.77rem',
                                                        fontWeight: 750,
                                                        background: 'hsl(var(--danger) / 0.1)',
                                                        color: 'hsl(var(--danger))',
                                                        border: '1px solid hsl(var(--danger) / 0.25)',
                                                    }}
                                                    title="Move ad to Trash to free up an active ad slot"
                                                >
                                                    🗑️ Delete
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                    </div>
                </>
            )}
        </div>
    )
}
