import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import { moderateAd, toggleAutoApprove } from '@/app/actions/admin'
import { dismissReports, deleteAd, setAdStatusByStaff, toggleAdFeature, permanentDeleteAd, renewAd } from '@/app/actions/ad'
import { parseImages, adHasRealImage } from '@/lib/image-helper'
import { isAdExpired, detectDuplicateAdPairs, DuplicateAdPair } from '@/lib/ad-quality'
import { cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'
import {
    getAdOriginMetaMap,
    getAdPrivacySettingsMap,
    formatOriginSummary,
} from '@/lib/privacy-origin'
import { getAdAiReviewNotesMap } from '@/lib/ai-moderation'
import { getOrSetCache } from '@/lib/redis'
import AdminQuickNav from '@/components/admin/admin-quick-nav'
import ConfirmSubmitButton from '@/components/admin/confirm-submit-button'
import RejectAdButton from '@/components/admin/reject-ad-button'
import AdminAiImageButton from '@/components/admin/admin-ai-image-button'
import { getAdRejectionReasonsMap } from '@/lib/admin-notifications'
import Link from 'next/link'
import { formatPrice } from '@/lib/formatters'

export const dynamic = 'force-dynamic'

export default async function ModeratorDashboard({
    searchParams,
}: {
    searchParams: Promise<{
        tab?: string
        status?: string
        q?: string
        userId?: string
        page?: string
        error?: string
        success?: string
    }>
}) {
    const session = await getSession().catch(() => null)
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        redirect('/dashboard/user')
    }
    const isAdmin = session.role === 'ADMIN'

    const {
        tab: rawTab,
        status = 'ALL',
        q = '',
        userId = '',
        page: rawPage = '1',
        error,
        success,
    } = await searchParams
    const tab = rawTab || ((status && status !== 'ALL') || q.trim() || userId.trim() ? 'all' : 'pending')
    const currentPage = Math.max(1, parseInt(rawPage, 10) || 1)
    const pageSize = 25

    let pendingAds: any[] = []
    let reportedAds: any[] = []
    let managedAds: any[] = []
    let duplicatePairs: DuplicateAdPair[] = []
    let filteredUser: { id: string; name: string | null; email: string; role: string; emailVerified: boolean; phone: string | null } | null = null
    let totalManagedCount = 0
    let pendingTotalCount = 0
    let reportedTotalCount = 0
    let isAutoApprove = false
    let isAiAutoApprove = false
    let statusCounts: Record<string, number> = {
        ALL: 0,
        ACTIVE: 0,
        UNPUBLISHED: 0,
        PENDING: 0,
        EXPIRED: 0,
        SOLD: 0,
        REJECTED: 0,
        TRASHED: 0,
    }

    const searchQuery = q.trim()
    const targetUserId = userId.trim()
    const whereAll: any = {}

    if (targetUserId) {
        whereAll.userId = targetUserId
    }

    if (status && status !== 'ALL') {
        if (status === 'FEATURED') {
            whereAll.isFeatured = true
            whereAll.status = { not: 'TRASHED' }
        } else {
            whereAll.status = status
        }
    }

    if (searchQuery) {
        const searchOr = [
            { title: { contains: searchQuery, mode: 'insensitive' as const } },
            { category: { contains: searchQuery, mode: 'insensitive' as const } },
            { city: { contains: searchQuery, mode: 'insensitive' as const } },
            { state: { contains: searchQuery, mode: 'insensitive' as const } },
            { id: { contains: searchQuery, mode: 'insensitive' as const } },
            { user: { name: { contains: searchQuery, mode: 'insensitive' as const } } },
            { user: { email: { contains: searchQuery, mode: 'insensitive' as const } } },
        ]
        if (whereAll.OR) {
            whereAll.AND = [{ OR: whereAll.OR }, { OR: searchOr }]
            delete whereAll.OR
        } else {
            whereAll.OR = searchOr
        }
    }

    try {
        const [
            pendingData,
            reportedData,
            reportedCountOnly,
            settingsRows,
            allAdsData,
            allAdsCount,
            groupedStatuses,
            expiredComputedCount,
            dupPairsCached,
            targetUserData,
        ] = await Promise.all([
            tab === 'pending'
                ? prisma.ad.findMany({
                      where: { status: 'PENDING' },
                      include: { user: { select: { id: true, name: true, email: true, phone: true, emailVerified: true, role: true } } },
                      orderBy: { createdAt: 'desc' },
                      take: 100,
                  })
                : Promise.resolve([]),
            tab === 'reports'
                ? prisma.ad.findMany({
                      where: { reports: { some: {} } },
                      include: {
                          reports: {
                              include: { user: { select: { name: true, email: true } } },
                              orderBy: { createdAt: 'desc' },
                          },
                          user: { select: { id: true, name: true, email: true, phone: true, emailVerified: true, role: true } },
                      },
                      orderBy: { createdAt: 'desc' },
                      take: 100,
                  })
                : Promise.resolve([]),
            prisma.ad.count({ where: { reports: { some: {} } } }),
            prisma.systemSetting
                .findMany({ where: { key: { in: ['ads_auto_approve', 'ai_auto_approve_enabled'] } } })
                .catch(() => []),
            tab === 'all'
                ? prisma.ad.findMany({
                      where: whereAll,
                      include: { user: { select: { id: true, name: true, email: true, phone: true, emailVerified: true, role: true } } },
                      orderBy: { createdAt: 'desc' },
                      skip: (currentPage - 1) * pageSize,
                      take: pageSize,
                  })
                : Promise.resolve([]),
            tab === 'all' ? prisma.ad.count({ where: whereAll }) : Promise.resolve(0),
            prisma.ad.groupBy({
                by: ['status'],
                where: targetUserId ? { userId: targetUserId } : undefined,
                _count: { _all: true },
            }),
            prisma.ad.count({
                where: {
                    ...(targetUserId ? { userId: targetUserId } : {}),
                    status: 'EXPIRED',
                },
            }),
            tab === 'duplicates'
                ? getOrSetCache<DuplicateAdPair[]>('admin:dup-pairs', 45, async () => {
                      const recentAdsForDupScan = await prisma.ad.findMany({
                          where: { status: { in: ['ACTIVE', 'PENDING', 'UNPUBLISHED'] } },
                          orderBy: { createdAt: 'desc' },
                          take: 180,
                          select: {
                              id: true,
                        title: true,
                        description: true,
                        category: true,
                        city: true,
                        status: true,
                        images: true,
                        userId: true,
                        slug: true,
                        price: true,
                        createdAt: true,
                        user: { select: { id: true, name: true, email: true, emailVerified: true, role: true } },
                    },
                })
                return detectDuplicateAdPairs(recentAdsForDupScan || [])
            })
                : Promise.resolve([] as DuplicateAdPair[]),
            targetUserId
                ? prisma.user.findUnique({
                      where: { id: targetUserId },
                      select: { id: true, name: true, email: true, role: true, emailVerified: true, phone: true },
                  })
                : Promise.resolve(null),
        ])

        pendingAds = pendingData || []
        reportedAds = reportedData || []
        managedAds = allAdsData || []
        const sMap = new Map((settingsRows || []).map(r => [r.key, r.value]))
        isAutoApprove = sMap.get('ads_auto_approve') === 'true'
        isAiAutoApprove = sMap.get('ai_auto_approve_enabled') === 'true'
        duplicatePairs = dupPairsCached || []
        filteredUser = targetUserData || null

        let totalAll = 0
        for (const item of groupedStatuses || []) {
            statusCounts[item.status] = item._count._all
            totalAll += item._count._all
        }
        statusCounts.ALL = totalAll
        statusCounts.EXPIRED = expiredComputedCount || 0
        totalManagedCount = tab === 'all' ? (allAdsCount || 0) : totalAll
        pendingTotalCount = tab === 'pending' ? pendingAds.length : (statusCounts.PENDING || 0)
        reportedTotalCount = tab === 'reports' ? reportedAds.length : (reportedCountOnly || 0)
    } catch (err) {
        console.error('Error fetching moderator data in ModeratorDashboard:', err)
    }

    const duplicateAdIdMap = new Map<string, DuplicateAdPair>()
    for (const pair of duplicatePairs) {
        duplicateAdIdMap.set(pair.duplicateAd.id, pair)
    }

    const visibleAdIds = Array.from(
        new Set([
            ...managedAds.map(a => a.id),
            ...pendingAds.map(a => a.id),
            ...reportedAds.map(a => a.id),
        ])
    )
    const visibleUserIds = Array.from(
        new Set([
            ...managedAds.map(a => a.userId),
            ...pendingAds.map(a => a.userId),
            ...reportedAds.map(a => a.userId),
            ...(filteredUser ? [filteredUser.id] : []),
        ].filter(Boolean))
    )
    const [adOriginMap, adPrivacyMap, adAiNotesMap, adRejectionMap, phoneVerifyRows] = await Promise.all([
        getAdOriginMetaMap(visibleAdIds),
        getAdPrivacySettingsMap(visibleAdIds),
        getAdAiReviewNotesMap(visibleAdIds),
        getAdRejectionReasonsMap(visibleAdIds),
        visibleUserIds.length > 0
            ? prisma.systemSetting
                  .findMany({
                      where: {
                          key: { in: visibleUserIds.map(uid => `user_phone_verified_${uid}`) },
                      },
                  })
                  .catch(() => [])
            : Promise.resolve([]),
    ])
    const phoneVerifiedUserSet = new Set<string>()
    for (const row of phoneVerifyRows) {
        try {
            const parsed = JSON.parse(row.value)
            if (parsed?.verified) {
                phoneVerifiedUserSet.add(row.key.replace('user_phone_verified_', ''))
            }
        } catch {
            // ignore
        }
    }

    const renderSellerVerifiedBadge = (u?: {
        id?: string
        emailVerified?: boolean | null
        role?: string | null
    } | null) => {
        const isEmailOk = Boolean(u?.emailVerified || u?.role === 'ADMIN' || u?.role === 'MODERATOR')
        const isPhoneOk = Boolean(u?.id && phoneVerifiedUserSet.has(u.id))
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem', flexWrap: 'wrap' }}>
                <span
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.22rem',
                        fontSize: '0.67rem',
                        fontWeight: 850,
                        padding: '0.12rem 0.5rem',
                        borderRadius: '999px',
                        background: isEmailOk ? 'hsl(142 70% 45% / 0.15)' : 'hsl(0 84% 60% / 0.13)',
                        color: isEmailOk ? 'hsl(142 75% 27%)' : 'hsl(var(--danger))',
                        border: `1px solid ${isEmailOk ? 'hsl(142 70% 45% / 0.35)' : 'hsl(0 84% 60% / 0.3)'}`,
                    }}
                    title={
                        isEmailOk
                            ? 'Seller has verified their email address'
                            : 'Seller has NOT verified their email address yet'
                    }
                >
                    {isEmailOk ? '✅ Verified User' : '⚠️ Unverified Email'}
                </span>
                {isPhoneOk && (
                    <span
                        style={{
                            fontSize: '0.65rem',
                            fontWeight: 800,
                            padding: '0.11rem 0.45rem',
                            borderRadius: '999px',
                            background: 'hsl(215 90% 50% / 0.13)',
                            color: '#1d4ed8',
                        }}
                        title="Mobile number verified via SMS OTP"
                    >
                        📱 SMS Verified
                    </span>
                )}
            </span>
        )
    }

    const totalPages = Math.max(1, Math.ceil(totalManagedCount / pageSize))
    const userParamStr = targetUserId ? `&userId=${encodeURIComponent(targetUserId)}` : ''

    const getStatusBadgeStyle = (st: string) => {
        switch (st) {
            case 'ACTIVE':
                return { bg: 'hsl(140 70% 45% / 0.14)', color: 'hsl(140 70% 35%)', label: '🟢 Published (Active)' }
            case 'UNPUBLISHED':
                return { bg: 'hsl(38 92% 50% / 0.16)', color: 'hsl(35 90% 38%)', label: '⏸️ Unpublished' }
            case 'PENDING':
                return { bg: 'hsl(215 90% 50% / 0.14)', color: '#3b82f6', label: '⏳ Pending Review' }
            case 'EXPIRED':
                return { bg: 'hsl(38 92% 50% / 0.16)', color: 'hsl(35 90% 35%)', label: '⏰ Expired' }
            case 'SOLD':
                return { bg: 'hsl(270 75% 55% / 0.14)', color: '#8b5cf6', label: '🤝 Sold' }
            case 'REJECTED':
                return { bg: 'hsl(0 80% 55% / 0.14)', color: 'hsl(var(--danger))', label: '❌ Rejected' }
            case 'TRASHED':
                return { bg: 'hsl(0 80% 55% / 0.14)', color: 'hsl(var(--danger))', label: '🗑️ Trashed' }
            default:
                return { bg: 'hsl(var(--bg-surface))', color: 'var(--text-secondary)', label: st }
        }
    }

    return (
        <div className="animate-slide-up admin-page-stack">
            {isAdmin && (
                <AdminQuickNav
                    pendingAdsCount={pendingTotalCount}
                    trashedAdsCount={statusCounts.TRASHED || 0}
                />
            )}
            {/* Executive Moderation Header & Auto-Approve Toggle */}
            <div className="admin-exec-header">
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.18rem 0.62rem',
                                borderRadius: '999px',
                                background: 'hsl(var(--primary) / 0.14)',
                                color: 'hsl(var(--primary))',
                                fontSize: '0.71rem',
                                fontWeight: 850
                            }}>
                                <span>🛡️</span>
                                <span>{isAdmin ? 'Admin Moderation Suite' : 'Moderator Operations'}</span>
                            </span>

                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: '0.18rem 0.62rem',
                                borderRadius: '999px',
                                background: isAiAutoApprove
                                    ? 'hsl(265 80% 55% / 0.14)'
                                    : isAutoApprove
                                    ? 'hsl(142 70% 45% / 0.14)'
                                    : 'hsl(215 90% 50% / 0.14)',
                                color: isAiAutoApprove
                                    ? '#7c3aed'
                                    : isAutoApprove
                                    ? 'hsl(142 72% 30%)'
                                    : '#2563eb',
                                fontSize: '0.71rem',
                                fontWeight: 800
                            }}>
                                {isAiAutoApprove
                                    ? '🤖 AI Auto-Approve Active'
                                    : isAutoApprove
                                    ? '🟢 Auto-Approve Active'
                                    : '⏳ Manual Review Active'}
                            </span>
                        </div>

                        <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.7rem)', fontWeight: 900, margin: '0 0 0.18rem 0', letterSpacing: '-0.025em' }}>
                            All Ads, Approvals &amp; Duplicate Control
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.81rem', margin: 0 }}>
                            Inspect every listing across the marketplace, verify uploaded photos, resolve duplicates &amp; manage seller portfolios
                        </p>
                    </div>

                    <form action={toggleAutoApprove} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input type="hidden" name="enabled" value={isAutoApprove ? 'false' : 'true'} />
                        <button
                            type="submit"
                            className={`btn btn-sm ${isAutoApprove ? 'btn-secondary' : 'btn-primary'}`}
                            style={{ fontWeight: 800, fontSize: '0.78rem', borderRadius: '999px', padding: '0.45rem 0.95rem' }}
                        >
                            {isAutoApprove ? '🛡️ Switch to Manual Review' : '⚡ Switch to Auto-Approve'}
                        </button>
                    </form>
                </div>
            </div>

            {/* 5-KPI Moderation Pulse Strip */}
            <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
                <Link href="/dashboard/moderator?tab=all" className="admin-kpi-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">📋 Total Listings</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--text-primary))' }}>{statusCounts.ALL.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">{statusCounts.UNPUBLISHED || 0} paused • {statusCounts.SOLD || 0} sold</span>
                </Link>

                <Link href="/dashboard/moderator?tab=all&status=ACTIVE" className="admin-kpi-card kpi-green" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🟢 Published Live</span>
                    <span className="stat-val" style={{ color: 'hsl(142 70% 38%)' }}>{(statusCounts.ACTIVE || 0).toLocaleString('en-IN')}</span>
                    <span className="stat-sub">Visible across public catalog</span>
                </Link>

                <Link href="/dashboard/moderator?tab=pending" className="admin-kpi-card kpi-blue" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">📥 Approvals Queue</span>
                    <span className="stat-val" style={{ color: '#2563eb' }}>{pendingTotalCount.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">{pendingTotalCount === 0 ? 'Queue clear' : 'Awaiting staff review'}</span>
                </Link>

                <Link href="/dashboard/moderator?tab=duplicates" className="admin-kpi-card kpi-amber" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🔍 Duplicate Pairs</span>
                    <span className="stat-val" style={{ color: 'hsl(30 90% 40%)' }}>{duplicatePairs.length.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">Title, text &amp; photo scanner</span>
                </Link>

                <Link href="/dashboard/moderator?tab=reports" className="admin-kpi-card kpi-red" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🚩 Flagged Ads</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--danger))' }}>{reportedTotalCount.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">{statusCounts.REJECTED || 0} rejected • {statusCounts.TRASHED || 0} trashed</span>
                </Link>
            </div>

            {/* Alerts */}
            {error && (
                <div style={{ padding: '0.85rem 1.15rem', background: 'hsl(var(--danger) / 0.1)', color: 'hsl(var(--danger))', border: '1px solid hsl(var(--danger) / 0.25)', borderRadius: '12px', marginBottom: '1.15rem', fontWeight: 700, fontSize: '0.86rem' }}>
                    ⚠️ {error}
                </div>
            )}
            {success && (
                <div style={{ padding: '0.85rem 1.15rem', background: 'hsl(var(--success) / 0.1)', color: 'hsl(var(--success))', border: '1px solid hsl(var(--success) / 0.25)', borderRadius: '12px', marginBottom: '1.15rem', fontWeight: 700, fontSize: '0.86rem' }}>
                    ✓ {success}
                </div>
            )}

            {/* Specific User Filter Banner (When viewing all ads of a specific user) */}
            {filteredUser && (
                <div
                    className="card"
                    style={{
                        padding: '1rem 1.25rem',
                        marginBottom: '1.15rem',
                        borderRadius: '14px',
                        border: '1.5px solid hsl(var(--primary) / 0.4)',
                        background: 'linear-gradient(135deg, hsl(var(--primary) / 0.08) 0%, hsl(var(--bg-card)) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                    }}
                >
                    <div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 850, color: 'hsl(var(--text-primary))', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span>👤 Viewing All Advertisements by {filteredUser.name || 'User'} ({filteredUser.email})</span>
                            {renderSellerVerifiedBadge(filteredUser)}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                            Role: <strong>{filteredUser.role}</strong> • Total Listings: <strong>{statusCounts.ALL}</strong> ({statusCounts.ACTIVE || 0} Active, {statusCounts.PENDING || 0} Pending, {statusCounts.UNPUBLISHED || 0} Unpublished)
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Link
                            href={`/dashboard/admin/users?inspectUser=${filteredUser.id}`}
                            className="btn btn-secondary btn-sm"
                            style={{ fontWeight: 750, fontSize: '0.78rem', borderRadius: '999px' }}
                        >
                            👥 View in User Directory
                        </Link>
                        <Link
                            href="/dashboard/moderator?tab=all"
                            className="btn btn-primary btn-sm"
                            style={{ fontWeight: 800, fontSize: '0.78rem', borderRadius: '999px' }}
                        >
                            ✕ Show All Users&apos; Ads
                        </Link>
                    </div>
                </div>
            )}

            {/* Main Mode Tabs (Scrollable on Mobile) */}
            <div className="tabs-row" style={{ width: '100%', marginBottom: 0 }}>
                <Link
                    href="/dashboard/moderator?tab=pending"
                    className={`tab-btn ${tab === 'pending' ? 'tab-btn-active' : ''}`}
                >
                    <span>📥</span>
                    <span>Pending Approvals</span>
                    <span className="badge badge-primary" style={{ fontSize: '0.68rem', padding: '0.1rem 0.45rem' }}>{pendingTotalCount}</span>
                </Link>
                <Link
                    href={`/dashboard/moderator?tab=all${userParamStr}`}
                    className={`tab-btn ${tab === 'all' ? 'tab-btn-active' : ''}`}
                >
                    <span>📋</span>
                    <span>All Posted Ads</span>
                    <span className="badge badge-primary" style={{ fontSize: '0.68rem', padding: '0.1rem 0.45rem' }}>{statusCounts.ALL}</span>
                </Link>
                <Link
                    href="/dashboard/moderator?tab=duplicates"
                    className={`tab-btn ${tab === 'duplicates' ? 'tab-btn-active' : ''}`}
                >
                    <span>🔍</span>
                    <span>Duplicate Ads</span>
                    <span
                        className="badge"
                        style={{
                            fontSize: '0.68rem',
                            padding: '0.1rem 0.45rem',
                            background: duplicatePairs.length > 0 ? 'hsl(38 92% 50% / 0.2)' : 'hsl(var(--bg-surface))',
                            color: duplicatePairs.length > 0 ? 'hsl(28 90% 34%)' : 'var(--muted)',
                        }}
                    >
                        {duplicatePairs.length}
                    </span>
                </Link>
                <Link
                    href="/dashboard/moderator?tab=reports"
                    className={`tab-btn ${tab === 'reports' ? 'tab-btn-active' : ''}`}
                >
                    <span>🚩</span>
                    <span>Flagged Listings</span>
                    <span className="badge" style={{ fontSize: '0.68rem', padding: '0.1rem 0.45rem', background: 'hsl(var(--danger) / 0.15)', color: 'hsl(var(--danger))' }}>{reportedTotalCount}</span>
                </Link>
            </div>

            {/* ══════════════════════════════════════════════════════════════
               TAB 1: ALL POSTED ADS MANAGER
               ══════════════════════════════════════════════════════════════ */}
            {tab === 'all' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Search & Status Filter Bar */}
                    <div className="admin-panel" style={{ padding: '0.95rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <form action="/dashboard/moderator" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <input type="hidden" name="tab" value="all" />
                            <input type="hidden" name="status" value={status} />
                            {targetUserId && <input type="hidden" name="userId" value={targetUserId} />}
                            <input
                                type="text"
                                name="q"
                                defaultValue={searchQuery}
                                placeholder="Search by ad title, seller name, email, city, category, or ID..."
                                className="mai-input"
                                style={{ flex: '1 1 220px', padding: '0.6rem 0.9rem' }}
                            />
                            <button type="submit" className="btn btn-primary btn-sm" style={{ fontWeight: 800, padding: '0.6rem 1.15rem' }}>
                                Search Ads
                            </button>
                            {(searchQuery || status !== 'ALL' || targetUserId) && (
                                <Link href="/dashboard/moderator?tab=all" className="btn btn-secondary btn-sm" style={{ fontWeight: 700, padding: '0.6rem 0.95rem' }}>
                                    Reset
                                </Link>
                            )}
                        </form>

                        {/* Status Filter Pills */}
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {[
                                { key: 'ALL', label: `All (${statusCounts.ALL})` },
                                { key: 'ACTIVE', label: `🟢 Published (${statusCounts.ACTIVE || 0})` },
                                { key: 'PENDING', label: `⏳ Pending (${statusCounts.PENDING || 0})` },
                                { key: 'EXPIRED', label: `⏰ Expired (${statusCounts.EXPIRED || 0})` },
                                { key: 'UNPUBLISHED', label: `⏸️ Unpublished (${statusCounts.UNPUBLISHED || 0})` },
                                { key: 'SOLD', label: `🤝 Sold (${statusCounts.SOLD || 0})` },
                                { key: 'REJECTED', label: `❌ Rejected (${statusCounts.REJECTED || 0})` },
                                { key: 'FEATURED', label: `⭐ Featured` },
                                { key: 'TRASHED', label: `🗑️ Trashed (${statusCounts.TRASHED || 0})` },
                            ].map(f => {
                                const active = status === f.key
                                return (
                                    <Link
                                        key={f.key}
                                        href={`/dashboard/moderator?tab=all&status=${f.key}${userParamStr}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`}
                                        style={{
                                            padding: '0.35rem 0.75rem',
                                            borderRadius: '9999px',
                                            fontSize: '0.76rem',
                                            fontWeight: 750,
                                            textDecoration: 'none',
                                            background: active ? 'hsl(var(--primary))' : 'hsl(var(--bg-surface))',
                                            color: active ? '#ffffff' : 'hsl(var(--text-secondary))',
                                            border: `1px solid ${active ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                                        }}
                                    >
                                        {f.label}
                                    </Link>
                                )
                            })}
                        </div>
                    </div>

                    {/* Listings Count Summary */}
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 600 }}>
                        Showing <strong>{managedAds.length}</strong> of <strong>{totalManagedCount}</strong> listings
                    </div>

                    {managedAds.length === 0 ? (
                        <div className="card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--muted)' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'hsl(var(--text-primary))', marginBottom: '0.35rem' }}>
                                No listings match your filter
                            </h3>
                            <p style={{ fontSize: '0.86rem', margin: 0 }}>Try clearing the search query or switching the status tab above.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {managedAds.map(ad => {
                                const images = parseImages(ad.images)
                                const image = images[0]
                                const expired = isAdExpired(ad)
                                const effectiveStatus = expired && ad.status === 'ACTIVE' ? 'EXPIRED' : ad.status
                                const badgeInfo = getStatusBadgeStyle(effectiveStatus)
                                const dupPair = duplicateAdIdMap.get(ad.id)
                                const originMeta = adOriginMap.get(ad.id)
                                const adPrivacy = adPrivacyMap.get(ad.id)
                                const isPrivateAd = Boolean(
                                    adPrivacy &&
                                    (adPrivacy.phoneMode === 'HIDE' || adPrivacy.hideName || adPrivacy.hideSellerProfile)
                                )

                                return (
                                    <div
                                        key={ad.id}
                                        className="admin-panel"
                                        style={{
                                            padding: '1rem 1.15rem',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.8rem',
                                            border: dupPair ? '1.5px solid hsl(38 92% 48% / 0.55)' : undefined,
                                        }}
                                    >
                                        {/* Top Row: Thumbnail, Title, Seller & Price */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.85rem', flexWrap: 'wrap' }}>
                                            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', minWidth: 0, flex: '1 1 250px' }}>
                                                <div style={{ width: '64px', height: '64px', borderRadius: '10px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    {image ? (
                                                        <img src={image} alt={ad.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    ) : (
                                                        <span>📷</span>
                                                    )}
                                                </div>

                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                                                        <span style={{
                                                            fontSize: '0.68rem',
                                                            fontWeight: 800,
                                                            padding: '0.14rem 0.5rem',
                                                            borderRadius: '9999px',
                                                            background: badgeInfo.bg,
                                                            color: badgeInfo.color
                                                        }}>
                                                            {badgeInfo.label}
                                                        </span>
                                                        <span className="badge badge-secondary" style={{ fontSize: '0.66rem', padding: '0.12rem 0.45rem' }}>
                                                            {ad.category}
                                                        </span>
                                                        {ad.isFeatured && (
                                                            <span className="badge badge-featured" style={{ fontSize: '0.66rem', padding: '0.12rem 0.45rem' }}>
                                                                ⭐ Featured
                                                            </span>
                                                        )}
                                                        {isPrivateAd && (
                                                            <span
                                                                className="badge"
                                                                style={{
                                                                    fontSize: '0.66rem',
                                                                    fontWeight: 800,
                                                                    padding: '0.12rem 0.48rem',
                                                                    borderRadius: '999px',
                                                                    background: 'hsl(258 80% 55% / 0.14)',
                                                                    color: '#7c3aed',
                                                                }}
                                                                title="Seller hid phone, name, or profile publicly on this ad"
                                                            >
                                                                🔒 Private Ad
                                                            </span>
                                                        )}
                                                        {dupPair && (
                                                            <Link
                                                                href="/dashboard/moderator?tab=duplicates"
                                                                style={{
                                                                    fontSize: '0.66rem',
                                                                    fontWeight: 800,
                                                                    padding: '0.12rem 0.5rem',
                                                                    borderRadius: '999px',
                                                                    background: 'hsl(38 92% 50% / 0.18)',
                                                                    color: 'hsl(25 90% 32%)',
                                                                    textDecoration: 'none',
                                                                }}
                                                            >
                                                                ⚠️ Duplicate ({dupPair.reason})
                                                            </Link>
                                                        )}
                                                    </div>

                                                    <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: '0 0 0.2rem 0', lineHeight: 1.35, wordBreak: 'break-word' }}>
                                                        <Link href={`/ads/${ad.slug || ad.id}`} target="_blank" style={{ color: 'hsl(var(--text-primary))', textDecoration: 'none' }}>
                                                            {ad.title}
                                                        </Link>
                                                    </h3>

                                                    <div style={{ fontSize: '0.76rem', color: 'var(--muted)', display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                                        <span>
                                                            Seller:{' '}
                                                            <Link
                                                                href={`/dashboard/moderator?tab=all&userId=${ad.userId}`}
                                                                style={{ color: 'hsl(var(--primary))', fontWeight: 800, textDecoration: 'underline' }}
                                                                title="Click to see all ads posted by this seller"
                                                            >
                                                                {ad.user?.name || 'User'} ({ad.user?.email})
                                                            </Link>
                                                        </span>
                                                        {renderSellerVerifiedBadge(ad.user)}
                                                        <span>•</span>
                                                        <span>📍 {ad.city || ad.state || ad.location || 'India'}</span>
                                                        <span>•</span>
                                                        <span>📅 {new Date(ad.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                        {isAdmin && (
                                                            <>
                                                                <span>•</span>
                                                                <span>👁️ {(ad.views || 0).toLocaleString('en-IN')} views</span>
                                                            </>
                                                        )}
                                                    </div>

                                                    {originMeta && (
                                                        <div
                                                            style={{
                                                                marginTop: '0.32rem',
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                flexWrap: 'wrap',
                                                                gap: '0.35rem',
                                                                fontSize: '0.71rem',
                                                                fontWeight: 700,
                                                                padding: '0.2rem 0.55rem',
                                                                borderRadius: '8px',
                                                                background: 'hsl(215 90% 50% / 0.08)',
                                                                border: '1px solid hsl(215 90% 50% / 0.22)',
                                                                color: 'hsl(215 70% 38%)',
                                                            }}
                                                        >
                                                            <span>🌐 Posted From:</span>
                                                            <span>{formatOriginSummary(originMeta)}</span>
                                                            {(originMeta.baseCity || originMeta.baseState) && (
                                                                <span>
                                                                    • Base: {[originMeta.baseCity, originMeta.baseState].filter(Boolean).join(', ')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}

                                                    {ad.status === 'REJECTED' && adRejectionMap.get(ad.id) && (
                                                        <div
                                                            style={{
                                                                marginTop: '0.36rem',
                                                                padding: '0.32rem 0.62rem',
                                                                borderRadius: '8px',
                                                                background: 'hsl(var(--danger) / 0.08)',
                                                                border: '1px solid hsl(var(--danger) / 0.25)',
                                                                color: 'hsl(var(--danger))',
                                                                fontSize: '0.73rem',
                                                                fontWeight: 700,
                                                                lineHeight: 1.4,
                                                            }}
                                                        >
                                                            ❌ Rejected ({adRejectionMap.get(ad.id)?.label}): {adRejectionMap.get(ad.id)?.message}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'hsl(var(--primary))', whiteSpace: 'nowrap' }}>
                                                {formatPrice(ad.price)}
                                            </div>
                                        </div>

                                        {/* Bottom Row: Full Management Actions Bar */}
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'flex-start',
                                            flexWrap: 'wrap',
                                            gap: '0.38rem',
                                            paddingTop: '0.65rem',
                                            borderTop: '1px solid hsl(var(--border) / 0.65)'
                                        }}>
                                                <Link
                                                    href={`/ads/${ad.slug || ad.id}`}
                                                    target="_blank"
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ padding: '0.35rem 0.68rem', fontSize: '0.76rem', fontWeight: 700 }}
                                                >
                                                    🔗 View
                                                </Link>

                                                <Link
                                                    href={`/dashboard/user/ads/${ad.id}/edit`}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ padding: '0.35rem 0.68rem', fontSize: '0.76rem', fontWeight: 750 }}
                                                >
                                                    ✏️ Edit
                                                </Link>

                                                {!targetUserId && (
                                                    <Link
                                                        href={`/dashboard/moderator?tab=all&userId=${ad.userId}`}
                                                        className="btn btn-secondary btn-sm"
                                                        style={{ padding: '0.35rem 0.68rem', fontSize: '0.76rem', fontWeight: 750 }}
                                                        title="See all ads posted by this seller"
                                                    >
                                                        👤 All Seller Ads
                                                    </Link>
                                                )}

                                                {ad.status === 'ACTIVE' ? (
                                                    <form action={setAdStatusByStaff.bind(null, ad.id, 'UNPUBLISHED')}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-secondary btn-sm"
                                                            style={{
                                                                padding: '0.35rem 0.72rem',
                                                                fontSize: '0.76rem',
                                                                fontWeight: 750,
                                                                color: 'hsl(35 90% 38%)',
                                                                borderColor: 'hsl(38 92% 50% / 0.4)'
                                                            }}
                                                        >
                                                            ⏸️ Unpublish
                                                        </button>
                                                    </form>
                                                ) : (
                                                    <form action={setAdStatusByStaff.bind(null, ad.id, 'ACTIVE')}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-primary btn-sm"
                                                            style={{
                                                                padding: '0.35rem 0.75rem',
                                                                fontSize: '0.76rem',
                                                                fontWeight: 800,
                                                                background: 'hsl(140 70% 38%)',
                                                                border: 'none'
                                                            }}
                                                        >
                                                            ▶️ {ad.status === 'PENDING' ? 'Approve & Publish' : 'Republish Live'}
                                                        </button>
                                                    </form>
                                                )}

                                                {isAdmin && !adHasRealImage(ad.images) && ad.status !== 'TRASHED' && (
                                                    <AdminAiImageButton
                                                        adId={ad.id}
                                                        adTitle={ad.title}
                                                        compact
                                                    />
                                                )}

                                                {ad.status !== 'REJECTED' && ad.status !== 'TRASHED' && (
                                                    <RejectAdButton
                                                        adId={ad.id}
                                                        adTitle={ad.title}
                                                        defaultReasonCode={images.length === 0 ? 'ADD_IMAGE' : 'BAD_TEXT'}
                                                        compact
                                                    />
                                                )}

                                                {ad.status !== 'TRASHED' && (
                                                    <form action={toggleAdFeature.bind(null, ad.id)}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-secondary btn-sm"
                                                            style={{
                                                                padding: '0.35rem 0.68rem',
                                                                fontSize: '0.76rem',
                                                                fontWeight: 750,
                                                                color: ad.isFeatured ? 'hsl(var(--primary))' : 'inherit',
                                                                borderColor: ad.isFeatured ? 'hsl(var(--primary) / 0.45)' : undefined
                                                            }}
                                                        >
                                                            {ad.isFeatured ? '⭐ Unfeature' : '☆ Feature'}
                                                        </button>
                                                    </form>
                                                )}

                                                {ad.status === 'ACTIVE' && !expired && (
                                                    <>
                                                        <form action={setAdStatusByStaff.bind(null, ad.id, 'SOLD')}>
                                                            <button
                                                                type="submit"
                                                                className="btn btn-secondary btn-sm"
                                                                style={{ padding: '0.35rem 0.68rem', fontSize: '0.76rem', fontWeight: 700 }}
                                                            >
                                                                🤝 Mark Sold
                                                            </button>
                                                        </form>
                                                        <form action={setAdStatusByStaff.bind(null, ad.id, 'EXPIRED')}>
                                                            <button
                                                                type="submit"
                                                                className="btn btn-secondary btn-sm"
                                                                style={{ padding: '0.35rem 0.68rem', fontSize: '0.76rem', fontWeight: 700 }}
                                                            >
                                                                ⏰ Expire
                                                            </button>
                                                        </form>
                                                    </>
                                                )}

                                                {(expired || ad.status === 'EXPIRED') && (
                                                    <form action={renewAd.bind(null, ad.id)}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-primary btn-sm"
                                                            style={{ padding: '0.35rem 0.72rem', fontSize: '0.76rem', fontWeight: 800 }}
                                                        >
                                                            🔄 Renew (90d)
                                                        </button>
                                                    </form>
                                                )}

                                                {ad.status !== 'TRASHED' ? (
                                                    <form action={setAdStatusByStaff.bind(null, ad.id, 'TRASHED')} style={{ marginLeft: 'auto' }}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-sm"
                                                            style={{
                                                                padding: '0.35rem 0.7rem',
                                                                fontSize: '0.76rem',
                                                                fontWeight: 750,
                                                                background: 'hsl(var(--danger) / 0.1)',
                                                                color: 'hsl(var(--danger))',
                                                                border: '1px solid hsl(var(--danger) / 0.25)'
                                                            }}
                                                        >
                                                            🗑️ Delete
                                                        </button>
                                                    </form>
                                                ) : (
                                                    isAdmin && (
                                                        <form action={permanentDeleteAd.bind(null, ad.id)} style={{ marginLeft: 'auto' }}>
                                                            <ConfirmSubmitButton
                                                                confirmMessage={`Permanently delete "${ad.title}" forever? This cannot be undone.`}
                                                                className="btn btn-sm"
                                                                style={{
                                                                    padding: '0.35rem 0.72rem',
                                                                    fontSize: '0.76rem',
                                                                    fontWeight: 800,
                                                                    background: 'hsl(var(--danger))',
                                                                    color: '#ffffff',
                                                                    border: 'none'
                                                                }}
                                                                pendingLabel="Deleting..."
                                                            >
                                                                🔥 Delete Permanently
                                                            </ConfirmSubmitButton>
                                                        </form>
                                                    )
                                                )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                            {currentPage > 1 && (
                                <Link
                                    href={`/dashboard/moderator?tab=all&status=${status}${userParamStr}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}&page=${currentPage - 1}`}
                                    className="btn btn-secondary btn-sm"
                                >
                                    &larr; Previous
                                </Link>
                            )}
                            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--muted)' }}>
                                Page {currentPage} of {totalPages}
                            </span>
                            {currentPage < totalPages && (
                                <Link
                                    href={`/dashboard/moderator?tab=all&status=${status}${userParamStr}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}&page=${currentPage + 1}`}
                                    className="btn btn-secondary btn-sm"
                                >
                                    Next &rarr;
                                </Link>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 2: PENDING APPROVALS QUEUE
               ══════════════════════════════════════════════════════════════ */}
            {tab === 'pending' && (
                pendingAds.length === 0 ? (
                    <div className="admin-panel" style={{ padding: '3.25rem 1.5rem', textAlign: 'center', color: 'var(--muted)' }}>
                        <div style={{ fontSize: '2.4rem', marginBottom: '0.45rem' }}>🎉</div>
                        <h3 style={{ fontSize: '1.12rem', fontWeight: 850, color: 'hsl(var(--text-primary))', marginBottom: '0.3rem' }}>Approvals Queue is Clear!</h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: 0 }}>No pending listings are awaiting review right now.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: '0.9rem' }}>
                        {pendingAds.map(ad => {
                            const images = parseImages(ad.images)
                            const image = images[0]
                            const dupPair = duplicateAdIdMap.get(ad.id)
                            const cleanDesc = cleanDescriptionWithoutSpecs(ad.description || '')
                            const pendingOrigin = adOriginMap.get(ad.id)
                            const aiNote = adAiNotesMap.get(ad.id)

                            return (
                                <div key={ad.id} className="admin-panel" style={{ border: dupPair ? '1.5px solid hsl(38 92% 48% / 0.6)' : undefined, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <div style={{ display: 'flex', gap: '0.85rem', flex: 1, minWidth: '240px', alignItems: 'flex-start' }}>
                                            <div style={{ width: '72px', height: '72px', borderRadius: '10px', background: 'hsl(var(--bg-surface))', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                                                {image ? <img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={ad.title} /> : '📦'}
                                            </div>
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.25rem', alignItems: 'center' }}>
                                                    <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>{ad.category}</span>
                                                    <span className="badge badge-secondary" style={{ fontSize: '0.65rem' }}>📷 {images.length} {images.length === 1 ? 'Photo' : 'Photos'}</span>
                                                    {renderSellerVerifiedBadge(ad.user)}
                                                    {dupPair && (
                                                        <span className="badge" style={{ fontSize: '0.65rem', fontWeight: 800, background: 'hsl(38 92% 50% / 0.2)', color: 'hsl(25 90% 32%)' }}>
                                                            ⚠️ Potential Duplicate ({dupPair.reason})
                                                        </span>
                                                    )}
                                                    {aiNote && (
                                                        <span
                                                            className="badge"
                                                            style={{
                                                                fontSize: '0.65rem',
                                                                fontWeight: 800,
                                                                background: 'hsl(265 80% 55% / 0.14)',
                                                                color: '#6d28d9',
                                                            }}
                                                            title={aiNote.reason}
                                                        >
                                                            🤖 AI Flag ({aiNote.riskCategory || aiNote.decision}): {aiNote.reason.slice(0, 75)}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 style={{ fontSize: '1.02rem', fontWeight: 850, margin: '0 0 0.25rem 0', wordBreak: 'break-word' }}>{ad.title}</h3>
                                                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.77rem', color: 'var(--muted)' }}>
                                                    <span>
                                                        Seller:{' '}
                                                        <Link href={`/dashboard/moderator?tab=all&userId=${ad.userId}`} style={{ color: 'hsl(var(--primary))', fontWeight: 800, textDecoration: 'underline' }}>
                                                            {ad.user.name || 'Seller'} ({ad.user.email})
                                                        </Link>
                                                    </span>
                                                    {pendingOrigin && (
                                                        <span
                                                            style={{
                                                                padding: '0.12rem 0.48rem',
                                                                borderRadius: '7px',
                                                                background: 'hsl(215 90% 50% / 0.09)',
                                                                color: 'hsl(215 70% 38%)',
                                                                fontWeight: 750,
                                                                fontSize: '0.7rem',
                                                            }}
                                                        >
                                                            🌐 Posted From: {formatOriginSummary(pendingOrigin)}
                                                        </span>
                                                    )}
                                                    <span>•</span>
                                                    <span>📍 {ad.city || ad.location || 'India'}</span>
                                                    <span>•</span>
                                                    <span>📅 {new Date(ad.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '1.2rem', fontWeight: 900, color: 'hsl(var(--primary))' }}>
                                            {formatPrice(ad.price)}
                                        </div>
                                    </div>

                                    {/* Multi-Photo Moderation Strip */}
                                    {images.length > 1 && (
                                        <div style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
                                            {images.map((imgUrl, idx) => (
                                                <a
                                                    key={idx}
                                                    href={imgUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={`Open photo ${idx + 1} full size`}
                                                    style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', border: '1px solid hsl(var(--border))', flexShrink: 0, background: 'hsl(var(--bg-surface))' }}
                                                >
                                                    <img src={imgUrl} alt={`${ad.title} ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                </a>
                                            ))}
                                        </div>
                                    )}

                                    <div style={{ padding: '0.7rem 0.9rem', borderRadius: '10px', background: 'hsl(var(--bg-surface) / 0.7)', border: '1px solid hsl(var(--border))', maxHeight: '130px', overflowY: 'auto', fontSize: '0.83rem', color: 'hsl(var(--text-secondary))', whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                                        {cleanDesc || ad.description}
                                    </div>

                                    <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', paddingTop: '0.35rem', borderTop: '1px solid hsl(var(--border) / 0.65)' }}>
                                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                            <Link href={`/dashboard/moderator?tab=all&userId=${ad.userId}`} className="btn btn-secondary btn-sm" style={{ fontWeight: 750, fontSize: '0.76rem', padding: '0.36rem 0.72rem' }}>
                                                👤 All Seller Ads
                                            </Link>
                                            <Link href={`/dashboard/user/ads/${ad.id}/edit`} className="btn btn-secondary btn-sm" style={{ fontWeight: 750, fontSize: '0.76rem', padding: '0.36rem 0.72rem' }}>
                                                ✏️ Edit
                                            </Link>
                                            <Link href={`/ads/${ad.slug || ad.id}`} target="_blank" className="btn btn-secondary btn-sm" style={{ fontWeight: 750, fontSize: '0.76rem', padding: '0.36rem 0.72rem' }}>
                                                🔗 Preview
                                            </Link>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                            {isAdmin && !adHasRealImage(ad.images) && (
                                                <AdminAiImageButton
                                                    adId={ad.id}
                                                    adTitle={ad.title}
                                                />
                                            )}
                                            <RejectAdButton
                                                adId={ad.id}
                                                adTitle={ad.title}
                                                defaultReasonCode={
                                                    images.length === 0
                                                        ? 'ADD_IMAGE'
                                                        : dupPair
                                                        ? 'DUPLICATE_AD'
                                                        : 'ADD_IMAGE'
                                                }
                                            />
                                            <form action={async () => {
                                                'use server'
                                                await moderateAd(ad.id, 'ACTIVE')
                                            }}>
                                                <button type="submit" className="btn btn-sm btn-primary" style={{ fontWeight: 850, fontSize: '0.78rem', padding: '0.4rem 0.95rem', background: 'hsl(142 70% 36%)', border: 'none' }}>
                                                    ✅ Approve &amp; Publish
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 3: DUPLICATE ADS DETECTOR
               ══════════════════════════════════════════════════════════════ */}
            {tab === 'duplicates' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                    <div className="admin-panel" style={{ background: 'linear-gradient(135deg, hsl(38 92% 50% / 0.08), hsl(var(--bg-card)))' }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 850, margin: '0 0 0.2rem 0' }}>
                            🔍 Automated Duplicate Advertisement Scanner
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                            Compares active, pending, and unpublished listings for identical titles, copied descriptions, and reused photos across the same or multiple seller accounts.
                        </p>
                    </div>

                    {duplicatePairs.length === 0 ? (
                        <div className="admin-panel" style={{ padding: '3.25rem 1.5rem', textAlign: 'center', color: 'var(--muted)' }}>
                            <div style={{ fontSize: '2.5rem', marginBottom: '0.45rem' }}>✅</div>
                            <h3 style={{ fontSize: '1.12rem', fontWeight: 850, color: 'hsl(var(--text-primary))', marginBottom: '0.3rem' }}>
                                Zero Duplicate Listings Detected
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: 0 }}>
                                All recent active and pending advertisements have unique titles, descriptions, and photos.
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                            {duplicatePairs.map(pair => {
                                const dup = pair.duplicateAd
                                const orig = pair.primaryAd
                                const dupThumb = parseImages(dup.images as any)[0]
                                const origThumb = parseImages(orig.images as any)[0]

                                return (
                                    <div
                                        key={`${dup.id}-${orig.id}`}
                                        className="admin-panel"
                                        style={{
                                            border: '1.5px solid hsl(38 92% 48% / 0.45)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.85rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                                <span
                                                    className="badge"
                                                    style={{
                                                        background: 'hsl(38 92% 50% / 0.2)',
                                                        color: 'hsl(25 90% 32%)',
                                                        fontWeight: 850,
                                                        fontSize: '0.73rem',
                                                        padding: '0.18rem 0.62rem',
                                                        borderRadius: '999px',
                                                    }}
                                                >
                                                    ⚠️ {pair.reason}
                                                </span>
                                                <span
                                                    className="badge"
                                                    style={{
                                                        background: pair.sameSeller ? 'hsl(var(--primary) / 0.12)' : 'hsl(var(--danger) / 0.12)',
                                                        color: pair.sameSeller ? 'hsl(var(--primary))' : 'hsl(var(--danger))',
                                                        fontWeight: 800,
                                                        fontSize: '0.71rem',
                                                        padding: '0.18rem 0.55rem',
                                                        borderRadius: '999px',
                                                    }}
                                                >
                                                    {pair.sameSeller ? '👤 Same Seller Account' : '🚨 Cross-Account Duplicate'}
                                                </span>
                                            </div>
                                            <span className="badge badge-secondary" style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                                                🎯 {pair.similarityScore}% Match
                                            </span>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '0.85rem' }}>
                                            {/* Newer Duplicate Listing */}
                                            <div style={{ padding: '0.9rem', borderRadius: '12px', background: 'hsl(var(--danger) / 0.05)', border: '1px solid hsl(var(--danger) / 0.25)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem' }}>
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', fontWeight: 850, textTransform: 'uppercase', color: 'hsl(var(--danger))', marginBottom: '0.45rem' }}>
                                                        Newer Duplicate ({dup.status})
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
                                                        <div style={{ width: '50px', height: '50px', borderRadius: '8px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            {dupThumb ? <img src={dupThumb} alt={dup.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '📦'}
                                                        </div>
                                                        <div style={{ minWidth: 0, flex: 1 }}>
                                                            <h4 style={{ fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.15rem 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                <Link href={`/ads/${dup.slug || dup.id}`} target="_blank" style={{ color: 'inherit' }}>
                                                                    {dup.title}
                                                                </Link>
                                                            </h4>
                                                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                                                <Link href={`/dashboard/moderator?tab=all&userId=${dup.userId}`} style={{ color: 'hsl(var(--primary))', fontWeight: 750 }}>
                                                                    {dup.user?.name || 'User'}
                                                                </Link>
                                                                {renderSellerVerifiedBadge(dup.user as any)}
                                                                <span>• <strong style={{ color: 'hsl(var(--text-primary))' }}>{formatPrice(dup.price || 0)}</strong>{dup.city ? ` • 📍 ${dup.city}` : ''}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                    <form action={setAdStatusByStaff.bind(null, dup.id, 'UNPUBLISHED')}>
                                                        <button type="submit" className="btn btn-secondary btn-sm" style={{ fontSize: '0.73rem', padding: '0.3rem 0.62rem', fontWeight: 750 }}>
                                                            ⏸️ Unpublish
                                                        </button>
                                                    </form>
                                                    {isAdmin && !adHasRealImage(dup.images as any) && (
                                                        <AdminAiImageButton
                                                            adId={dup.id}
                                                            adTitle={dup.title}
                                                            compact
                                                        />
                                                    )}
                                                    <RejectAdButton
                                                        adId={dup.id}
                                                        adTitle={dup.title}
                                                        defaultReasonCode="DUPLICATE_AD"
                                                        compact
                                                    />
                                                    <form action={setAdStatusByStaff.bind(null, dup.id, 'TRASHED')}>
                                                        <button type="submit" className="btn btn-sm" style={{ fontSize: '0.73rem', padding: '0.3rem 0.65rem', fontWeight: 800, background: 'hsl(var(--danger))', color: 'white', border: 'none' }}>
                                                            🗑️ Delete Duplicate
                                                        </button>
                                                    </form>
                                                </div>
                                            </div>

                                            {/* Original Existing Listing */}
                                            <div style={{ padding: '0.9rem', borderRadius: '12px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.65rem' }}>
                                                <div>
                                                    <div style={{ fontSize: '0.7rem', fontWeight: 850, textTransform: 'uppercase', color: 'hsl(142 70% 35%)', marginBottom: '0.45rem' }}>
                                                        Original Existing Listing ({orig.status})
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
                                                        <div style={{ width: '50px', height: '50px', borderRadius: '8px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            {origThumb ? <img src={origThumb} alt={orig.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '📦'}
                                                        </div>
                                                        <div style={{ minWidth: 0, flex: 1 }}>
                                                            <h4 style={{ fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.15rem 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                <Link href={`/ads/${orig.slug || orig.id}`} target="_blank" style={{ color: 'inherit' }}>
                                                                    {orig.title}
                                                                </Link>
                                                            </h4>
                                                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                                                <Link href={`/dashboard/moderator?tab=all&userId=${orig.userId}`} style={{ color: 'hsl(var(--primary))', fontWeight: 750 }}>
                                                                    {orig.user?.name || 'User'}
                                                                </Link>
                                                                {renderSellerVerifiedBadge(orig.user as any)}
                                                                <span>• <strong style={{ color: 'hsl(var(--text-primary))' }}>{formatPrice(orig.price || 0)}</strong>{orig.city ? ` • 📍 ${orig.city}` : ''}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                    <Link href={`/ads/${orig.slug || orig.id}`} target="_blank" className="btn btn-secondary btn-sm" style={{ fontSize: '0.73rem', padding: '0.3rem 0.65rem', fontWeight: 750 }}>
                                                        🔗 View Original
                                                    </Link>
                                                    <Link href={`/dashboard/moderator?tab=all&userId=${orig.userId}`} className="btn btn-secondary btn-sm" style={{ fontSize: '0.73rem', padding: '0.3rem 0.65rem', fontWeight: 750 }}>
                                                        👤 All Seller Ads
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
               TAB 4: FLAGGED LISTINGS QUEUE
               ══════════════════════════════════════════════════════════════ */}
            {tab === 'reports' && (
                reportedAds.length === 0 ? (
                    <div className="card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--muted)' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'hsl(var(--text-primary))', marginBottom: '0.35rem' }}>No Flagged Content</h3>
                        <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: 0 }}>No listings have been flagged by the community.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        {reportedAds.map(ad => {
                            const images = parseImages(ad.images)
                            const image = images[0]
                            return (
                                <div key={ad.id} className="card" style={{ padding: '1.15rem', borderColor: 'hsl(var(--danger) / 0.3)', borderRadius: '14px' }}>
                                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: '0.75rem', alignItems: 'flex-start' }}>
                                        <div style={{ display: 'flex', gap: '0.85rem', flex: 1, minWidth: '240px', alignItems: 'flex-start' }}>
                                            <div style={{ width: '72px', height: '72px', borderRadius: '10px', background: 'hsl(var(--bg-surface))', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                                                {image ? <img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={ad.title} /> : '📦'}
                                            </div>
                                            <div>
                                                <h3 style={{ fontSize: '1.02rem', fontWeight: 800, margin: '0 0 0.25rem 0' }}>
                                                    <Link href={`/ads/${ad.slug || ad.id}`} target="_blank" style={{ textDecoration: 'none', color: 'hsl(var(--text-primary))' }}>
                                                        {ad.title}
                                                    </Link>
                                                </h3>
                                                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--muted)' }}>
                                                    <span>
                                                        Seller:{' '}
                                                        <Link href={`/dashboard/moderator?tab=all&userId=${ad.userId}`} style={{ color: 'hsl(var(--primary))', fontWeight: 800 }}>
                                                            {ad.user.name}
                                                        </Link>
                                                    </span>
                                                    {renderSellerVerifiedBadge(ad.user)}
                                                    <span>•</span>
                                                    <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>{ad.category}</span>
                                                    <span>•</span>
                                                    <span>Status: <strong>{ad.status}</strong></span>
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '1.2rem', fontWeight: 900, color: 'hsl(var(--danger))' }}>
                                            {formatPrice(ad.price)}
                                        </div>
                                    </div>

                                    <div style={{ marginBottom: '0.85rem', fontSize: '0.82rem', color: 'hsl(var(--text-secondary))' }}>
                                        <strong style={{ color: 'hsl(var(--danger))' }}>Flagged Reasons ({ad.reports.length}):</strong>
                                        {ad.reports?.map((rep: any) => (
                                            <div key={rep.id} style={{ marginTop: '0.2rem' }}>
                                                • &quot;{rep.reason}&quot; — <span style={{ color: 'var(--muted)' }}>by {rep.user?.email || 'Anonymous'}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                        <Link href={`/dashboard/moderator?tab=all&userId=${ad.userId}`} className="btn btn-secondary btn-sm" style={{ fontWeight: 700 }}>
                                            👤 All Seller Ads
                                        </Link>
                                        <Link href={`/dashboard/user/ads/${ad.id}/edit`} className="btn btn-secondary btn-sm" style={{ fontWeight: 700 }}>
                                            ✏️ Edit
                                        </Link>
                                        <form action={dismissReports.bind(null, ad.id)}>
                                            <button type="submit" className="btn btn-sm btn-secondary" style={{ color: 'hsl(var(--success))', fontWeight: 750 }}>
                                                Keep Ad (Dismiss Flags)
                                            </button>
                                        </form>
                                        {isAdmin && !adHasRealImage(ad.images) && (
                                            <AdminAiImageButton
                                                adId={ad.id}
                                                adTitle={ad.title}
                                                compact
                                            />
                                        )}
                                        {ad.status !== 'REJECTED' && (
                                            <RejectAdButton
                                                adId={ad.id}
                                                adTitle={ad.title}
                                                defaultReasonCode="POLICY_VIOLATION"
                                                compact
                                            />
                                        )}
                                        <form action={deleteAd.bind(null, ad.id)}>
                                            <button type="submit" className="btn btn-sm" style={{ background: 'hsl(var(--danger))', color: 'white', border: 'none', fontWeight: 800 }}>
                                                🗑️ Delete Ad
                                            </button>
                                        </form>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )
            )}
        </div>
    )
}
