'use client'

import Link from 'next/link'
import type { AuditLogEntry } from '@/lib/audit-log'

export interface AdminMarketplaceStatsProps {
    totalUsers: number
    newUsers24h: number
    newUsers7d: number
    newUsers30d: number
    totalAds: number
    pendingAdsCount: number
    approvedAdsCount: number
    rejectedAdsCount: number
    expiredAdsCount: number
    reportedAdsCount: number
    featuredAdsCount: number
    dailyPostingCount: number
    weeklyPostingCount: number
    monthlyPostingCount: number
    popularCategories: { category: string; count: number; views: number }[]
    activeLocations: { location: string; count: number }[]
    auditLogs: AuditLogEntry[]
}

export default function AdminMarketplaceStatsCard({
    stats,
    onOpenAuditTab,
}: {
    stats: AdminMarketplaceStatsProps
    onOpenAuditTab?: () => void
}) {
    return (
        <div className="admin-panel" style={{ marginBottom: '1.15rem' }}>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                    marginBottom: '1rem',
                }}
            >
                <div>
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 850, margin: '0 0 0.15rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span>📋</span>
                        <span>Marketplace Inventory &amp; Operations Pulse</span>
                    </h2>
                    <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.79rem', margin: 0 }}>
                        Live ad statuses, seller growth, posting velocity, top categories &amp; 1-click moderation queues
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <Link
                        href="/dashboard/moderator?tab=pending"
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 800, fontSize: '0.75rem', borderRadius: '999px', padding: '0.38rem 0.85rem' }}
                    >
                        ⏳ Approvals ({stats.pendingAdsCount})
                    </Link>
                    <Link
                        href="/dashboard/moderator?tab=duplicates"
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 750, fontSize: '0.75rem', borderRadius: '999px', padding: '0.38rem 0.85rem' }}
                    >
                        🔍 Duplicates
                    </Link>
                    <Link
                        href="/dashboard/moderator?tab=reports"
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 750, fontSize: '0.75rem', borderRadius: '999px', padding: '0.38rem 0.85rem', color: stats.reportedAdsCount > 0 ? 'hsl(var(--danger))' : undefined }}
                    >
                        🚩 Flagged ({stats.reportedAdsCount})
                    </Link>
                    <Link
                        href="/dashboard/admin/users?role=SPAM_RISK"
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 750, fontSize: '0.75rem', borderRadius: '999px', padding: '0.38rem 0.85rem' }}
                    >
                        🚨 Spam Control
                    </Link>
                </div>
            </div>

            {/* 1. Primary Marketplace KPI Grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                }}
            >
                <Link
                    href="/dashboard/admin/users"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.7)',
                        border: '1px solid hsl(var(--border))',
                        textDecoration: 'none',
                        color: 'inherit',
                        transition: 'border-color 0.15s ease',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.73rem', fontWeight: 750, color: 'var(--muted)' }}>Registered Users</span>
                        <span style={{ fontSize: '0.95rem' }}>👥</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 900, margin: '0.2rem 0', color: 'hsl(var(--text-primary))' }}>
                        {stats.totalUsers.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.71rem', color: 'hsl(142 70% 38%)', fontWeight: 700 }}>
                        +{stats.newUsers24h} today • +{stats.newUsers7d} (7d)
                    </div>
                </Link>

                <Link
                    href="/dashboard/moderator?tab=all"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.7)',
                        border: '1px solid hsl(var(--border))',
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.73rem', fontWeight: 750, color: 'var(--muted)' }}>Total Listings</span>
                        <span style={{ fontSize: '0.95rem' }}>📦</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 900, margin: '0.2rem 0', color: 'hsl(var(--text-primary))' }}>
                        {stats.totalAds.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.71rem', color: 'hsl(var(--primary))', fontWeight: 700 }}>
                        +{stats.dailyPostingCount} day • +{stats.weeklyPostingCount} wk • +{stats.monthlyPostingCount} mo
                    </div>
                </Link>

                <Link
                    href="/dashboard/moderator?tab=all&status=ACTIVE"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.7)',
                        border: '1px solid hsl(var(--border))',
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.73rem', fontWeight: 750, color: 'var(--muted)' }}>Live Active Ads</span>
                        <span style={{ fontSize: '0.95rem' }}>🟢</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 900, margin: '0.2rem 0', color: '#10b981' }}>
                        {stats.approvedAdsCount.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.71rem', color: 'var(--muted)', fontWeight: 650 }}>
                        ⭐ {stats.featuredAdsCount} Featured ads
                    </div>
                </Link>

                <Link
                    href="/dashboard/moderator?tab=pending"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '12px',
                        background: stats.pendingAdsCount > 0 ? 'hsl(215 90% 50% / 0.06)' : 'hsl(var(--bg-surface) / 0.7)',
                        border: `1px solid ${stats.pendingAdsCount > 0 ? 'hsl(215 90% 50% / 0.3)' : 'hsl(var(--border))'}`,
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.73rem', fontWeight: 750, color: 'var(--muted)' }}>Pending Queue</span>
                        <span style={{ fontSize: '0.95rem' }}>⏳</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 900, margin: '0.2rem 0', color: '#3b82f6' }}>
                        {stats.pendingAdsCount.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.71rem', color: stats.reportedAdsCount > 0 ? 'hsl(var(--danger))' : 'var(--muted)', fontWeight: 700 }}>
                        🚩 {stats.reportedAdsCount} Reported listings
                    </div>
                </Link>

                <Link
                    href="/dashboard/moderator?tab=all&status=REJECTED"
                    style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.7)',
                        border: '1px solid hsl(var(--border))',
                        textDecoration: 'none',
                        color: 'inherit',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.73rem', fontWeight: 750, color: 'var(--muted)' }}>Expired / Rejected</span>
                        <span style={{ fontSize: '0.95rem' }}>⏰</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 900, margin: '0.2rem 0', color: 'hsl(35 90% 42%)' }}>
                        {stats.expiredAdsCount.toLocaleString('en-IN')} <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--muted)' }}>/ {stats.rejectedAdsCount} rej</span>
                    </div>
                    <div style={{ fontSize: '0.71rem', color: 'var(--muted)', fontWeight: 650 }}>
                        Click to inspect rejected
                    </div>
                </Link>
            </div>

            {/* 2. Most Popular Categories & Most Active Locations */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                    gap: '0.85rem',
                }}
            >
                <div
                    style={{
                        padding: '0.9rem 1rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.6)',
                        border: '1px solid hsl(var(--border))',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.84rem', fontWeight: 850 }}>🔥 Top Categories</h3>
                        <Link href="/dashboard/admin/categories" style={{ fontSize: '0.73rem', fontWeight: 750, color: 'hsl(var(--primary))' }}>
                            Manage &rarr;
                        </Link>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {stats.popularCategories.length === 0 ? (
                            <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>No active category listings yet.</span>
                        ) : (
                            stats.popularCategories.slice(0, 8).map(cat => (
                                <Link
                                    key={cat.category}
                                    href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(cat.category)}`}
                                    style={{
                                        fontSize: '0.73rem',
                                        fontWeight: 700,
                                        padding: '0.22rem 0.6rem',
                                        borderRadius: '999px',
                                        background: 'hsl(var(--bg-card))',
                                        border: '1px solid hsl(var(--border))',
                                        color: 'hsl(var(--text-primary))',
                                        textDecoration: 'none',
                                    }}
                                >
                                    {cat.category} <strong style={{ color: 'hsl(var(--primary))' }}>({cat.count})</strong>
                                </Link>
                            ))
                        )}
                    </div>
                </div>

                <div
                    style={{
                        padding: '0.9rem 1rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface) / 0.6)',
                        border: '1px solid hsl(var(--border))',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <h3 style={{ margin: 0, fontSize: '0.84rem', fontWeight: 850 }}>📍 Top Active Locations</h3>
                        <Link href="/dashboard/admin/categories?section=locations" style={{ fontSize: '0.73rem', fontWeight: 750, color: 'hsl(var(--primary))' }}>
                            All Cities &rarr;
                        </Link>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {stats.activeLocations.length === 0 ? (
                            <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>No location listings yet.</span>
                        ) : (
                            stats.activeLocations.slice(0, 8).map(loc => (
                                <Link
                                    key={loc.location}
                                    href={`/dashboard/moderator?tab=all&q=${encodeURIComponent(loc.location)}`}
                                    style={{
                                        fontSize: '0.73rem',
                                        fontWeight: 700,
                                        padding: '0.22rem 0.6rem',
                                        borderRadius: '999px',
                                        background: 'hsl(var(--bg-card))',
                                        border: '1px solid hsl(var(--border))',
                                        color: 'hsl(var(--text-primary))',
                                        textDecoration: 'none',
                                    }}
                                >
                                    📍 {loc.location} <strong style={{ color: 'hsl(var(--primary))' }}>({loc.count})</strong>
                                </Link>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* 3. Recent Audit Trail Preview */}
            {stats.auditLogs.length > 0 && (
                <div
                    style={{
                        marginTop: '0.85rem',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid hsl(var(--border))',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        fontSize: '0.76rem',
                    }}
                >
                    <div style={{ color: 'var(--muted)', minWidth: 0, flex: 1 }}>
                        <strong>📜 Latest Staff Action:</strong> {stats.auditLogs[0].actorName} ({stats.auditLogs[0].actorRole}) —{' '}
                        <span style={{ color: 'hsl(var(--text-primary))', fontWeight: 600 }}>{stats.auditLogs[0].details}</span>
                    </div>
                    {onOpenAuditTab && (
                        <button
                            type="button"
                            onClick={onOpenAuditTab}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'hsl(var(--primary))',
                                fontWeight: 800,
                                fontSize: '0.76rem',
                                cursor: 'pointer',
                                padding: 0,
                                flexShrink: 0,
                            }}
                        >
                            Full Audit Trail ({stats.auditLogs.length}) &rarr;
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
