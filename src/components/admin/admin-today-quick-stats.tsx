'use client'

import Link from 'next/link'
import { formatPrice } from '@/lib/formatters'

export interface TodayMostViewedAdItem {
    id: string
    slug: string | null
    title: string
    category: string
    city: string | null
    state: string | null
    price: number
    imageUrl: string | null
    viewsToday: number
    totalViews: number
    isPostedToday: boolean
}

export interface TodayNewUserItem {
    id: string
    name: string
    email: string
    emailVerified: boolean
    createdAt: string
}

export interface AdminTodayPulseProps {
    liveUsersNow: number
    todayUniqueVisitors: number
    todayPageViews: number
    todayRegisteredUsers: number
    yesterdayRegisteredUsers: number
    todayAdsPosted: number
    yesterdayAdsPosted: number
    todayAdsLive: number
    todayAdsPending: number
    todayAdsUnpublished: number
    pendingApprovalsCount: number
    unpublishedNoImageCount: number
    flaggedReportsCount: number
    unreadInquiriesCount: number
    mostViewedAdsToday: TodayMostViewedAdItem[]
    todayRecentUsers: TodayNewUserItem[]
}

export default function AdminTodayQuickStats({
    pulse,
    onSelectInquiriesTab,
}: {
    pulse?: AdminTodayPulseProps
    onSelectInquiriesTab?: () => void
}) {
    if (!pulse) return null

    const userDelta = pulse.todayRegisteredUsers - pulse.yesterdayRegisteredUsers
    const adsDelta = pulse.todayAdsPosted - pulse.yesterdayAdsPosted
    const totalActionNeeded =
        pulse.pendingApprovalsCount + pulse.unpublishedNoImageCount + pulse.flaggedReportsCount

    return (
        <section
            aria-label="Today & Live Marketplace Quick Statistics"
            style={{
                marginBottom: '1.15rem',
                padding: '1.05rem 1.15rem',
                borderRadius: '18px',
                background:
                    'linear-gradient(135deg, hsl(var(--bg-card)) 0%, hsl(var(--primary) / 0.04) 100%)',
                border: '1.5px solid hsl(var(--primary) / 0.24)',
                boxShadow: '0 8px 26px -12px rgba(15, 23, 42, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.95rem',
            }}
        >
            {/* Top Strip Header + Action Shortcuts */}
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.6rem',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.2rem 0.62rem',
                            borderRadius: '999px',
                            background: 'hsl(var(--primary) / 0.14)',
                            color: 'hsl(var(--primary-dark, var(--primary)))',
                            fontSize: '0.7rem',
                            fontWeight: 900,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                        }}
                    >
                        ⚡ Today&apos;s Live Focus Snapshot (IST)
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 650 }}>
                        At-a-glance live traffic, signups, ads posted today, pending queue &amp; top viewed ads
                    </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.42rem', flexWrap: 'wrap' }}>
                    <Link
                        href="/dashboard/moderator?tab=pending"
                        className="btn btn-sm"
                        style={{
                            padding: '0.34rem 0.72rem',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 850,
                            background:
                                pulse.pendingApprovalsCount > 0
                                    ? 'linear-gradient(135deg, #f59e0b, #ea580c)'
                                    : 'hsl(var(--bg-surface))',
                            color:
                                pulse.pendingApprovalsCount > 0
                                    ? '#ffffff'
                                    : 'hsl(var(--text-primary))',
                            border:
                                pulse.pendingApprovalsCount > 0
                                    ? 'none'
                                    : '1px solid hsl(var(--border))',
                        }}
                    >
                        📥 Pending Ads ({pulse.pendingApprovalsCount})
                    </Link>

                    <Link
                        href="/dashboard/admin/images?tab=unpublished"
                        className="btn btn-sm"
                        style={{
                            padding: '0.34rem 0.72rem',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 850,
                            background:
                                pulse.unpublishedNoImageCount > 0
                                    ? 'rgba(124, 58, 237, 0.14)'
                                    : 'hsl(var(--bg-surface))',
                            color:
                                pulse.unpublishedNoImageCount > 0
                                    ? '#6d28d9'
                                    : 'hsl(var(--text-primary))',
                            border: '1px solid rgba(124, 58, 237, 0.3)',
                        }}
                    >
                        🖼️ No-Image Queue ({pulse.unpublishedNoImageCount})
                    </Link>

                    <Link
                        href="/dashboard/admin/adsense-audit"
                        className="btn btn-sm"
                        style={{
                            padding: '0.34rem 0.72rem',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 850,
                            background: 'rgba(22, 163, 74, 0.12)',
                            color: '#15803d',
                            border: '1px solid rgba(22, 163, 74, 0.32)',
                        }}
                    >
                        🛡️ AdSense Audit
                    </Link>

                    <Link
                        href="/dashboard/admin/users"
                        className="btn btn-outline btn-sm"
                        style={{
                            padding: '0.34rem 0.72rem',
                            borderRadius: '999px',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                        }}
                    >
                        👥 All Users
                    </Link>

                    {pulse.unreadInquiriesCount > 0 && onSelectInquiriesTab && (
                        <button
                            type="button"
                            onClick={onSelectInquiriesTab}
                            className="btn btn-outline btn-sm"
                            style={{
                                padding: '0.34rem 0.72rem',
                                borderRadius: '999px',
                                fontSize: '0.74rem',
                                fontWeight: 850,
                                borderColor: 'hsl(var(--primary) / 0.4)',
                                color: 'hsl(var(--primary))',
                            }}
                        >
                            📩 {pulse.unreadInquiriesCount} New Inquiry
                        </button>
                    )}
                </div>
            </div>

            {/* 4 Key Focus Metric Cards */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
                    gap: '0.75rem',
                }}
            >
                {/* 1. Current Live Users */}
                <div
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-card))',
                        border: '1px solid hsl(142 70% 45% / 0.32)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--muted)' }}>
                            Current Live Users
                        </span>
                        <span
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                fontSize: '0.68rem',
                                fontWeight: 850,
                                color: '#15803d',
                                background: 'hsl(142 70% 45% / 0.14)',
                                padding: '0.1rem 0.45rem',
                                borderRadius: '999px',
                            }}
                        >
                            <span className="live-beacon" style={{ width: '6px', height: '6px' }} />
                            LIVE
                        </span>
                    </div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, lineHeight: 1.1, color: 'hsl(var(--text-primary))' }}>
                        {pulse.liveUsersNow}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 650 }}>
                        {pulse.todayUniqueVisitors.toLocaleString('en-IN')} unique visitors •{' '}
                        {pulse.todayPageViews.toLocaleString('en-IN')} views today
                    </div>
                </div>

                {/* 2. Today Registered Users */}
                <Link
                    href="/dashboard/admin/users"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-card))',
                        border: '1px solid hsl(var(--border))',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--muted)' }}>
                            Today Registered Users
                        </span>
                        <span
                            style={{
                                fontSize: '0.68rem',
                                fontWeight: 850,
                                padding: '0.1rem 0.45rem',
                                borderRadius: '999px',
                                background:
                                    userDelta >= 0
                                        ? 'hsl(142 70% 45% / 0.13)'
                                        : 'hsl(38 92% 50% / 0.14)',
                                color: userDelta >= 0 ? '#15803d' : '#b45309',
                            }}
                        >
                            {userDelta >= 0 ? `+${userDelta}` : userDelta} vs yesterday
                        </span>
                    </div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, lineHeight: 1.1, color: 'hsl(var(--text-primary))' }}>
                        {pulse.todayRegisteredUsers}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 650 }}>
                        Yesterday: {pulse.yesterdayRegisteredUsers} signups • Click to view users →
                    </div>
                </Link>

                {/* 3. Today Ads Posted */}
                <Link
                    href="/dashboard/moderator?tab=all"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-card))',
                        border: '1px solid hsl(var(--border))',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--muted)' }}>
                            Today Ads Posted
                        </span>
                        <span
                            style={{
                                fontSize: '0.68rem',
                                fontWeight: 850,
                                padding: '0.1rem 0.45rem',
                                borderRadius: '999px',
                                background:
                                    adsDelta >= 0
                                        ? 'hsl(142 70% 45% / 0.13)'
                                        : 'hsl(38 92% 50% / 0.14)',
                                color: adsDelta >= 0 ? '#15803d' : '#b45309',
                            }}
                        >
                            {adsDelta >= 0 ? `+${adsDelta}` : adsDelta} vs yesterday
                        </span>
                    </div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, lineHeight: 1.1, color: 'hsl(var(--text-primary))' }}>
                        {pulse.todayAdsPosted}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 650 }}>
                        {pulse.todayAdsLive} Live • {pulse.todayAdsPending} Pending •{' '}
                        {pulse.todayAdsUnpublished} Unpublished
                    </div>
                </Link>

                {/* 4. Pending & Action Needed */}
                <Link
                    href={
                        pulse.pendingApprovalsCount > 0
                            ? '/dashboard/moderator?tab=pending'
                            : pulse.unpublishedNoImageCount > 0
                              ? '/dashboard/admin/images?tab=unpublished'
                              : '/dashboard/moderator?tab=reports'
                    }
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-card))',
                        border:
                            totalActionNeeded > 0
                                ? '1.5px solid hsl(38 92% 50% / 0.5)'
                                : '1px solid hsl(var(--border))',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--muted)' }}>
                            Pending &amp; Review Queue
                        </span>
                        <span
                            style={{
                                fontSize: '0.68rem',
                                fontWeight: 850,
                                padding: '0.1rem 0.45rem',
                                borderRadius: '999px',
                                background:
                                    totalActionNeeded > 0
                                        ? 'hsl(38 92% 50% / 0.18)'
                                        : 'hsl(142 70% 45% / 0.14)',
                                color: totalActionNeeded > 0 ? '#b45309' : '#15803d',
                            }}
                        >
                            {totalActionNeeded > 0 ? 'Needs Focus' : 'All Clear'}
                        </span>
                    </div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 900, lineHeight: 1.1, color: 'hsl(var(--text-primary))' }}>
                        {pulse.pendingApprovalsCount}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 650 }}>
                        {pulse.unpublishedNoImageCount} waiting image • {pulse.flaggedReportsCount} reported
                    </div>
                </Link>
            </div>

            {/* Bottom 2-Column Focus Grid: Most Viewed Ads Today + Today's New Users */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(295px, 1fr))',
                    gap: '0.85rem',
                }}
            >
                {/* Most Viewed Ads Today */}
                <div
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-card))',
                        border: '1px solid hsl(var(--border))',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                            🔥 Most Viewed Ads Today
                        </div>
                        <Link
                            href="/dashboard/moderator?tab=all"
                            style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--primary))' }}
                        >
                            Manage All →
                        </Link>
                    </div>

                    {pulse.mostViewedAdsToday.length === 0 ? (
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', padding: '0.5rem 0' }}>
                            No ad views recorded yet today.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            {pulse.mostViewedAdsToday.slice(0, 5).map((ad, idx) => (
                                <div
                                    key={ad.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.6rem',
                                        padding: '0.4rem 0.5rem',
                                        borderRadius: '10px',
                                        background: 'hsl(var(--bg-surface))',
                                    }}
                                >
                                    <span
                                        style={{
                                            width: '20px',
                                            fontSize: '0.72rem',
                                            fontWeight: 900,
                                            color: idx === 0 ? '#ea580c' : 'var(--muted)',
                                            textAlign: 'center',
                                            flexShrink: 0,
                                        }}
                                    >
                                        #{idx + 1}
                                    </span>
                                    <img
                                        src={ad.imageUrl || '/images/placeholder.svg'}
                                        alt=""
                                        loading="lazy"
                                        style={{
                                            width: '38px',
                                            height: '38px',
                                            borderRadius: '8px',
                                            objectFit: 'cover',
                                            flexShrink: 0,
                                            background: '#0f172a',
                                        }}
                                    />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <Link
                                            href={`/ads/${ad.slug || ad.id}`}
                                            target="_blank"
                                            style={{
                                                display: 'block',
                                                fontSize: '0.78rem',
                                                fontWeight: 800,
                                                color: 'hsl(var(--text-primary))',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                textDecoration: 'none',
                                            }}
                                        >
                                            {ad.title}
                                        </Link>
                                        <div
                                            style={{
                                                fontSize: '0.69rem',
                                                color: 'var(--muted)',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                            }}
                                        >
                                            {ad.category}
                                            {ad.city ? ` • ${ad.city}` : ''} •{' '}
                                            {ad.price > 0 ? formatPrice(ad.price) : 'Free / Contact'}
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <div
                                            style={{
                                                fontSize: '0.74rem',
                                                fontWeight: 900,
                                                color:
                                                    ad.viewsToday > 0
                                                        ? 'hsl(var(--primary-dark, var(--primary)))'
                                                        : 'hsl(var(--text-primary))',
                                            }}
                                        >
                                            {ad.viewsToday > 0
                                                ? `${ad.viewsToday} today`
                                                : `${ad.totalViews} views`}
                                        </div>
                                        {ad.viewsToday > 0 && (
                                            <div style={{ fontSize: '0.66rem', color: 'var(--muted)' }}>
                                                {ad.totalViews} total
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Today's Newly Registered Users */}
                <div
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-card))',
                        border: '1px solid hsl(var(--border))',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                            👤 New Users Registered Today ({pulse.todayRegisteredUsers})
                        </div>
                        <Link
                            href="/dashboard/admin/users"
                            style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--primary))' }}
                        >
                            All Users →
                        </Link>
                    </div>

                    {pulse.todayRecentUsers.length === 0 ? (
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', padding: '0.5rem 0' }}>
                            No new user registrations recorded yet today.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            {pulse.todayRecentUsers.slice(0, 5).map(u => (
                                <Link
                                    key={u.id}
                                    href={`/dashboard/moderator?tab=all&userId=${u.id}`}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '0.6rem',
                                        padding: '0.42rem 0.55rem',
                                        borderRadius: '10px',
                                        background: 'hsl(var(--bg-surface))',
                                        textDecoration: 'none',
                                        color: 'inherit',
                                    }}
                                >
                                    <div style={{ minWidth: 0 }}>
                                        <div
                                            style={{
                                                fontSize: '0.78rem',
                                                fontWeight: 800,
                                                color: 'hsl(var(--text-primary))',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                            }}
                                        >
                                            {u.name || 'New User'}
                                        </div>
                                        <div
                                            style={{
                                                fontSize: '0.69rem',
                                                color: 'var(--muted)',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                            }}
                                        >
                                            {u.email}
                                        </div>
                                    </div>
                                    <span
                                        style={{
                                            fontSize: '0.66rem',
                                            fontWeight: 850,
                                            padding: '0.12rem 0.45rem',
                                            borderRadius: '999px',
                                            flexShrink: 0,
                                            background: u.emailVerified
                                                ? 'hsl(142 70% 45% / 0.14)'
                                                : 'hsl(38 92% 50% / 0.15)',
                                            color: u.emailVerified ? '#15803d' : '#b45309',
                                        }}
                                    >
                                        {u.emailVerified ? '✓ Verified' : 'Unverified'}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
    )
}
