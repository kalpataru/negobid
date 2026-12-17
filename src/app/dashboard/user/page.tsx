import { getSession } from '@/lib/session'
import prisma from '@/lib/prisma'
import Link from 'next/link'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import {
    MAX_FREE_ADS_PER_USER,
    MAX_ACTIVE_FREE_ADS,
    MAX_FREE_PHOTOS_PER_AD,
    getDaysUntilExpiry,
    isAdExpired,
    isAdPostedThisMonth,
} from '@/lib/ad-quality'
import { toggleUserAdPublishStatus, deleteAd } from '@/app/actions/ad'
import { SELLER_BADGE_MAP, resolveSellerIdentityTier } from '@/lib/seller-badge-meta'
import { getAdRejectionReasonsMap } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export default async function UserDashboard() {
    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }
    if (!session) return <div>Unauthorized</div>

    let user: any = null
    let myFavoritesCount = 0
    let adSavesCount = 0
    let trashedCount = 0
    let savedPlanKey: string | null = null

    try {
        const [userData, myFavs, adSaves, trashCnt, planRow] = await Promise.all([
            prisma.user.findUnique({
                where: { id: session.userId },
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    phone: true,
                    emailVerified: true,
                    role: true,
                    ads: {
                        where: {
                            status: { not: 'TRASHED' },
                        },
                        orderBy: { createdAt: 'desc' },
                        take: 250,
                        select: {
                            id: true,
                            title: true,
                            price: true,
                            category: true,
                            city: true,
                            location: true,
                            status: true,
                            views: true,
                            images: true,
                            slug: true,
                            isFeatured: true,
                            createdAt: true,
                            updatedAt: true,
                        },
                    },
                },
            }),
            prisma.favorite.count({
                where: { userId: session.userId },
            }),
            prisma.favorite.count({
                where: {
                    ad: { userId: session.userId },
                },
            }),
            prisma.ad.count({
                where: {
                    userId: session.userId,
                    status: 'TRASHED',
                },
            }),
            prisma.systemSetting
                .findUnique({ where: { key: `user_plan_${session.userId}` } })
                .catch(() => null),
        ])
        user = userData
        myFavoritesCount = myFavs || 0
        adSavesCount = adSaves || 0
        trashedCount = trashCnt || 0
        if (planRow?.value) {
            try {
                savedPlanKey = JSON.parse(planRow.value)?.planType || null
            } catch {
                savedPlanKey = null
            }
        }
    } catch (err) {
        console.error('Error fetching user dashboard data in UserDashboard:', err)
    }

    const allAds = user?.ads || []
    const activeAds = allAds.filter((a: any) => a.status === 'ACTIVE' && !isAdExpired(a))
    const pendingAds = allAds.filter((a: any) => a.status === 'PENDING')
    const unpublishedAds = allAds.filter((a: any) => a.status === 'UNPUBLISHED')
    const soldAds = allAds.filter((a: any) => a.status === 'SOLD')
    const rejectedAdIds = allAds.filter((a: any) => a.status === 'REJECTED').map((a: any) => a.id)
    const userRejectionMap =
        rejectedAdIds.length > 0 ? await getAdRejectionReasonsMap(rejectedAdIds) : new Map()
    const totalViews = allAds.reduce((acc: number, curr: any) => acc + (curr.views || 0), 0)
    const isPremiumMember = user?.role === 'PREMIUM' || user?.role === 'ADMIN' || user?.role === 'MODERATOR'
    const canSeeViews = true
    const myTier = resolveSellerIdentityTier(user?.role || session.role, savedPlanKey)
    const myBadgeMeta = myTier !== 'FREE' ? SELLER_BADGE_MAP[myTier] : null
    const isFreeUser = (!user?.role || user?.role === 'USER') && myTier === 'FREE'
    const usedFreeSlots = allAds.filter(
        (a: any) => a.status !== 'DRAFT' && a.status !== 'REJECTED' && isAdPostedThisMonth(a.createdAt)
    ).length
    const currentLiveFreeSlots = activeAds.length + pendingAds.length
    const isFreeLimitReached =
        isFreeUser &&
        (currentLiveFreeSlots >= MAX_ACTIVE_FREE_ADS || usedFreeSlots >= MAX_FREE_ADS_PER_USER)

    // Calculate profile completeness
    const hasVerifiedEmail = Boolean(user?.emailVerified || user?.role === 'ADMIN')
    const hasPhone = Boolean(user?.phone && user.phone.trim().length >= 8)
    const hasUsername = Boolean(user?.username && user.username.trim().length >= 3)
    const completenessScore =
        35 + (hasVerifiedEmail ? 30 : 0) + (hasPhone ? 20 : 0) + (hasUsername ? 15 : 0)

    return (
        <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {/* ── 1. Compact Seller Cockpit Hero Banner ── */}
            <div className="dashboard-hero-banner" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.28rem',
                                    padding: '0.18rem 0.6rem',
                                    borderRadius: '9999px',
                                    background: hasVerifiedEmail ? 'hsl(142 70% 45% / 0.14)' : 'hsl(38 92% 50% / 0.16)',
                                    color: hasVerifiedEmail ? 'hsl(142 75% 28%)' : 'hsl(28 90% 35%)',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                }}
                            >
                                {hasVerifiedEmail ? '✅ Verified Account' : '⚠️ Email Unverified'}
                            </span>

                            {myBadgeMeta && (
                                <span
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.28rem',
                                        padding: '0.18rem 0.62rem',
                                        borderRadius: '9999px',
                                        background: myBadgeMeta.pillBg,
                                        border: `1px solid ${myBadgeMeta.pillBorder}`,
                                        color: myBadgeMeta.pillColor,
                                        fontSize: '0.72rem',
                                        fontWeight: 850,
                                    }}
                                >
                                    <span>{myBadgeMeta.icon}</span>
                                    <span>{myBadgeMeta.fullLabel}</span>
                                </span>
                            )}
                        </div>

                        <h1 style={{ fontSize: 'clamp(1.25rem, 2.8vw, 1.6rem)', fontWeight: 900, marginBottom: '0.2rem', letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))' }}>
                            Welcome, {user?.name || 'Business Partner'} 👋
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.83rem', margin: 0 }}>
                            Manage your Seller Product Catalog, Buyer Requirements (RFQs), incoming bids, and live deal negotiations in one workspace.
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <Link
                            href="/dashboard/user/post?type=SELLER_BUSINESS"
                            className="btn btn-primary btn-sm"
                            style={{
                                padding: '0.55rem 1.05rem',
                                borderRadius: 'var(--radius-full)',
                                fontWeight: 800,
                            }}
                        >
                            + List Product / Business
                        </Link>
                        <Link
                            href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                            className="btn btn-secondary btn-sm"
                            style={{
                                padding: '0.55rem 1.05rem',
                                borderRadius: 'var(--radius-full)',
                                fontWeight: 800,
                                borderColor: 'hsl(var(--secondary))',
                                color: 'hsl(var(--secondary))',
                            }}
                        >
                            🎯 Post Buyer RFQ
                        </Link>
                        <Link
                            href="/dashboard/user/bids"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.55rem 0.95rem', borderRadius: 'var(--radius-full)', fontWeight: 750 }}
                        >
                            🔨 Bids &amp; RFQs
                        </Link>
                    </div>
                </div>
            </div>

            {/* Email Verification Alert Banner if Unverified */}
            {user && !user.emailVerified && user.role === 'USER' && (
                <div
                    style={{
                        padding: '0.85rem 1.15rem',
                        borderRadius: '14px',
                        border: '1.5px solid hsl(38 92% 50% / 0.4)',
                        background: 'linear-gradient(135deg, hsl(38 92% 50% / 0.12) 0%, hsl(var(--bg-card)) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.85rem',
                        flexWrap: 'wrap',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: '240px', flex: 1 }}>
                        <span style={{ fontSize: '1.4rem' }}>✉️</span>
                        <div>
                            <h4 style={{ margin: '0 0 0.1rem', fontSize: '0.88rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                                Check your email to verify your account
                            </h4>
                            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)' }}>
                                Open <strong>{user.email}</strong> (check Spam/Promotions if needed) and click the verification link we sent.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/auth/verify-email"
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 800, fontSize: '0.78rem', padding: '0.42rem 0.95rem' }}
                    >
                        Resend Link &rarr;
                    </Link>
                </div>
            )}

            {/* ── 2. Beautified 4-Column KPI Stat Grid ── */}
            <div className="stat-grid" style={{ marginBottom: 0 }}>
                <div className="stat-card stat-card-green">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span className="stat-label">Active Listings</span>
                        <span style={{ fontSize: '1.1rem' }}>🟢</span>
                    </div>
                    <span className="stat-val" style={{ color: 'hsl(var(--success))' }}>{activeAds.length}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                        Live on marketplace • {soldAds.length} sold
                    </span>
                </div>

                <div className="stat-card stat-card-blue">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span className="stat-label">Review &amp; Paused</span>
                        <span style={{ fontSize: '1.1rem' }}>⏳</span>
                    </div>
                    <span className="stat-val" style={{ color: '#3b82f6' }}>
                        {pendingAds.length} <small style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)' }}>/ {unpublishedAds.length} paused</small>
                    </span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                        {pendingAds.length} in review • {unpublishedAds.length} unpublished
                    </span>
                </div>

                <div className="stat-card stat-card-purple">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span className="stat-label">Free Ad Quota</span>
                        <span style={{ fontSize: '1.1rem' }}>{isFreeLimitReached ? '🛑' : '📊'}</span>
                    </div>
                    <span className="stat-val" style={{ color: isFreeLimitReached ? 'hsl(var(--danger))' : '#8b5cf6' }}>
                        {isFreeUser ? `${currentLiveFreeSlots}/${MAX_ACTIVE_FREE_ADS} Live` : 'Unlimited'}
                    </span>
                    {isFreeUser ? (
                        <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                            {usedFreeSlots}/{MAX_FREE_ADS_PER_USER} posted in 30 days
                        </span>
                    ) : (
                        <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Premium / Staff account</span>
                    )}
                </div>

                <div className="stat-card stat-card-accent">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span className="stat-label">Views &amp; Saves</span>
                        <span style={{ fontSize: '1.1rem' }}>❤️</span>
                    </div>
                    {canSeeViews ? (
                        <>
                            <span className="stat-val" style={{ color: 'hsl(var(--primary))' }}>
                                {totalViews.toLocaleString('en-IN')}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                Total ad views • {adSavesCount} buyer saves
                            </span>
                        </>
                    ) : (
                        <>
                            <span className="stat-val" style={{ color: 'hsl(var(--primary))' }}>
                                {adSavesCount} <small style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)' }}>buyer saves</small>
                            </span>
                            <Link href="/pricing#powerups" style={{ color: 'hsl(var(--primary))', fontWeight: 750, fontSize: '0.72rem', textDecoration: 'none' }}>
                                🔒 Pay ₹99 or Upgrade Plan to see views &rarr;
                            </Link>
                        </>
                    )}
                </div>
            </div>

            {/* ── 3. Main Two-Column Seller Workspace ── */}
            <div className="dashboard-grid" style={{ marginTop: 0 }}>
                {/* Left Column: Recent Listings with Instant Controls */}
                <div className="card" style={{ padding: '0.9rem 1rem', borderRadius: '14px', border: '1.5px solid hsl(var(--border))' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <h2 style={{ fontSize: '1.05rem', fontWeight: 850, margin: 0, letterSpacing: '-0.02em' }}>
                                Your Recent Listings
                            </h2>
                            <span className="badge badge-primary" style={{ fontSize: '0.66rem', padding: '0.1rem 0.45rem' }}>
                                {allAds.length} Total
                            </span>
                        </div>
                        <Link
                            href="/dashboard/user/ads"
                            style={{ fontSize: '0.8rem', color: 'hsl(var(--primary))', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                        >
                            <span>View &amp; Manage All</span>
                            <span>&rarr;</span>
                        </Link>
                    </div>

                    {allAds.length === 0 ? (
                        <div style={{ padding: '2.25rem 1rem', textAlign: 'center', color: 'var(--muted)', background: 'hsl(var(--bg-surface) / 0.5)', borderRadius: '12px', border: '1px dashed hsl(var(--border))' }}>
                            <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '0.5rem' }}>📦</span>
                            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'hsl(var(--text-primary))', marginBottom: '0.25rem' }}>
                                No Listings Created Yet
                            </h3>
                            <p style={{ marginBottom: '1rem', fontSize: '0.82rem' }}>
                                Post up to {MAX_FREE_ADS_PER_USER} free product listings or buyer RFQs and reach verified B2B buyers &amp; suppliers.
                            </p>
                            <Link href="/dashboard/user/post" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 1.15rem', borderRadius: 'var(--radius-full)' }}>
                                🚀 Create First Ad
                            </Link>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {allAds.slice(0, 5).map((ad: any) => {
                                const images = parseImages(ad.images)
                                const image = images[0]
                                const expired = isAdExpired(ad)
                                const daysLeft = getDaysUntilExpiry(ad)
                                const displayStatus = expired && ad.status === 'ACTIVE' ? 'EXPIRED' : ad.status

                                return (
                                    <div
                                        key={ad.id}
                                        style={{
                                            display: 'flex',
                                            gap: '0.75rem',
                                            padding: '0.7rem 0.85rem',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            borderRadius: '12px',
                                            background: 'hsl(var(--bg-surface) / 0.55)',
                                            border: '1px solid hsl(var(--border))',
                                            flexWrap: 'wrap',
                                        }}
                                    >
                                        <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center', minWidth: '210px', flex: 1 }}>
                                            <div
                                                style={{
                                                    width: '52px',
                                                    height: '52px',
                                                    borderRadius: '9px',
                                                    background: 'hsl(var(--bg-card))',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    overflow: 'hidden',
                                                    flexShrink: 0,
                                                    border: '1px solid hsl(var(--border))',
                                                }}
                                            >
                                                {image ? (
                                                    <img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={ad.title} />
                                                ) : (
                                                    '📦'
                                                )}
                                            </div>
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.15rem' }}>
                                                    <span
                                                        className="badge"
                                                        style={{
                                                            fontSize: '0.6rem',
                                                            fontWeight: 800,
                                                            padding: '0.08rem 0.42rem',
                                                            background:
                                                                displayStatus === 'ACTIVE'
                                                                    ? 'hsl(140 70% 45% / 0.14)'
                                                                    : displayStatus === 'PENDING'
                                                                    ? 'hsl(35 95% 50% / 0.16)'
                                                                    : displayStatus === 'UNPUBLISHED'
                                                                    ? 'hsl(38 92% 50% / 0.18)'
                                                                    : 'hsl(var(--danger) / 0.12)',
                                                            color:
                                                                displayStatus === 'ACTIVE'
                                                                    ? 'hsl(140 70% 32%)'
                                                                    : displayStatus === 'PENDING'
                                                                    ? 'hsl(35 95% 38%)'
                                                                    : displayStatus === 'UNPUBLISHED'
                                                                    ? 'hsl(30 90% 34%)'
                                                                    : 'hsl(var(--danger))',
                                                            borderRadius: '9999px',
                                                        }}
                                                    >
                                                        {displayStatus === 'ACTIVE'
                                                            ? '● Active'
                                                            : displayStatus === 'PENDING'
                                                            ? '⏳ Pending'
                                                            : displayStatus === 'UNPUBLISHED'
                                                            ? '⏸️ Paused'
                                                            : displayStatus === 'EXPIRED'
                                                            ? '⏰ Expired'
                                                            : displayStatus === 'REJECTED'
                                                            ? '❌ Needs Fix'
                                                            : '🤝 Sold'}
                                                    </span>
                                                    <span style={{ fontSize: '0.68rem', color: 'var(--muted)', fontWeight: 650 }}>
                                                        {ad.category}
                                                    </span>
                                                </div>

                                                <h4
                                                    style={{
                                                        fontSize: '0.88rem',
                                                        fontWeight: 800,
                                                        whiteSpace: 'nowrap',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        margin: '0 0 0.15rem 0',
                                                    }}
                                                >
                                                    <Link href={`/ads/${ad.slug || ad.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                                                        {ad.title}
                                                    </Link>
                                                </h4>

                                                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.73rem', color: 'var(--muted)' }}>
                                                    <span style={{ fontSize: '0.84rem', color: 'hsl(var(--primary))', fontWeight: 850 }}>
                                                        {formatPrice(ad.price)}
                                                    </span>
                                                    <span>•</span>
                                                    <span>📍 {ad.city || ad.location || 'India'}</span>
                                                    <span>•</span>
                                                    <span>
                                                        {ad.status === 'REJECTED'
                                                            ? `⚠️ ${userRejectionMap.get(ad.id)?.label || 'Edit & Repost Needed'}`
                                                            : expired
                                                            ? '⏰ Expired'
                                                            : daysLeft > 0
                                                            ? `⏳ ${daysLeft}d left`
                                                            : '🟢 Live'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
                                            {(ad.status === 'ACTIVE' || ad.status === 'PENDING' || ad.status === 'UNPUBLISHED') && (
                                                <form action={toggleUserAdPublishStatus.bind(null, ad.id)}>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-secondary btn-sm"
                                                        style={{
                                                            padding: '0.3rem 0.6rem',
                                                            fontSize: '0.72rem',
                                                            fontWeight: 750,
                                                            color: ad.status === 'UNPUBLISHED' ? 'hsl(142 75% 28%)' : 'hsl(30 90% 35%)',
                                                        }}
                                                        title={ad.status === 'UNPUBLISHED' ? 'Republish Ad' : 'Unpublish to free up a slot'}
                                                    >
                                                        {ad.status === 'UNPUBLISHED' ? '▶️ Republish' : '⏸️ Unpublish'}
                                                    </button>
                                                </form>
                                            )}
                                            <Link
                                                href={`/dashboard/user/ads/${ad.id}/edit`}
                                                className="btn btn-secondary btn-sm"
                                                style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 750 }}
                                            >
                                                ✏️ Edit
                                            </Link>
                                            <Link
                                                href={`/ads/${ad.slug || ad.id}`}
                                                className="btn btn-secondary btn-sm"
                                                style={{ padding: '0.3rem 0.55rem', fontSize: '0.74rem' }}
                                                title="View Live Ad"
                                            >
                                                🔗
                                            </Link>
                                            <form action={deleteAd.bind(null, ad.id)}>
                                                <button
                                                    type="submit"
                                                    className="btn btn-sm"
                                                    style={{
                                                        padding: '0.3rem 0.55rem',
                                                        fontSize: '0.74rem',
                                                        background: 'hsl(var(--danger) / 0.1)',
                                                        color: 'hsl(var(--danger))',
                                                        border: '1px solid hsl(var(--danger) / 0.25)',
                                                    }}
                                                    title="Move to Trash"
                                                >
                                                    🗑️
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Right Column: Account Health & Seller Insights */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {/* Account Health & Quota Card */}
                    <div
                        className="card"
                        style={{
                            padding: '0.9rem 1rem',
                            borderRadius: '14px',
                            border: '1.5px solid hsl(var(--border))',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.55rem',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <h3 style={{ fontSize: '0.94rem', fontWeight: 850, margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                <span>🛡️</span>
                                <span>Seller Profile Health</span>
                            </h3>
                            <span
                                className="badge"
                                style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    background: completenessScore >= 85 ? 'hsl(142 70% 45% / 0.15)' : 'hsl(var(--primary) / 0.12)',
                                    color: completenessScore >= 85 ? 'hsl(142 75% 28%)' : 'hsl(var(--primary))',
                                }}
                            >
                                {completenessScore}% Complete
                            </span>
                        </div>

                        <div style={{ width: '100%', height: '6px', borderRadius: '999px', background: 'hsl(var(--bg-surface))', overflow: 'hidden' }}>
                            <div
                                style={{
                                    width: `${completenessScore}%`,
                                    height: '100%',
                                    borderRadius: '999px',
                                    background: 'linear-gradient(90deg, hsl(var(--primary)), #10b981)',
                                }}
                            />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.38rem', fontSize: '0.78rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Email Verification</span>
                                <span style={{ fontWeight: 800, color: hasVerifiedEmail ? '#10b981' : '#f59e0b' }}>
                                    {hasVerifiedEmail ? '✓ Verified' : '⚠️ Pending'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Contact Phone Number</span>
                                <span style={{ fontWeight: 800, color: hasPhone ? '#10b981' : 'var(--muted)' }}>
                                    {hasPhone ? '✓ Added' : '+ Add Phone'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Custom Seller Handle</span>
                                <span style={{ fontWeight: 800, color: hasUsername ? '#10b981' : 'var(--muted)' }}>
                                    {hasUsername ? `@${user.username}` : '+ Set Username'}
                                </span>
                            </div>
                        </div>

                        <Link
                            href="/dashboard/user/profile"
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', justifyContent: 'center', fontWeight: 750, fontSize: '0.78rem', padding: '0.45rem' }}
                        >
                            ⚙️ Update Profile Settings &rarr;
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
