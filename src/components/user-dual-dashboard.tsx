'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { parseImages } from '@/lib/image-helper'
import { formatBudgetRange, formatDealMoney } from '@/lib/negobid-meta'
import { toggleUserAdPublishStatus, deleteAd } from '@/app/actions/ad'
import type {
    DashboardListingItem,
    DailyViewPoint,
    UserDualDashboardPayload,
    VisitorActivityItem,
} from '@/lib/user-role-analytics'

function formatRelativeTime(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days}d ago`
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function formatDwell(seconds: number): string {
    if (!seconds || seconds <= 0) return '< 10s'
    if (seconds < 60) return `${seconds}s`
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return s > 0 ? `${m}m ${s}s` : `${m}m`
}

function getInitials(name: string): string {
    const parts = name
        .replace(/[^a-zA-Z0-9\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
    if (parts.length === 0) return 'NB'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[1][0]).toUpperCase()
}

function DailyTrendChart({
    points,
    accentColor,
    emptyHint,
}: {
    points: DailyViewPoint[]
    accentColor: string
    emptyHint: string
}) {
    const maxVal = Math.max(...points.map(p => p.views), 1)
    const total7d = points.reduce((s, p) => s + p.views, 0)

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
                    gap: '0.45rem',
                    alignItems: 'end',
                    height: '116px',
                    padding: '0.65rem 0.55rem 0.35rem',
                    borderRadius: '12px',
                    background: 'hsl(var(--bg-surface) / 0.65)',
                    border: '1px solid hsl(var(--border) / 0.8)',
                }}
            >
                {points.map(pt => {
                    const heightPct = pt.views > 0 ? Math.max(Math.round((pt.views / maxVal) * 100), 14) : 6
                    return (
                        <div
                            key={pt.dateKey}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                height: '100%',
                                gap: '0.24rem',
                                minWidth: 0,
                            }}
                            title={`${pt.label}: ${pt.views} views`}
                        >
                            <span
                                style={{
                                    fontSize: '0.66rem',
                                    fontWeight: 800,
                                    color: pt.views > 0 ? 'hsl(var(--text-primary))' : 'var(--muted)',
                                }}
                            >
                                {pt.views}
                            </span>
                            <div
                                style={{
                                    width: '100%',
                                    maxWidth: '30px',
                                    height: `${heightPct}%`,
                                    minHeight: '5px',
                                    borderRadius: '6px 6px 3px 3px',
                                    background:
                                        pt.views > 0
                                            ? accentColor
                                            : 'hsl(var(--border))',
                                    transition: 'height 0.25s ease',
                                }}
                            />
                            <span
                                style={{
                                    fontSize: '0.62rem',
                                    fontWeight: 650,
                                    color: 'var(--muted)',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {pt.label}
                            </span>
                        </div>
                    )
                })}
            </div>
            {total7d === 0 && (
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)' }}>{emptyHint}</p>
            )}
        </div>
    )
}

function VisitorsFeedPanel({
    mode,
    visitors,
}: {
    mode: 'seller' | 'buyer'
    visitors: VisitorActivityItem[]
}) {
    const isSeller = mode === 'seller'

    return (
        <div
            className="card"
            style={{
                padding: '1.05rem 1.15rem',
                borderRadius: '16px',
                border: isSeller
                    ? '1.5px solid hsl(25 95% 53% / 0.22)'
                    : '1.5px solid hsl(220 85% 50% / 0.22)',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    marginBottom: '0.8rem',
                }}
            >
                <div>
                    <h2 style={{ fontSize: '1.02rem', fontWeight: 900, margin: 0 }}>
                        {isSeller
                            ? '👥 Users & Buyers Who Visited Your Storefront & Products'
                            : '🏭 Sellers & Suppliers Who Visited Your Posted Requirements'}
                    </h2>
                    <p style={{ margin: '0.16rem 0 0', fontSize: '0.78rem', color: 'var(--muted)' }}>
                        {isSeller
                            ? 'Real-time visitor activity across your public business storefront and product catalog (privacy-protected)'
                            : 'Track verified suppliers & visitors viewing your posted RFQs and see who already placed a bid'}
                    </p>
                </div>
                <span
                    style={{
                        fontSize: '0.72rem',
                        fontWeight: 850,
                        padding: '0.22rem 0.65rem',
                        borderRadius: '999px',
                        background: isSeller
                            ? 'hsl(var(--primary) / 0.12)'
                            : 'hsl(220 85% 50% / 0.12)',
                        color: isSeller ? '#c2410c' : 'hsl(var(--secondary))',
                    }}
                >
                    {visitors.length} Recent {visitors.length === 1 ? 'Visitor' : 'Visitors'}
                </span>
            </div>

            {visitors.length === 0 ? (
                <div
                    style={{
                        padding: '1.5rem 1rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.6)',
                        border: '1px dashed hsl(var(--border))',
                        textAlign: 'center',
                    }}
                >
                    <div style={{ fontSize: '1.65rem', marginBottom: '0.3rem' }}>
                        {isSeller ? '👀' : '🏭'}
                    </div>
                    <div style={{ fontWeight: 850, fontSize: '0.9rem', marginBottom: '0.2rem' }}>
                        {isSeller
                            ? 'No external visitor sessions recorded yet'
                            : 'No supplier visits recorded on your RFQs yet'}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--muted)', maxWidth: '520px', marginInline: 'auto' }}>
                        {isSeller
                            ? 'As buyers browse your public storefront or product listings, their company profile (or guest city & device), viewed item, and dwell time appear here automatically.'
                            : 'Post a Buyer Requirement (RFQ) to attract verified manufacturers, wholesalers, and agencies — visiting suppliers and their bid status will appear right here.'}
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {visitors.map(v => (
                        <div
                            key={v.id}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '0.75rem',
                                padding: '0.72rem 0.88rem',
                                borderRadius: '12px',
                                background: 'hsl(var(--bg-surface) / 0.55)',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            {/* Visitor Identity */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: '220px', flex: 1 }}>
                                <div
                                    aria-hidden="true"
                                    style={{
                                        width: '38px',
                                        height: '38px',
                                        borderRadius: '10px',
                                        background: v.isRegistered
                                            ? isSeller
                                                ? 'linear-gradient(135deg, #0f172a 0%, #c2410c 100%)'
                                                : 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%)'
                                            : 'hsl(var(--bg-card))',
                                        color: v.isRegistered ? '#ffffff' : 'hsl(var(--text-secondary))',
                                        border: v.isRegistered ? 'none' : '1px solid hsl(var(--border))',
                                        fontWeight: 900,
                                        fontSize: '0.78rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                    }}
                                >
                                    {v.isRegistered ? getInitials(v.visitorName) : '🌐'}
                                </div>

                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.38rem', flexWrap: 'wrap' }}>
                                        {v.profileHref ? (
                                            <Link
                                                href={v.profileHref}
                                                style={{
                                                    fontWeight: 850,
                                                    fontSize: '0.88rem',
                                                    color: 'hsl(var(--text-primary))',
                                                    textDecoration: 'none',
                                                }}
                                            >
                                                {v.visitorName}
                                            </Link>
                                        ) : (
                                            <span style={{ fontWeight: 850, fontSize: '0.88rem', color: 'hsl(var(--text-primary))' }}>
                                                {v.visitorName}
                                            </span>
                                        )}

                                        <span
                                            style={{
                                                fontSize: '0.64rem',
                                                fontWeight: 800,
                                                padding: '0.1rem 0.45rem',
                                                borderRadius: '999px',
                                                background: v.isRegistered
                                                    ? 'hsl(220 85% 50% / 0.1)'
                                                    : 'hsl(var(--bg-card))',
                                                color: v.isRegistered
                                                    ? 'hsl(var(--secondary))'
                                                    : 'var(--muted)',
                                                border: v.isRegistered ? 'none' : '1px solid hsl(var(--border))',
                                            }}
                                        >
                                            {v.roleLabel}
                                        </span>

                                        {v.gstVerified && (
                                            <span
                                                style={{
                                                    fontSize: '0.63rem',
                                                    fontWeight: 850,
                                                    padding: '0.1rem 0.42rem',
                                                    borderRadius: '999px',
                                                    background: 'rgba(16, 185, 129, 0.13)',
                                                    color: '#047857',
                                                }}
                                            >
                                                ✓ GST Verified
                                            </span>
                                        )}

                                        {!isSeller && v.hasPlacedBid && (
                                            <span
                                                style={{
                                                    fontSize: '0.65rem',
                                                    fontWeight: 900,
                                                    padding: '0.12rem 0.5rem',
                                                    borderRadius: '999px',
                                                    background: '#059669',
                                                    color: '#ffffff',
                                                }}
                                            >
                                                🔨 Bid Placed
                                                {v.bidUnitPrice
                                                    ? `: ${formatDealMoney(v.bidUnitPrice, v.bidCurrency || 'INR')}`
                                                    : ''}
                                            </span>
                                        )}
                                    </div>

                                    <div
                                        style={{
                                            fontSize: '0.76rem',
                                            color: 'hsl(var(--text-secondary))',
                                            marginTop: '0.16rem',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                        }}
                                    >
                                        <span>
                                            {v.targetKind === 'STOREFRONT'
                                                ? '🏢 Visited Storefront: '
                                                : v.targetKind === 'RFQ'
                                                  ? '🎯 Viewed RFQ: '
                                                  : '📦 Viewed Product: '}
                                        </span>
                                        <Link
                                            href={v.targetHref}
                                            style={{
                                                fontWeight: 750,
                                                color: isSeller ? '#c2410c' : 'hsl(var(--secondary))',
                                                textDecoration: 'none',
                                            }}
                                        >
                                            {v.targetLabel}
                                        </Link>
                                    </div>

                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            flexWrap: 'wrap',
                                            gap: '0.4rem',
                                            fontSize: '0.71rem',
                                            color: 'var(--muted)',
                                            marginTop: '0.14rem',
                                        }}
                                    >
                                        <span>📍 {v.location}</span>
                                        <span>•</span>
                                        <span>
                                            {v.device.toLowerCase().includes('mobile') ? '📱' : '💻'} {v.device}
                                        </span>
                                        <span>•</span>
                                        <span>⏱️ {formatDwell(v.timeSpentSeconds)}</span>
                                        {v.visitCount > 1 && (
                                            <>
                                                <span>•</span>
                                                <strong style={{ color: 'hsl(var(--text-primary))' }}>
                                                    {v.visitCount}× visits
                                                </strong>
                                            </>
                                        )}
                                        <span>•</span>
                                        <span>{formatRelativeTime(v.visitedAt)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Action Buttons for Registered Public Visitors */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                                {v.profileHref && (
                                    <Link
                                        href={v.profileHref}
                                        className="btn btn-secondary btn-sm"
                                        style={{
                                            padding: '0.32rem 0.65rem',
                                            fontSize: '0.73rem',
                                            fontWeight: 750,
                                            borderRadius: '8px',
                                        }}
                                    >
                                        {isSeller ? 'Profile' : 'Storefront'}
                                    </Link>
                                )}
                                {v.chatHref && (
                                    <Link
                                        href={v.chatHref}
                                        className="btn btn-primary btn-sm"
                                        style={{
                                            padding: '0.32rem 0.7rem',
                                            fontSize: '0.73rem',
                                            fontWeight: 800,
                                            borderRadius: '8px',
                                            ...(isSeller
                                                ? {}
                                                : {
                                                      background: 'hsl(var(--secondary))',
                                                      borderColor: 'hsl(var(--secondary))',
                                                  }),
                                        }}
                                    >
                                        💬 {isSeller ? 'Message' : 'Negotiate'}
                                    </Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

function ListingRowCard({
    item,
    isRfq,
}: {
    item: DashboardListingItem
    isRfq: boolean
}) {
    const images = parseImages(item.images)
    const image = images[0]

    return (
        <div
            style={{
                display: 'flex',
                gap: '0.75rem',
                padding: '0.75rem 0.88rem',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderRadius: '12px',
                background: 'hsl(var(--bg-surface) / 0.55)',
                border: '1px solid hsl(var(--border))',
                flexWrap: 'wrap',
            }}
        >
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center', minWidth: '220px', flex: 1 }}>
                <div
                    style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '10px',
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
                        <img
                            src={image}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            alt={item.title}
                        />
                    ) : isRfq ? (
                        '🎯'
                    ) : (
                        '📦'
                    )}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.16rem' }}>
                        <span
                            style={{
                                fontSize: '0.62rem',
                                fontWeight: 850,
                                padding: '0.09rem 0.45rem',
                                borderRadius: '9999px',
                                background:
                                    item.displayStatus === 'ACTIVE'
                                        ? 'hsl(140 70% 45% / 0.14)'
                                        : item.displayStatus === 'PENDING'
                                          ? 'hsl(35 95% 50% / 0.16)'
                                          : 'hsl(var(--danger) / 0.12)',
                                color:
                                    item.displayStatus === 'ACTIVE'
                                        ? 'hsl(140 70% 30%)'
                                        : item.displayStatus === 'PENDING'
                                          ? 'hsl(35 95% 36%)'
                                          : 'hsl(var(--danger))',
                            }}
                        >
                            {item.displayStatus === 'ACTIVE'
                                ? '● Active'
                                : item.displayStatus === 'PENDING'
                                  ? '⏳ In Review'
                                  : item.displayStatus === 'UNPUBLISHED'
                                    ? '⏸️ Paused'
                                    : item.displayStatus}
                        </span>

                        {isRfq && item.awardedBidId && (
                            <span
                                style={{
                                    fontSize: '0.62rem',
                                    fontWeight: 900,
                                    padding: '0.09rem 0.48rem',
                                    borderRadius: '999px',
                                    background: 'rgba(16, 185, 129, 0.15)',
                                    color: '#047857',
                                }}
                            >
                                🏆 Deal Awarded
                            </span>
                        )}

                        <span style={{ fontSize: '0.68rem', color: 'var(--muted)', fontWeight: 650 }}>
                            {item.category}
                        </span>
                    </div>

                    <h4
                        style={{
                            fontSize: '0.88rem',
                            fontWeight: 850,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            margin: '0 0 0.18rem 0',
                        }}
                    >
                        <Link
                            href={`/ads/${item.slug || item.id}`}
                            style={{ color: 'inherit', textDecoration: 'none' }}
                        >
                            {item.title}
                        </Link>
                    </h4>

                    <div
                        style={{
                            display: 'flex',
                            gap: '0.45rem',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            fontSize: '0.73rem',
                            color: 'var(--muted)',
                        }}
                    >
                        <span
                            style={{
                                fontSize: '0.81rem',
                                color: isRfq ? 'hsl(var(--secondary))' : 'hsl(var(--primary))',
                                fontWeight: 850,
                            }}
                        >
                            {isRfq
                                ? formatBudgetRange(
                                      item.budgetMin,
                                      item.budgetMax,
                                      item.price,
                                      item.currencyCode
                                  )
                                : item.price > 0
                                  ? formatDealMoney(item.price, item.currencyCode)
                                  : 'Negotiable Quote'}
                        </span>
                        <span>•</span>
                        <span style={{ fontWeight: 750, color: 'hsl(var(--text-primary))' }}>
                            👁️ {item.views.toLocaleString('en-IN')} views
                        </span>
                        {isRfq ? (
                            <>
                                <span>•</span>
                                <span style={{ fontWeight: 800, color: '#059669' }}>
                                    🔨 {item.bidCount} {item.bidCount === 1 ? 'Bid' : 'Bids'}
                                </span>
                                {item.lowestBidUnitPrice !== null && (
                                    <>
                                        <span>•</span>
                                        <span style={{ fontWeight: 800, color: '#1d4ed8' }}>
                                            Lowest: {formatDealMoney(item.lowestBidUnitPrice, item.currencyCode)}
                                        </span>
                                    </>
                                )}
                            </>
                        ) : (
                            <>
                                <span>•</span>
                                <span>❤️ {item.savesCount} saves</span>
                                <span>•</span>
                                <span>💬 {item.inquiriesCount} chats</span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '0.32rem', flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
                {isRfq && (
                    <Link
                        href={`/ads/${item.slug || item.id}`}
                        className="btn btn-primary btn-sm"
                        style={{
                            padding: '0.32rem 0.68rem',
                            fontSize: '0.73rem',
                            fontWeight: 800,
                            background: 'hsl(var(--secondary))',
                            borderColor: 'hsl(var(--secondary))',
                        }}
                    >
                        Compare Bids ({item.bidCount})
                    </Link>
                )}

                {isRfq && item.awardedBidId && (
                    <Link
                        href={`/dashboard/deals/${item.awardedBidId}`}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.32rem 0.6rem', fontSize: '0.73rem', fontWeight: 800 }}
                    >
                        📄 PO
                    </Link>
                )}

                {(item.status === 'ACTIVE' ||
                    item.status === 'PENDING' ||
                    item.status === 'UNPUBLISHED') && (
                    <form action={toggleUserAdPublishStatus.bind(null, item.id)}>
                        <button
                            type="submit"
                            className="btn btn-secondary btn-sm"
                            style={{
                                padding: '0.32rem 0.58rem',
                                fontSize: '0.72rem',
                                fontWeight: 750,
                            }}
                            title={item.status === 'UNPUBLISHED' ? 'Republish' : 'Pause'}
                        >
                            {item.status === 'UNPUBLISHED' ? '▶️' : '⏸️'}
                        </button>
                    </form>
                )}

                <Link
                    href={`/dashboard/user/ads/${item.id}/edit`}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '0.32rem 0.6rem', fontSize: '0.73rem', fontWeight: 750 }}
                >
                    ✏️ Edit
                </Link>

                {!isRfq && (
                    <Link
                        href={`/ads/${item.slug || item.id}`}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.32rem 0.52rem', fontSize: '0.73rem' }}
                        title="View Live Listing"
                    >
                        🔗
                    </Link>
                )}

                <form action={deleteAd.bind(null, item.id)}>
                    <button
                        type="submit"
                        className="btn btn-sm"
                        style={{
                            padding: '0.32rem 0.52rem',
                            fontSize: '0.73rem',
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
}

export default function UserDualDashboard({
    data,
}: {
    data: UserDualDashboardPayload
}) {
    const searchParams = useSearchParams()
    const urlMode = searchParams?.get('mode')
    const [mode, setMode] = useState<'seller' | 'buyer'>(data.defaultMode)

    useEffect(() => {
        if (urlMode === 'seller' || urlMode === 'buyer') {
            setMode(urlMode)
        }
    }, [urlMode])

    const switchMode = (nextMode: 'seller' | 'buyer') => {
        setMode(nextMode)
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href)
            url.searchParams.set('mode', nextMode)
            window.history.replaceState({}, '', url.toString())
        }
    }

    const { account, seller, buyer } = data
    const isSeller = mode === 'seller'

    return (
        <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {/* ── 1. Dual-Role Hero Header + Prominent Seller Hub ⇄ Buyer Hub Switcher ── */}
            <div
                className="card"
                style={{
                    padding: 'clamp(1rem, 2.2vw, 1.35rem)',
                    borderRadius: '18px',
                    border: isSeller
                        ? '1.5px solid hsl(25 95% 53% / 0.28)'
                        : '1.5px solid hsl(220 85% 50% / 0.28)',
                    background: isSeller
                        ? 'linear-gradient(135deg, hsl(25 95% 53% / 0.08) 0%, hsl(var(--bg-card)) 60%)'
                        : 'linear-gradient(135deg, hsl(220 85% 50% / 0.08) 0%, hsl(var(--bg-card)) 60%)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.95rem',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '1rem',
                        flexWrap: 'wrap',
                    }}
                >
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.42rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.28rem',
                                    padding: '0.18rem 0.6rem',
                                    borderRadius: '9999px',
                                    background: account.emailVerified
                                        ? 'hsl(142 70% 45% / 0.14)'
                                        : 'hsl(38 92% 50% / 0.16)',
                                    color: account.emailVerified
                                        ? 'hsl(142 75% 28%)'
                                        : 'hsl(28 90% 35%)',
                                    fontSize: '0.71rem',
                                    fontWeight: 800,
                                }}
                            >
                                {account.emailVerified ? '✅ Verified Account' : '⚠️ Email Unverified'}
                            </span>

                            {account.gstVerified && (
                                <span
                                    style={{
                                        fontSize: '0.71rem',
                                        fontWeight: 850,
                                        padding: '0.18rem 0.6rem',
                                        borderRadius: '999px',
                                        background: 'rgba(16, 185, 129, 0.14)',
                                        color: '#047857',
                                    }}
                                >
                                    ✓ GST {account.maskedGstin ? `(${account.maskedGstin})` : 'Verified'}
                                </span>
                            )}

                            {account.badgeMeta && (
                                <span
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.28rem',
                                        padding: '0.18rem 0.62rem',
                                        borderRadius: '9999px',
                                        background: account.badgeMeta.pillBg,
                                        border: `1px solid ${account.badgeMeta.pillBorder}`,
                                        color: account.badgeMeta.pillColor,
                                        fontSize: '0.71rem',
                                        fontWeight: 850,
                                    }}
                                >
                                    <span>{account.badgeMeta.icon}</span>
                                    <span>{account.badgeMeta.fullLabel}</span>
                                </span>
                            )}
                        </div>

                        <h1
                            style={{
                                fontSize: 'clamp(1.22rem, 2.5vw, 1.55rem)',
                                fontWeight: 900,
                                margin: '0 0 0.2rem',
                                letterSpacing: '-0.025em',
                                color: 'hsl(var(--text-primary))',
                            }}
                        >
                            {account.companyName || account.name} —{' '}
                            <span style={{ color: isSeller ? 'hsl(var(--primary))' : 'hsl(var(--secondary))' }}>
                                {isSeller ? 'Seller Hub' : 'Buyer Hub'}
                            </span>
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.83rem', margin: 0 }}>
                            {isSeller
                                ? 'Track storefront & product views, buyers who visited your catalog, RFQ bid conversions, and revenue pipeline.'
                                : 'Track supplier views on your posted RFQs, sellers who visited your requirements, incoming bids, and procurement savings.'}
                        </p>
                    </div>

                    {/* Context-Aware Primary Action Buttons */}
                    <div style={{ display: 'flex', gap: '0.48rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        {isSeller ? (
                            <>
                                <Link
                                    href="/dashboard/user/post?type=SELLER_BUSINESS"
                                    className="btn btn-primary btn-sm"
                                    style={{ borderRadius: '999px', fontWeight: 850, padding: '0.52rem 1rem' }}
                                >
                                    + List Product / Service
                                </Link>
                                <Link
                                    href="/requirements"
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderRadius: '999px', fontWeight: 800, padding: '0.52rem 0.95rem' }}
                                >
                                    🎯 Bid on Buyer RFQs
                                </Link>
                                <Link
                                    href={`/seller/${account.canonicalHandle}`}
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderRadius: '999px', fontWeight: 750, padding: '0.52rem 0.9rem' }}
                                >
                                    🏢 My Storefront
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                                    className="btn btn-primary btn-sm"
                                    style={{
                                        borderRadius: '999px',
                                        fontWeight: 850,
                                        padding: '0.52rem 1rem',
                                        background: 'hsl(var(--secondary))',
                                        borderColor: 'hsl(var(--secondary))',
                                    }}
                                >
                                    + Post Buyer Requirement
                                </Link>
                                <Link
                                    href="/businesses"
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderRadius: '999px', fontWeight: 800, padding: '0.52rem 0.95rem' }}
                                >
                                    🔍 Search Trusted Sellers
                                </Link>
                                <Link
                                    href="/dashboard/user/favorites"
                                    className="btn btn-secondary btn-sm"
                                    style={{ borderRadius: '999px', fontWeight: 750, padding: '0.52rem 0.9rem' }}
                                >
                                    ❤️ Saved ({buyer.savedItemsCount})
                                </Link>
                            </>
                        )}
                    </div>
                </div>

                {/* Prominent Dual-Workspace Segmented Switcher */}
                <div
                    role="tablist"
                    aria-label="Switch between Seller Hub and Buyer Hub"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: '0.55rem',
                        padding: '0.35rem',
                        borderRadius: '14px',
                        background: 'hsl(var(--bg-surface) / 0.85)',
                        border: '1px solid hsl(var(--border))',
                    }}
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={isSeller}
                        onClick={() => switchMode('seller')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.55rem',
                            padding: '0.68rem 0.95rem',
                            borderRadius: '11px',
                            border: isSeller
                                ? '1.5px solid hsl(25 95% 53% / 0.45)'
                                : '1.5px solid transparent',
                            background: isSeller
                                ? 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)'
                                : 'transparent',
                            color: isSeller ? '#ffffff' : 'hsl(var(--text-primary))',
                            boxShadow: isSeller ? '0 6px 16px hsl(var(--primary) / 0.28)' : 'none',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.18s ease',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                            <span style={{ fontSize: '1.2rem' }}>🏪</span>
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 900, fontSize: '0.88rem', lineHeight: 1.2 }}>
                                    Seller Hub (Sell &amp; Bid)
                                </div>
                                <div
                                    style={{
                                        fontSize: '0.72rem',
                                        opacity: isSeller ? 0.92 : 0.72,
                                        marginTop: '0.12rem',
                                    }}
                                >
                                    Catalog views, visitors, bids &amp; revenue
                                </div>
                            </div>
                        </div>
                        <span
                            style={{
                                fontSize: '0.7rem',
                                fontWeight: 850,
                                padding: '0.18rem 0.55rem',
                                borderRadius: '999px',
                                background: isSeller
                                    ? 'rgba(255, 255, 255, 0.22)'
                                    : 'hsl(var(--primary) / 0.12)',
                                color: isSeller ? '#ffffff' : '#c2410c',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {seller.totalProductsCount} Products · {seller.bidsSubmittedCount} Bids
                        </span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={!isSeller}
                        onClick={() => switchMode('buyer')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.55rem',
                            padding: '0.68rem 0.95rem',
                            borderRadius: '11px',
                            border: !isSeller
                                ? '1.5px solid hsl(220 85% 50% / 0.45)'
                                : '1.5px solid transparent',
                            background: !isSeller
                                ? 'linear-gradient(135deg, #1358eb 0%, #1d4ed8 100%)'
                                : 'transparent',
                            color: !isSeller ? '#ffffff' : 'hsl(var(--text-primary))',
                            boxShadow: !isSeller ? '0 6px 16px rgba(19, 88, 235, 0.26)' : 'none',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.18s ease',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                            <span style={{ fontSize: '1.2rem' }}>🎯</span>
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 900, fontSize: '0.88rem', lineHeight: 1.2 }}>
                                    Buyer Hub (Source &amp; Buy)
                                </div>
                                <div
                                    style={{
                                        fontSize: '0.72rem',
                                        opacity: !isSeller ? 0.92 : 0.72,
                                        marginTop: '0.12rem',
                                    }}
                                >
                                    RFQ views, visiting sellers, quotes &amp; savings
                                </div>
                            </div>
                        </div>
                        <span
                            style={{
                                fontSize: '0.7rem',
                                fontWeight: 850,
                                padding: '0.18rem 0.55rem',
                                borderRadius: '999px',
                                background: !isSeller
                                    ? 'rgba(255, 255, 255, 0.22)'
                                    : 'hsl(220 85% 50% / 0.12)',
                                color: !isSeller ? '#ffffff' : 'hsl(var(--secondary))',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {buyer.totalRfqsCount} RFQs · {buyer.incomingBidsCount} Quotes
                        </span>
                    </button>
                </div>
            </div>

            {/* Email Verification Alert Banner if Unverified */}
            {!account.emailVerified && account.role === 'USER' && (
                <div
                    style={{
                        padding: '0.82rem 1.1rem',
                        borderRadius: '14px',
                        border: '1.5px solid hsl(38 92% 50% / 0.4)',
                        background:
                            'linear-gradient(135deg, hsl(38 92% 50% / 0.12) 0%, hsl(var(--bg-card)) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.85rem',
                        flexWrap: 'wrap',
                    }}
                >
                    <div style={{ fontSize: '0.81rem', color: 'hsl(var(--text-primary))' }}>
                        <strong>✉️ Verify your email ({account.email})</strong> to unlock instant live publishing for your Seller Catalog &amp; Buyer RFQs.
                    </div>
                    <Link
                        href="/auth/verify-email"
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 800, fontSize: '0.76rem', borderRadius: '999px' }}
                    >
                        Verify Email &rarr;
                    </Link>
                </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════════
                MODE A: SELLER HUB (SELL ANALYTICS, VIEWS, BUYERS VISITED, BIDS)
               ═══════════════════════════════════════════════════════════════════════ */}
            {isSeller ? (
                <>
                    {/* 2A. 4-Column Seller Analytics KPI Strip */}
                    <div className="stat-grid" style={{ marginBottom: 0 }}>
                        <div className="stat-card stat-card-accent">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">Catalog &amp; Store Views</span>
                                <span style={{ fontSize: '1.1rem' }}>👁️</span>
                            </div>
                            <span className="stat-val" style={{ color: 'hsl(var(--primary))' }}>
                                {seller.totalSellerViews.toLocaleString('en-IN')}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {seller.productViewsTotal} product views • {seller.storefrontViewsCount} store visits • ❤️ {seller.productSavesReceived} saves
                            </span>
                        </div>

                        <div className="stat-card stat-card-blue">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">Users Visited</span>
                                <span style={{ fontSize: '1.1rem' }}>👥</span>
                            </div>
                            <span className="stat-val" style={{ color: '#2563eb' }}>
                                {seller.uniqueVisitorsCount.toLocaleString('en-IN')}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {seller.registeredVisitorsCount} verified members • {seller.viewsLast7Days} visits (7d) • Avg {formatDwell(seller.avgDwellSeconds)}
                            </span>
                        </div>

                        <div className="stat-card stat-card-green">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">RFQ Bids &amp; Wins</span>
                                <span style={{ fontSize: '1.1rem' }}>🔨</span>
                            </div>
                            <span className="stat-val" style={{ color: '#059669' }}>
                                {seller.bidsSubmittedCount}{' '}
                                <small style={{ fontSize: '0.82rem', fontWeight: 750, color: 'var(--muted)' }}>
                                    ({seller.bidsWonCount} won)
                                </small>
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {seller.bidsShortlistedCount} shortlisted • ⚡ {account.bidCredits} Bid Credits left
                            </span>
                        </div>

                        <div className="stat-card stat-card-purple">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">Deal Pipeline &amp; Chats</span>
                                <span style={{ fontSize: '1.1rem' }}>💼</span>
                            </div>
                            <span className="stat-val" style={{ color: '#7c3aed' }}>
                                {seller.wonRevenueValueInr > 0
                                    ? formatDealMoney(seller.wonRevenueValueInr, 'INR')
                                    : seller.pipelineValueInr > 0
                                      ? formatDealMoney(seller.pipelineValueInr, 'INR')
                                      : `${seller.inquiriesThreadsCount} Chats`}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {seller.inquiriesThreadsCount} buyer threads • {seller.counterOffersReceivedCount} offers • {seller.sampleRequestsReceivedCount} sample reqs
                            </span>
                        </div>
                    </div>

                    {/* 3A. 7-Day Seller Traffic Trend + Sales Conversion Funnel */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                            gap: '0.85rem',
                        }}
                    >
                        <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 900 }}>
                                        📈 7-Day Storefront &amp; Product Visits
                                    </h3>
                                    <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                        Daily external visitor sessions on your seller profile &amp; catalog
                                    </span>
                                </div>
                                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--primary))' }}>
                                    💻 {seller.deviceBreakdown.desktop} Desktop · 📱 {seller.deviceBreakdown.mobile} Mobile
                                </span>
                            </div>

                            <DailyTrendChart
                                points={seller.dailyTrend7d}
                                accentColor="linear-gradient(180deg, #ff6b00 0%, #ea580c 100%)"
                                emptyHint="Share your storefront link or list more products to grow daily B2B buyer traffic."
                            />

                            {seller.topVisitorLocations.length > 0 && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.38rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                                    <span style={{ fontSize: '0.71rem', fontWeight: 800, color: 'var(--muted)' }}>
                                        Top Buyer Locations:
                                    </span>
                                    {seller.topVisitorLocations.map(loc => (
                                        <span
                                            key={loc.location}
                                            style={{
                                                fontSize: '0.69rem',
                                                fontWeight: 750,
                                                padding: '0.14rem 0.5rem',
                                                borderRadius: '999px',
                                                background: 'hsl(var(--primary) / 0.1)',
                                                color: '#c2410c',
                                            }}
                                        >
                                            📍 {loc.location} ({loc.count})
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem' }}>
                            <div>
                                <h3 style={{ margin: '0 0 0.2rem', fontSize: '0.96rem', fontWeight: 900 }}>
                                    🚀 Seller Revenue &amp; Conversion Funnel
                                </h3>
                                <p style={{ margin: '0 0 0.7rem', fontSize: '0.74rem', color: 'var(--muted)' }}>
                                    How buyer impressions convert into inquiries, shortlisted bids, and orders
                                </p>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                    {[
                                        {
                                            label: '1. Storefront & Product Views',
                                            val: seller.totalSellerViews,
                                            color: '#ea580c',
                                        },
                                        {
                                            label: '2. Unique Buyers / Visitors',
                                            val: seller.uniqueVisitorsCount,
                                            color: '#2563eb',
                                        },
                                        {
                                            label: '3. Product Saves & Deal Inquiries',
                                            val: seller.productSavesReceived + seller.inquiriesThreadsCount,
                                            color: '#7c3aed',
                                        },
                                        {
                                            label: '4. RFQ Bids Placed → Shortlisted',
                                            val: `${seller.bidsSubmittedCount} → ${seller.bidsShortlistedCount}`,
                                            color: '#0891b2',
                                        },
                                        {
                                            label: '5. Deals Won (0% Commission)',
                                            val: `${seller.bidsWonCount}${seller.winRatePercent > 0 ? ` (${seller.winRatePercent}% win rate)` : ''}`,
                                            color: '#059669',
                                        },
                                    ].map(row => (
                                        <div
                                            key={row.label}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                padding: '0.42rem 0.68rem',
                                                borderRadius: '9px',
                                                background: 'hsl(var(--bg-surface) / 0.6)',
                                                borderLeft: `3px solid ${row.color}`,
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            <span style={{ fontWeight: 700, color: 'hsl(var(--text-secondary))' }}>
                                                {row.label}
                                            </span>
                                            <strong style={{ color: 'hsl(var(--text-primary))', fontWeight: 900 }}>
                                                {row.val}
                                            </strong>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', paddingTop: '0.3rem', borderTop: '1px solid hsl(var(--border) / 0.7)' }}>
                                <span style={{ color: 'var(--muted)' }}>
                                    Active Bid Pipeline: <strong>{formatDealMoney(seller.pipelineValueInr, 'INR')}</strong>
                                </span>
                                <Link href="/requirements" style={{ fontWeight: 850, color: 'hsl(var(--primary))', textDecoration: 'none' }}>
                                    Find New RFQs &rarr;
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* 4A. Users & Buyers Who Visited Your Storefront & Products */}
                    <VisitorsFeedPanel mode="seller" visitors={seller.recentVisitors} />

                    {/* 5A. Seller Products Catalog + Submitted Bids & Profile Health */}
                    <div className="dashboard-grid" style={{ marginTop: 0 }}>
                        {/* Left: My Seller Products & Services */}
                        <div className="card" style={{ padding: '1rem 1.1rem', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                    <h2 style={{ fontSize: '1.02rem', fontWeight: 900, margin: 0 }}>
                                        📦 My Seller Products &amp; Services
                                    </h2>
                                    <span className="badge badge-primary" style={{ fontSize: '0.67rem' }}>
                                        {seller.activeProductsCount} Active / {seller.totalProductsCount} Total
                                    </span>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <Link
                                        href="/dashboard/user/ads?type=SELLER_BUSINESS"
                                        style={{ fontSize: '0.78rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}
                                    >
                                        Manage All &rarr;
                                    </Link>
                                </div>
                            </div>

                            {seller.products.length === 0 ? (
                                <div
                                    style={{
                                        padding: '2rem 1rem',
                                        textAlign: 'center',
                                        borderRadius: '12px',
                                        background: 'hsl(var(--bg-surface) / 0.5)',
                                        border: '1px dashed hsl(var(--border))',
                                    }}
                                >
                                    <div style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>🏪</div>
                                    <h3 style={{ fontSize: '0.96rem', fontWeight: 850, margin: '0 0 0.25rem' }}>
                                        No Seller Products or Services Listed Yet
                                    </h3>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: '0 0 0.9rem' }}>
                                        Display your products, manufacturing capacity, or B2B services so buyers can visit your storefront and send counter-offers.
                                    </p>
                                    <Link
                                        href="/dashboard/user/post?type=SELLER_BUSINESS"
                                        className="btn btn-primary btn-sm"
                                        style={{ borderRadius: '999px', fontWeight: 850 }}
                                    >
                                        + List First Product / Service
                                    </Link>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                                    {seller.products.slice(0, 6).map(item => (
                                        <ListingRowCard key={item.id} item={item} isRfq={false} />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right: My Submitted Bids + Business Profile Health */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            <div className="card" style={{ padding: '1rem 1.05rem', borderRadius: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                                    <h3 style={{ fontSize: '0.94rem', fontWeight: 900, margin: 0 }}>
                                        🔨 Recent Bids Placed by Me ({seller.bidsSubmittedCount})
                                    </h3>
                                    <Link
                                        href="/dashboard/user/bids"
                                        style={{ fontSize: '0.75rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}
                                    >
                                        All Bids &rarr;
                                    </Link>
                                </div>

                                {seller.submittedBids.length === 0 ? (
                                    <div style={{ fontSize: '0.79rem', color: 'var(--muted)', padding: '0.75rem', borderRadius: '10px', background: 'hsl(var(--bg-surface))' }}>
                                        You haven&apos;t bid on any buyer requirements yet.{' '}
                                        <Link href="/requirements" style={{ fontWeight: 800, color: 'hsl(var(--primary))' }}>
                                            Browse open RFQs &rarr;
                                        </Link>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.48rem' }}>
                                        {seller.submittedBids.slice(0, 4).map(bid => (
                                            <div
                                                key={bid.id}
                                                style={{
                                                    padding: '0.6rem 0.72rem',
                                                    borderRadius: '10px',
                                                    border: '1px solid hsl(var(--border))',
                                                    background: 'hsl(var(--bg-surface) / 0.5)',
                                                    fontSize: '0.77rem',
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem', alignItems: 'center' }}>
                                                    <Link
                                                        href={`/ads/${bid.adSlug || bid.adId}`}
                                                        style={{
                                                            fontWeight: 800,
                                                            color: 'hsl(var(--text-primary))',
                                                            textDecoration: 'none',
                                                            overflow: 'hidden',
                                                            textOverflow: 'ellipsis',
                                                            whiteSpace: 'nowrap',
                                                        }}
                                                    >
                                                        {bid.adTitle}
                                                    </Link>
                                                    <span
                                                        style={{
                                                            fontSize: '0.63rem',
                                                            fontWeight: 850,
                                                            padding: '0.1rem 0.45rem',
                                                            borderRadius: '999px',
                                                            background:
                                                                bid.status === 'ACCEPTED'
                                                                    ? '#059669'
                                                                    : bid.status === 'SHORTLISTED'
                                                                      ? '#1d4ed8'
                                                                      : 'hsl(var(--bg-card))',
                                                            color:
                                                                bid.status === 'ACCEPTED' || bid.status === 'SHORTLISTED'
                                                                    ? '#ffffff'
                                                                    : 'hsl(var(--text-secondary))',
                                                            flexShrink: 0,
                                                        }}
                                                    >
                                                        {bid.status}
                                                    </span>
                                                </div>
                                                <div style={{ color: 'var(--muted)', marginTop: '0.18rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span>
                                                        Quote: <strong>{formatDealMoney(bid.unitPrice, bid.currencyCode)}</strong> · {bid.deliveryDays}d
                                                    </span>
                                                    {bid.conversationId && (
                                                        <Link
                                                            href={`/dashboard/messages?id=${bid.conversationId}`}
                                                            style={{ fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}
                                                        >
                                                            💬 Chat
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Seller Storefront & GST Completeness Card */}
                            <div className="card" style={{ padding: '0.95rem 1.05rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <h3 style={{ fontSize: '0.92rem', fontWeight: 900, margin: 0 }}>
                                        🛡️ Business &amp; GST Trust Score
                                    </h3>
                                    <span
                                        className="badge"
                                        style={{
                                            fontSize: '0.68rem',
                                            fontWeight: 850,
                                            background: 'hsl(142 70% 45% / 0.14)',
                                            color: 'hsl(142 75% 28%)',
                                        }}
                                    >
                                        {account.completenessScore}% Complete
                                    </span>
                                </div>

                                <div style={{ width: '100%', height: '6px', borderRadius: '999px', background: 'hsl(var(--bg-surface))', overflow: 'hidden' }}>
                                    <div
                                        style={{
                                            width: `${account.completenessScore}%`,
                                            height: '100%',
                                            borderRadius: '999px',
                                            background: 'linear-gradient(90deg, hsl(var(--primary)), #10b981)',
                                        }}
                                    />
                                </div>

                                <div style={{ fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: 'var(--muted)' }}>Company Name</span>
                                        <strong>{account.companyName || '+ Add Company'}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: 'var(--muted)' }}>GSTIN Verification</span>
                                        <strong style={{ color: account.gstVerified ? '#059669' : 'var(--muted)' }}>
                                            {account.maskedGstin ? `✓ ${account.maskedGstin}` : '+ Add GSTIN'}
                                        </strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: 'var(--muted)' }}>Free Live Slots</span>
                                        <strong>
                                            {account.isFreeUser
                                                ? `${account.currentLiveFreeSlots}/${account.maxActiveFreeAds} Live`
                                                : 'Unlimited'}
                                        </strong>
                                    </div>
                                </div>

                                <Link
                                    href="/dashboard/user/profile"
                                    className="btn btn-secondary btn-sm"
                                    style={{ width: '100%', justifyContent: 'center', fontWeight: 800, fontSize: '0.77rem' }}
                                >
                                    ⚙️ Edit Business &amp; GST Profile &rarr;
                                </Link>
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                /* ═══════════════════════════════════════════════════════════════════════
                   MODE B: BUYER HUB (BUY ANALYTICS, RFQ VIEWS, SELLERS VISITED, SAVINGS)
                   ═══════════════════════════════════════════════════════════════════════ */
                <>
                    {/* 2B. 4-Column Buyer Procurement Analytics KPI Strip */}
                    <div className="stat-grid" style={{ marginBottom: 0 }}>
                        <div className="stat-card stat-card-blue">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">My RFQs &amp; Reach</span>
                                <span style={{ fontSize: '1.1rem' }}>🎯</span>
                            </div>
                            <span className="stat-val" style={{ color: '#1358eb' }}>
                                {buyer.rfqViewsTotal.toLocaleString('en-IN')}{' '}
                                <small style={{ fontSize: '0.8rem', fontWeight: 750, color: 'var(--muted)' }}>
                                    views
                                </small>
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {buyer.activeRfqsCount} open RFQs ({buyer.totalRfqsCount} total) • {buyer.rfqBookmarksBySellers} supplier saves
                            </span>
                        </div>

                        <div className="stat-card stat-card-accent">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">Sellers Visited RFQs</span>
                                <span style={{ fontSize: '1.1rem' }}>🏭</span>
                            </div>
                            <span className="stat-val" style={{ color: 'hsl(var(--primary))' }}>
                                {buyer.uniqueSellersVisitedCount.toLocaleString('en-IN')}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {buyer.registeredSellersVisitedCount} verified sellers • {buyer.viewsLast7Days} visits (7d) • Avg {formatDwell(buyer.avgDwellSeconds)}
                            </span>
                        </div>

                        <div className="stat-card stat-card-green">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">Quotes Received</span>
                                <span style={{ fontSize: '1.1rem' }}>🔨</span>
                            </div>
                            <span className="stat-val" style={{ color: '#059669' }}>
                                {buyer.incomingBidsCount}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {buyer.shortlistedBidsCount} shortlisted • 🏆 {buyer.awardedRfqsCount} Deal POs awarded
                            </span>
                        </div>

                        <div className="stat-card stat-card-purple">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className="stat-label">Estimated Savings</span>
                                <span style={{ fontSize: '1.1rem' }}>💰</span>
                            </div>
                            <span className="stat-val" style={{ color: '#047857' }}>
                                {buyer.estimatedSavingsInr > 0
                                    ? formatDealMoney(buyer.estimatedSavingsInr, 'INR')
                                    : buyer.awardedSpendInr > 0
                                      ? formatDealMoney(buyer.awardedSpendInr, 'INR')
                                      : `${buyer.activeSupplierChatsCount} Deals`}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                {buyer.estimatedSavingsInr > 0
                                    ? 'Lowest bid vs target budget'
                                    : `${buyer.activeSupplierChatsCount} supplier chats • ❤️ ${buyer.savedItemsCount} saved items`}
                            </span>
                        </div>
                    </div>

                    {/* 3B. 7-Day Supplier Interest Chart + Procurement Funnel */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                            gap: '0.85rem',
                        }}
                    >
                        <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 900 }}>
                                        📊 7-Day Supplier Traffic on Your RFQs
                                    </h3>
                                    <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                        Daily supplier visits across your posted purchase requirements
                                    </span>
                                </div>
                                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--secondary))' }}>
                                    💻 {buyer.deviceBreakdown.desktop} Desktop · 📱 {buyer.deviceBreakdown.mobile} Mobile
                                </span>
                            </div>

                            <DailyTrendChart
                                points={buyer.dailyTrend7d}
                                accentColor="linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%)"
                                emptyHint="Post a Buyer Requirement with clear quantity & target budget to attract daily supplier quotes."
                            />

                            {buyer.topSupplierLocations.length > 0 && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.38rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                                    <span style={{ fontSize: '0.71rem', fontWeight: 800, color: 'var(--muted)' }}>
                                        Visiting Supplier Hubs:
                                    </span>
                                    {buyer.topSupplierLocations.map(loc => (
                                        <span
                                            key={loc.location}
                                            style={{
                                                fontSize: '0.69rem',
                                                fontWeight: 750,
                                                padding: '0.14rem 0.5rem',
                                                borderRadius: '999px',
                                                background: 'hsl(220 85% 50% / 0.1)',
                                                color: 'hsl(var(--secondary))',
                                            }}
                                        >
                                            📍 {loc.location} ({loc.count})
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem' }}>
                            <div>
                                <h3 style={{ margin: '0 0 0.2rem', fontSize: '0.96rem', fontWeight: 900 }}>
                                    🛡️ Buyer Sourcing &amp; Cost-Savings Funnel
                                </h3>
                                <p style={{ margin: '0 0 0.7rem', fontSize: '0.74rem', color: 'var(--muted)' }}>
                                    Your masked-phone procurement pipeline from RFQ post to awarded PO
                                </p>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                    {[
                                        {
                                            label: '1. Buyer Requirements (RFQs) Posted',
                                            val: `${buyer.totalRfqsCount} (${buyer.activeRfqsCount} open)`,
                                            color: '#1358eb',
                                        },
                                        {
                                            label: '2. Total Supplier RFQ Views',
                                            val: buyer.rfqViewsTotal,
                                            color: '#0891b2',
                                        },
                                        {
                                            label: '3. Unique Visiting Sellers',
                                            val: buyer.uniqueSellersVisitedCount,
                                            color: '#ea580c',
                                        },
                                        {
                                            label: '4. Competitive Seller Bids Received',
                                            val: buyer.incomingBidsCount,
                                            color: '#7c3aed',
                                        },
                                        {
                                            label: '5. Shortlisted Chats & Awarded POs',
                                            val: `${buyer.shortlistedBidsCount} shortlisted · ${buyer.awardedRfqsCount} awarded`,
                                            color: '#059669',
                                        },
                                    ].map(row => (
                                        <div
                                            key={row.label}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                padding: '0.42rem 0.68rem',
                                                borderRadius: '9px',
                                                background: 'hsl(var(--bg-surface) / 0.6)',
                                                borderLeft: `3px solid ${row.color}`,
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            <span style={{ fontWeight: 700, color: 'hsl(var(--text-secondary))' }}>
                                                {row.label}
                                            </span>
                                            <strong style={{ color: 'hsl(var(--text-primary))', fontWeight: 900 }}>
                                                {row.val}
                                            </strong>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', paddingTop: '0.3rem', borderTop: '1px solid hsl(var(--border) / 0.7)' }}>
                                <span style={{ color: 'var(--muted)' }}>
                                    Counter-Offers Sent: <strong>{buyer.counterOffersSentCount}</strong> · Samples Requested: <strong>{buyer.sampleRequestsSentCount}</strong>
                                </span>
                                <Link href="/businesses" style={{ fontWeight: 850, color: 'hsl(var(--secondary))', textDecoration: 'none' }}>
                                    Browse Sellers &rarr;
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* 4B. Sellers & Suppliers Who Visited Your Posted Requirements */}
                    <VisitorsFeedPanel mode="buyer" visitors={buyer.recentVisitingSellers} />

                    {/* 5B. My Posted Buyer Requirements + Incoming Seller Quotes & Saved Items */}
                    <div className="dashboard-grid" style={{ marginTop: 0 }}>
                        {/* Left: My Posted Buyer Requirements (RFQs) */}
                        <div className="card" style={{ padding: '1rem 1.1rem', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                    <h2 style={{ fontSize: '1.02rem', fontWeight: 900, margin: 0 }}>
                                        🎯 My Posted Buyer Requirements
                                    </h2>
                                    <span
                                        className="badge"
                                        style={{
                                            fontSize: '0.67rem',
                                            fontWeight: 800,
                                            background: 'hsl(220 85% 50% / 0.12)',
                                            color: 'hsl(var(--secondary))',
                                        }}
                                    >
                                        {buyer.totalRfqsCount} RFQs
                                    </span>
                                </div>
                                <Link
                                    href="/dashboard/user/ads?type=BUYER_REQUIREMENT"
                                    style={{ fontSize: '0.78rem', fontWeight: 800, color: 'hsl(var(--secondary))', textDecoration: 'none' }}
                                >
                                    Manage All RFQs &rarr;
                                </Link>
                            </div>

                            {buyer.rfqs.length === 0 ? (
                                <div
                                    style={{
                                        padding: '2rem 1rem',
                                        textAlign: 'center',
                                        borderRadius: '12px',
                                        background: 'hsl(var(--bg-surface) / 0.5)',
                                        border: '1px dashed hsl(var(--border))',
                                    }}
                                >
                                    <div style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>🎯</div>
                                    <h3 style={{ fontSize: '0.96rem', fontWeight: 850, margin: '0 0 0.25rem' }}>
                                        No Buyer Requirements Posted Yet
                                    </h3>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: '0 0 0.9rem' }}>
                                        Post what you want to buy with masked phone privacy — verified sellers will compete with their lowest price and best delivery timeline.
                                    </p>
                                    <Link
                                        href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                                        className="btn btn-primary btn-sm"
                                        style={{
                                            borderRadius: '999px',
                                            fontWeight: 850,
                                            background: 'hsl(var(--secondary))',
                                            borderColor: 'hsl(var(--secondary))',
                                        }}
                                    >
                                        + Post First Buyer Requirement
                                    </Link>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                                    {buyer.rfqs.slice(0, 6).map(item => (
                                        <ListingRowCard key={item.id} item={item} isRfq={true} />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right: Incoming Seller Bids + Saved Seller Products */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            <div className="card" style={{ padding: '1rem 1.05rem', borderRadius: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                                    <h3 style={{ fontSize: '0.94rem', fontWeight: 900, margin: 0 }}>
                                        🔨 Best Incoming Seller Quotes ({buyer.incomingBidsCount})
                                    </h3>
                                    <Link
                                        href="/dashboard/user/bids"
                                        style={{ fontSize: '0.75rem', fontWeight: 800, color: 'hsl(var(--secondary))', textDecoration: 'none' }}
                                    >
                                        Compare All &rarr;
                                    </Link>
                                </div>

                                {buyer.incomingBids.length === 0 ? (
                                    <div style={{ fontSize: '0.79rem', color: 'var(--muted)', padding: '0.75rem', borderRadius: '10px', background: 'hsl(var(--bg-surface))' }}>
                                        Incoming seller quotes on your RFQs will appear here ranked by lowest unit price.
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.48rem' }}>
                                        {buyer.incomingBids.slice(0, 4).map(bid => (
                                            <div
                                                key={bid.id}
                                                style={{
                                                    padding: '0.62rem 0.75rem',
                                                    borderRadius: '10px',
                                                    border: '1px solid hsl(var(--border))',
                                                    background: 'hsl(var(--bg-surface) / 0.5)',
                                                    fontSize: '0.77rem',
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                                                    <Link
                                                        href={`/seller/${bid.sellerHandle}`}
                                                        style={{ fontWeight: 850, color: 'hsl(var(--text-primary))', textDecoration: 'none' }}
                                                    >
                                                        {bid.sellerName} {bid.sellerGstVerified ? '✓' : ''}
                                                    </Link>
                                                    <strong style={{ color: '#059669', fontWeight: 900 }}>
                                                        {formatDealMoney(bid.unitPrice, bid.currencyCode)}/unit
                                                    </strong>
                                                </div>
                                                <div style={{ color: 'var(--muted)', fontSize: '0.72rem', marginTop: '0.16rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {bid.deliveryDays}d delivery · {bid.rfqTitle}
                                                    </span>
                                                    <Link
                                                        href={`/ads/${bid.rfqSlug || bid.adId}`}
                                                        style={{ fontWeight: 800, color: 'hsl(var(--secondary))', textDecoration: 'none', flexShrink: 0, marginLeft: '0.4rem' }}
                                                    >
                                                        Review &rarr;
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Saved Products & Suppliers */}
                            <div className="card" style={{ padding: '0.95rem 1.05rem', borderRadius: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                                    <h3 style={{ fontSize: '0.92rem', fontWeight: 900, margin: 0 }}>
                                        ❤️ Saved Suppliers &amp; Deals ({buyer.savedItemsCount})
                                    </h3>
                                    <Link
                                        href="/dashboard/user/favorites"
                                        style={{ fontSize: '0.75rem', fontWeight: 800, color: 'hsl(var(--secondary))', textDecoration: 'none' }}
                                    >
                                        View All &rarr;
                                    </Link>
                                </div>

                                {buyer.savedItems.length === 0 ? (
                                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                                        Tap the heart icon on any seller product to shortlist suppliers for direct price negotiation.
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.42rem' }}>
                                        {buyer.savedItems.slice(0, 3).map(s => (
                                            <Link
                                                key={s.id}
                                                href={`/ads/${s.slug || s.adId}`}
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    gap: '0.5rem',
                                                    padding: '0.5rem 0.65rem',
                                                    borderRadius: '9px',
                                                    background: 'hsl(var(--bg-surface) / 0.6)',
                                                    textDecoration: 'none',
                                                    fontSize: '0.77rem',
                                                }}
                                            >
                                                <span style={{ fontWeight: 750, color: 'hsl(var(--text-primary))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {s.title}
                                                </span>
                                                <strong style={{ color: 'hsl(var(--primary))', flexShrink: 0 }}>
                                                    {s.price > 0 ? formatDealMoney(s.price, s.currencyCode) : 'Quote'}
                                                </strong>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
