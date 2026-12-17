import prisma from '@/lib/prisma'
import {
    deleteUser,
    toggleBanUser,
    updateUserRoleAndMembership,
    purgeUserSpamAds,
    toggleUserEmailVerification,
    toggleUserPhoneVerification,
} from '@/app/actions/admin'
import { setAdStatusByStaff, toggleAdFeature } from '@/app/actions/ad'
import RejectAdButton from '@/components/admin/reject-ad-button'
import AdminAiImageButton from '@/components/admin/admin-ai-image-button'
import { adHasRealImage } from '@/lib/image-helper'
import { startConversation } from '@/app/actions/chat'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import { getUserOriginMetaMap, getAdOriginMetaMap, formatOriginSummary } from '@/lib/privacy-origin'
import { getUserPhoneVerifiedMap } from '@/lib/sms'
import { BASE_URL } from '@/lib/seo'
import AdminUserEmailPanel from '@/components/admin/admin-user-email-panel'
import ModeratorInvitePanel, { PendingModeratorInvite } from '@/components/admin/moderator-invite-panel'
import ConfirmSubmitButton from '@/components/admin/confirm-submit-button'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

function getEffectiveSelectionValue(role: string, planType?: string | null): string {
    if (role === 'ADMIN') return 'ADMIN'
    if (role === 'MODERATOR') return 'MODERATOR'
    if (role === 'PREMIUM') {
        const normalized = (planType || '').toUpperCase()
        if (normalized === 'SMART_SELLER' || normalized === 'PRO_SELLER' || normalized === 'BUSINESS_HUB') {
            return normalized
        }
        return 'PRO_SELLER'
    }
    return 'FREE'
}

function getMembershipLabel(role: string, planType?: string | null): string {
    if (role === 'ADMIN') return '👑 Admin'
    if (role === 'MODERATOR') return '🛡️ Moderator'
    if (role === 'PREMIUM') {
        const normalized = (planType || '').toUpperCase()
        if (normalized === 'SMART_SELLER') return '⚡ Smart Seller (₹149)'
        if (normalized === 'BUSINESS_HUB') return '🏢 Business Hub (₹499)'
        return '💎 Pro Seller (₹299)'
    }
    return '🌱 Starter Free'
}

export default async function UsersPage({
    searchParams,
}: {
    searchParams: Promise<{ search?: string; role?: string; inspectUser?: string; emailUser?: string; page?: string }>
}) {
    const params = await searchParams
    const search = params.search || ''
    const roleFilter = params.role || 'ALL'
    const inspectUserId = (params.inspectUser || '').trim()
    const emailUserId = (params.emailUser || '').trim()
    const currentPage = Math.max(1, parseInt(params.page || '1', 10) || 1)
    const pageSize = 50

    let totalUsersCount = 0
    let verifiedCount = 0
    let adminCount = 0
    let modCount = 0
    let premiumUserCount = 0
    let regularUserCount = 0
    let spamRiskCount = 0
    let filteredTotalCount = 0
    let users: any[] = []
    let inspectedUser: any = null
    let pendingModInvites: PendingModeratorInvite[] = []
    let activeModeratorsList: { id: string; name: string | null; email: string }[] = []

    const spamWhereCondition = {
        role: { not: 'ADMIN' },
        OR: [
            { ads: { some: { status: 'REJECTED' } } },
            { ads: { some: { reports: { some: {} } } } },
            { emailVerified: false, ads: { some: {} } },
        ],
    }

    try {
        const [totUsers, verifiedUsers, admins, mods, premUsers, regUsers, spamUsersCount, inspectedData, modInviteRows, activeMods] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { emailVerified: true } }),
            prisma.user.count({ where: { role: 'ADMIN' } }),
            prisma.user.count({ where: { role: 'MODERATOR' } }),
            prisma.user.count({ where: { role: 'PREMIUM' } }),
            prisma.user.count({ where: { role: 'USER' } }),
            prisma.user.count({ where: spamWhereCondition }),
            inspectUserId
                ? prisma.user.findUnique({
                      where: { id: inspectUserId },
                      select: {
                          id: true,
                          name: true,
                          email: true,
                          phone: true,
                          role: true,
                          emailVerified: true,
                          createdAt: true,
                          ads: {
                              orderBy: { createdAt: 'desc' },
                              select: {
                                  id: true,
                                  title: true,
                                  slug: true,
                                  price: true,
                                  category: true,
                                  status: true,
                                  isFeatured: true,
                                  views: true,
                                  city: true,
                                  state: true,
                                  images: true,
                                  createdAt: true,
                              },
                          },
                      },
                  })
                : Promise.resolve(null),
            prisma.systemSetting
                .findMany({ where: { key: { startsWith: 'mod_invite_' } } })
                .catch(() => []),
            prisma.user
                .findMany({
                    where: { role: 'MODERATOR' },
                    select: { id: true, name: true, email: true },
                    orderBy: { createdAt: 'desc' },
                })
                .catch(() => []),
        ])

        activeModeratorsList = activeMods || []
        const nowMs = Date.now()
        pendingModInvites = (modInviteRows || [])
            .map(row => {
                try {
                    const parsed = JSON.parse(row.value)
                    const token = parsed.token || row.key.replace(/^mod_invite_/, '')
                    if (!parsed?.email || (parsed.expiresAt && new Date(parsed.expiresAt).getTime() < nowMs)) {
                        return null
                    }
                    return {
                        token,
                        email: parsed.email,
                        userName: parsed.userName || null,
                        userExists: Boolean(parsed.userExists),
                        invitedBy: parsed.invitedBy || 'Admin',
                        createdAt: parsed.createdAt || new Date().toISOString(),
                        expiresAt: parsed.expiresAt || new Date(nowMs + 7 * 86400000).toISOString(),
                        inviteLink: `${BASE_URL}/auth/accept-moderator?token=${token}`,
                    } as PendingModeratorInvite
                } catch {
                    return null
                }
            })
            .filter((x): x is PendingModeratorInvite => x !== null)

        totalUsersCount = totUsers || 0
        verifiedCount = verifiedUsers || 0
        adminCount = admins || 0
        modCount = mods || 0
        premiumUserCount = premUsers || 0
        regularUserCount = regUsers || 0
        spamRiskCount = spamUsersCount || 0
        inspectedUser = inspectedData || null

        const whereClause: any = {}

        if (roleFilter === 'SPAM_RISK') {
            Object.assign(whereClause, spamWhereCondition)
        } else if (roleFilter && roleFilter !== 'ALL') {
            whereClause.role = roleFilter
        }

        if (search) {
            const searchOr = [
                { name: { contains: search, mode: 'insensitive' as const } },
                { email: { contains: search, mode: 'insensitive' as const } },
                { phone: { contains: search, mode: 'insensitive' as const } },
            ]
            if (whereClause.OR) {
                whereClause.AND = [{ OR: whereClause.OR }, { OR: searchOr }]
                delete whereClause.OR
            } else {
                whereClause.OR = searchOr
            }
        }

        const effectiveWhere = Object.keys(whereClause).length > 0 ? whereClause : undefined
        const [matchedUsers, matchedCount] = await Promise.all([
            prisma.user.findMany({
                where: effectiveWhere,
                orderBy: { createdAt: 'desc' },
                skip: (currentPage - 1) * pageSize,
                take: pageSize,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    role: true,
                    emailVerified: true,
                    createdAt: true,
                    _count: { select: { ads: true } },
                    ads: {
                        where: {
                            OR: [{ status: 'REJECTED' }, { reports: { some: {} } }],
                        },
                        select: {
                            id: true,
                            status: true,
                            _count: { select: { reports: true } },
                        },
                    },
                },
            }),
            prisma.user.count({ where: effectiveWhere }),
        ])
        users = matchedUsers || []
        filteredTotalCount = matchedCount || 0
    } catch (err) {
        console.error('Error fetching users in UsersPage:', err)
    }

    const totalPages = Math.max(1, Math.ceil(filteredTotalCount / pageSize))
    const baseFilterParams = `role=${encodeURIComponent(roleFilter)}${search ? `&search=${encodeURIComponent(search)}` : ''}`

    const allDisplayedUserIds = Array.from(
        new Set([...users.map(u => u.id), ...(inspectedUser?.id ? [inspectedUser.id] : [])])
    )
    const planKeys = allDisplayedUserIds.map(id => `user_plan_${id}`)
    const banKeys = allDisplayedUserIds.map(id => `user_banned_${id}`)

    const [userOriginMap, inspectedAdOriginMap, planSettings, banSettings, phoneVerifiedMap] = await Promise.all([
        getUserOriginMetaMap(allDisplayedUserIds),
        inspectedUser?.ads?.length
            ? getAdOriginMetaMap(inspectedUser.ads.map((a: any) => a.id))
            : Promise.resolve(new Map()),
        allDisplayedUserIds.length > 0
            ? prisma.systemSetting.findMany({ where: { key: { in: planKeys } } }).catch(() => [])
            : Promise.resolve([]),
        allDisplayedUserIds.length > 0
            ? prisma.systemSetting.findMany({ where: { key: { in: banKeys } } }).catch(() => [])
            : Promise.resolve([]),
        getUserPhoneVerifiedMap(allDisplayedUserIds),
    ])

    const userPlanMap = new Map<string, string>()
    for (const row of planSettings) {
        const uid = row.key.replace(/^user_plan_/, '')
        try {
            const parsed = JSON.parse(row.value)
            if (parsed?.planType) userPlanMap.set(uid, String(parsed.planType))
        } catch {
            if (row.value) userPlanMap.set(uid, row.value)
        }
    }

    const userBannedSet = new Set<string>()
    for (const row of banSettings) {
        const uid = row.key.replace(/^user_banned_/, '')
        if (row.value) userBannedSet.add(uid)
    }

    return (
        <div className="animate-slide-up admin-page-stack">
            {/* Executive Header Banner */}
            <div className="admin-exec-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                padding: '0.18rem 0.65rem',
                                borderRadius: '9999px',
                                background: 'hsl(35 95% 50% / 0.15)',
                                color: 'hsl(35 95% 42%)',
                                fontSize: '0.72rem',
                                fontWeight: 850,
                                marginBottom: '0.35rem',
                            }}
                        >
                            <span>👑</span>
                            <span>User &amp; Seller Ad Portfolio Manager</span>
                        </div>
                        <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.7rem)', fontWeight: 900, marginBottom: '0.18rem', letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))' }}>
                            Users, Access Roles &amp; Seller Ads
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.82rem', margin: 0 }}>
                            Inspect every ad posted by any user, manage staff permissions, verify accounts &amp; purge spam
                        </p>
                    </div>

                    {/* Search Bar */}
                    <form action="/dashboard/admin/users" style={{ display: 'flex', gap: '0.4rem', width: '100%', maxWidth: '350px' }}>
                        <input type="hidden" name="role" value={roleFilter} />
                        <input
                            name="search"
                            type="text"
                            defaultValue={search}
                            placeholder="Search name, email, or phone..."
                            style={{
                                padding: '0.5rem 0.85rem',
                                fontSize: '0.84rem',
                                flex: 1,
                                minWidth: 0,
                                borderRadius: '10px',
                                border: '1.5px solid hsl(var(--border))',
                                background: 'hsl(var(--bg-card))',
                            }}
                        />
                        <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 1rem', flexShrink: 0, borderRadius: '10px', fontWeight: 800 }}>
                            Search
                        </button>
                    </form>
                </div>
            </div>

            {/* 5-KPI User Directory Strip */}
            <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
                <Link href="/dashboard/admin/users?role=ALL" className="admin-kpi-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">👥 Total Accounts</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--text-primary))' }}>{totalUsersCount.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">{regularUserCount.toLocaleString('en-IN')} standard sellers</span>
                </Link>

                <div className="admin-kpi-card kpi-green">
                    <span className="stat-label">✅ Email Verified</span>
                    <span className="stat-val" style={{ color: 'hsl(142 70% 38%)' }}>{verifiedCount.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">
                        {totalUsersCount > 0 ? Math.round((verifiedCount / totalUsersCount) * 100) : 0}% verified rate
                    </span>
                </div>

                <Link href="/dashboard/admin/users?role=PREMIUM" className="admin-kpi-card kpi-purple" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">💎 Premium Sellers</span>
                    <span className="stat-val" style={{ color: '#8b5cf6' }}>{premiumUserCount.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">Unlimited ad quota tier</span>
                </Link>

                <Link href="/dashboard/admin/users?role=MODERATOR" className="admin-kpi-card kpi-blue" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🛡️ Staff &amp; Admins</span>
                    <span className="stat-val" style={{ color: '#2563eb' }}>{(adminCount + modCount).toLocaleString('en-IN')}</span>
                    <span className="stat-sub">{adminCount} Admins • {modCount} Moderators</span>
                </Link>

                <Link href="/dashboard/admin/users?role=SPAM_RISK" className="admin-kpi-card kpi-red" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <span className="stat-label">🚨 Spam / Flagged</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--danger))' }}>{spamRiskCount.toLocaleString('en-IN')}</span>
                    <span className="stat-sub">Rejected, reported, or unverified</span>
                </Link>
            </div>

            {/* ── MODERATOR EMAIL INVITATION PANEL ── */}
            <ModeratorInvitePanel
                pendingInvites={pendingModInvites}
                activeModerators={activeModeratorsList}
            />

            {/* ── ADMIN EMAIL DISPATCH CENTER (Select Any Users + Templates) ── */}
            <AdminUserEmailPanel
                users={users.map(u => ({
                    id: u.id,
                    name: u.name,
                    email: u.email,
                    role: u.role,
                    emailVerified: Boolean(u.emailVerified),
                    adsCount: u._count?.ads || 0,
                }))}
                initialSelectedUserId={emailUserId || undefined}
            />

            {/* ── INSPECTED USER'S ALL ADS PORTFOLIO DRAWER ── */}
            {inspectedUser && (
                <div
                    className="card"
                    style={{
                        padding: '1.35rem',
                        marginBottom: '1.5rem',
                        borderRadius: '18px',
                        border: '2px solid hsl(var(--primary) / 0.45)',
                        background: 'linear-gradient(135deg, hsl(var(--primary) / 0.06) 0%, hsl(var(--bg-card)) 100%)',
                        boxShadow: 'var(--shadow-md)',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', paddingBottom: '0.85rem', borderBottom: '1px solid hsl(var(--border))' }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                                    📋 All Ads by {inspectedUser.name || 'User'} ({inspectedUser.email})
                                </h2>
                                <span className="badge badge-primary" style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                                    {inspectedUser.ads?.length || 0} Total Ads
                                </span>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: '0.25rem 0 0 0' }}>
                                Role: <strong>{inspectedUser.role}</strong> • Email: <strong>{inspectedUser.emailVerified ? '✅ Verified' : '⚠️ Unverified'}</strong>
                                {inspectedUser.phone ? ` • Phone: ${inspectedUser.phone}` : ''}
                            </p>
                        </div>

                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <form
                                action={async () => {
                                    'use server'
                                    await startConversation(inspectedUser.id)
                                }}
                            >
                                <button
                                    type="submit"
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontWeight: 800, fontSize: '0.78rem', borderRadius: '999px' }}
                                >
                                    💬 Chat
                                </button>
                            </form>
                            <Link
                                href={`/dashboard/admin/users?${baseFilterParams}&emailUser=${inspectedUser.id}#admin-email-composer`}
                                className="btn btn-secondary btn-sm"
                                style={{ fontWeight: 800, fontSize: '0.78rem', borderRadius: '999px' }}
                            >
                                ✉️ Email User
                            </Link>
                            <form
                                action={toggleUserEmailVerification.bind(
                                    null,
                                    inspectedUser.id,
                                    !inspectedUser.emailVerified
                                )}
                            >
                                <button
                                    type="submit"
                                    className="btn btn-secondary btn-sm"
                                    style={{
                                        fontWeight: 800,
                                        fontSize: '0.78rem',
                                        borderRadius: '999px',
                                        color: inspectedUser.emailVerified ? 'var(--admin-amber)' : 'var(--admin-green)',
                                    }}
                                >
                                    {inspectedUser.emailVerified ? '↩️ Mark Unverified' : '✅ Mark Verified'}
                                </button>
                            </form>
                            {inspectedUser.role !== 'ADMIN' && (
                                <form
                                    action={toggleBanUser.bind(
                                        null,
                                        inspectedUser.id,
                                        !userBannedSet.has(inspectedUser.id)
                                    )}
                                >
                                    <button
                                        type="submit"
                                        className="btn btn-secondary btn-sm"
                                        style={{
                                            fontWeight: 800,
                                            fontSize: '0.78rem',
                                            borderRadius: '999px',
                                            color: userBannedSet.has(inspectedUser.id) ? 'var(--admin-green)' : 'var(--admin-amber)',
                                        }}
                                    >
                                        {userBannedSet.has(inspectedUser.id) ? '🔓 Unban Account' : '🚫 Ban Account'}
                                    </button>
                                </form>
                            )}
                            <Link
                                href={`/dashboard/moderator?tab=all&userId=${inspectedUser.id}`}
                                className="btn btn-secondary btn-sm"
                                style={{ fontWeight: 800, fontSize: '0.78rem', borderRadius: '999px' }}
                            >
                                🔍 Open in Full Ad Manager &rarr;
                            </Link>
                            <Link
                                href={`/dashboard/admin/users?${baseFilterParams}`}
                                className="btn btn-primary btn-sm"
                                style={{ fontWeight: 800, fontSize: '0.78rem', borderRadius: '999px' }}
                            >
                                ✕ Close Ad Portfolio
                            </Link>
                        </div>
                    </div>

                    {!inspectedUser.ads || inspectedUser.ads.length === 0 ? (
                        <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.88rem' }}>
                            This user has not posted any advertisements yet.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '520px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                            {inspectedUser.ads.map((ad: any) => {
                                const imgs = parseImages(ad.images)
                                const thumb = imgs[0]
                                return (
                                    <div
                                        key={ad.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: '0.75rem',
                                            flexWrap: 'wrap',
                                            padding: '0.75rem 0.95rem',
                                            borderRadius: '12px',
                                            background: 'hsl(var(--bg-card))',
                                            border: '1px solid hsl(var(--border))',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: '1 1 240px' }}>
                                            <div style={{ width: '52px', height: '52px', borderRadius: '8px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {thumb ? <img src={thumb} alt={ad.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '📦'}
                                            </div>
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                                                    <span
                                                        className="badge"
                                                        style={{
                                                            fontSize: '0.64rem',
                                                            fontWeight: 800,
                                                            padding: '0.1rem 0.45rem',
                                                            borderRadius: '999px',
                                                            background:
                                                                ad.status === 'ACTIVE'
                                                                    ? 'hsl(142 70% 45% / 0.14)'
                                                                    : ad.status === 'PENDING'
                                                                    ? 'hsl(215 90% 50% / 0.14)'
                                                                    : ad.status === 'UNPUBLISHED'
                                                                    ? 'hsl(38 92% 50% / 0.16)'
                                                                    : 'hsl(0 80% 55% / 0.14)',
                                                            color:
                                                                ad.status === 'ACTIVE'
                                                                    ? 'hsl(142 70% 32%)'
                                                                    : ad.status === 'PENDING'
                                                                    ? '#2563eb'
                                                                    : ad.status === 'UNPUBLISHED'
                                                                    ? 'hsl(30 90% 34%)'
                                                                    : 'hsl(var(--danger))',
                                                        }}
                                                    >
                                                        {ad.status}
                                                    </span>
                                                    <span className="badge badge-secondary" style={{ fontSize: '0.64rem', padding: '0.1rem 0.45rem' }}>
                                                        {ad.category}
                                                    </span>
                                                    <span style={{ fontSize: '0.86rem', fontWeight: 850, color: 'hsl(var(--primary))' }}>
                                                        {formatPrice(ad.price)}
                                                    </span>
                                                </div>
                                                <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    <Link href={`/ads/${ad.slug || ad.id}`} target="_blank" style={{ color: 'hsl(var(--text-primary))', textDecoration: 'none' }}>
                                                        {ad.title}
                                                    </Link>
                                                </div>
                                                <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>
                                                    📍 {[ad.city, ad.state].filter(Boolean).join(', ') || 'India'} • 📅 {new Date(ad.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} • 👁️ {(ad.views || 0).toLocaleString('en-IN')} views
                                                </div>
                                                {inspectedAdOriginMap.get(ad.id) && (
                                                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'hsl(215 70% 38%)', marginTop: '0.2rem' }}>
                                                        🌐 Posted From: {formatOriginSummary(inspectedAdOriginMap.get(ad.id))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                            <Link href={`/ads/${ad.slug || ad.id}`} target="_blank" className="btn btn-secondary btn-sm" style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem', fontWeight: 700 }}>
                                                🔗 View
                                            </Link>
                                            <Link href={`/dashboard/user/ads/${ad.id}/edit`} className="btn btn-secondary btn-sm" style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem', fontWeight: 750 }}>
                                                ✏️ Edit
                                            </Link>
                                            {ad.status === 'ACTIVE' ? (
                                                <form action={setAdStatusByStaff.bind(null, ad.id, 'UNPUBLISHED')}>
                                                    <button type="submit" className="btn btn-secondary btn-sm" style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem', fontWeight: 750, color: 'hsl(30 90% 35%)' }}>
                                                        ⏸️ Unpublish
                                                    </button>
                                                </form>
                                            ) : (
                                                <form action={setAdStatusByStaff.bind(null, ad.id, 'ACTIVE')}>
                                                    <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.32rem 0.7rem', fontSize: '0.74rem', fontWeight: 800, background: 'hsl(142 70% 36%)', border: 'none' }}>
                                                        ▶️ Publish
                                                    </button>
                                                </form>
                                            )}
                                            <form action={toggleAdFeature.bind(null, ad.id)}>
                                                <button type="submit" className="btn btn-secondary btn-sm" style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem', fontWeight: 750 }}>
                                                    {ad.isFeatured ? '⭐ Unfeature' : '☆ Feature'}
                                                </button>
                                            </form>
                                            {!adHasRealImage(ad.images) && ad.status !== 'TRASHED' && (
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
                                                    compact
                                                />
                                            )}
                                            {ad.status !== 'TRASHED' && (
                                                <form action={setAdStatusByStaff.bind(null, ad.id, 'TRASHED')}>
                                                    <button type="submit" className="btn btn-sm" style={{ padding: '0.32rem 0.65rem', fontSize: '0.74rem', fontWeight: 750, background: 'hsl(var(--danger) / 0.1)', color: 'hsl(var(--danger))', border: '1px solid hsl(var(--danger) / 0.25)' }}>
                                                        🗑️ Delete
                                                    </button>
                                                </form>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Quick Stat Metric Pills & Role Filters */}
            <div className="admin-toolbar" style={{ padding: '0.75rem 0.95rem' }}>
                <div style={{ display: 'flex', gap: '0.38rem', flexWrap: 'wrap' }}>
                    {[
                        { label: `All (${totalUsersCount})`, val: 'ALL' },
                        { label: `🚨 Spam Risk (${spamRiskCount})`, val: 'SPAM_RISK' },
                        { label: `💎 Premium (${premiumUserCount})`, val: 'PREMIUM' },
                        { label: `🛡️ Mods (${modCount})`, val: 'MODERATOR' },
                        { label: `👑 Admins (${adminCount})`, val: 'ADMIN' },
                        { label: `👤 Free (${regularUserCount})`, val: 'USER' },
                    ].map(rf => (
                        <Link
                            key={rf.val}
                            href={`/dashboard/admin/users?role=${rf.val}${search ? `&search=${encodeURIComponent(search)}` : ''}`}
                            style={{
                                padding: '0.36rem 0.82rem',
                                borderRadius: '9999px',
                                fontSize: '0.76rem',
                                fontWeight: 750,
                                textDecoration: 'none',
                                transition: 'all 0.15s ease',
                                border: '1.5px solid',
                                borderColor: roleFilter === rf.val ? 'transparent' : 'hsl(var(--border))',
                                background:
                                    roleFilter === rf.val
                                        ? rf.val === 'SPAM_RISK'
                                            ? 'hsl(var(--danger))'
                                            : 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)'
                                        : 'hsl(var(--bg-surface))',
                                color: roleFilter === rf.val ? 'white' : 'var(--text-secondary)',
                                boxShadow: roleFilter === rf.val ? '0 3px 10px hsl(var(--primary) / 0.3)' : 'none',
                            }}
                        >
                            {rf.label}
                        </Link>
                    ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 650 }}>
                        Showing <strong>{users.length}</strong> of <strong>{filteredTotalCount}</strong>
                    </span>
                    {(search || roleFilter !== 'ALL') && (
                        <Link href="/dashboard/admin/users" className="btn btn-ghost btn-sm" style={{ fontSize: '0.78rem', fontWeight: 750, padding: '0.3rem 0.65rem' }}>
                            ✕ Reset
                        </Link>
                    )}
                </div>
            </div>

            {/* Beautified Responsive User Directory (Zero Horizontal Clipping or Vertical Button Towers) */}
            <div className="admin-users-directory">
                {users.length === 0 ? (
                    <div className="admin-panel" style={{ textAlign: 'center', color: 'var(--muted)', padding: '3rem 1.25rem' }}>
                        No users found matching your current filter criteria.
                    </div>
                ) : (
                    users.map(user => {
                        const initials = (user.name || user.email || 'U').slice(0, 2).toUpperCase()
                        const rejectedAdsCount = (user.ads || []).filter((a: any) => a.status === 'REJECTED').length
                        const reportedAdsCount = (user.ads || []).filter((a: any) => (a._count?.reports || 0) > 0).length
                        const isSpamFlagged = rejectedAdsCount > 0 || reportedAdsCount > 0
                        const isInspectingThis = inspectedUser?.id === user.id
                        const isBanned = userBannedSet.has(user.id)
                        const userPlan = userPlanMap.get(user.id)
                        const effectiveSelection = getEffectiveSelectionValue(user.role, userPlan)
                        const originMeta = userOriginMap.get(user.id)

                        return (
                            <div
                                key={user.id}
                                className={`admin-user-card ${isInspectingThis ? 'is-inspecting' : ''} ${isBanned ? 'is-banned' : ''}`}
                            >
                                {/* Top Tier: 4-Column Identity, Contact, Ads & Plan Selector Grid */}
                                <div className="admin-user-main-grid">
                                    {/* Column 1: User Identity & Role Badge */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                                        <div
                                            style={{
                                                width: '42px',
                                                height: '42px',
                                                borderRadius: '12px',
                                                background:
                                                    user.role === 'ADMIN'
                                                        ? 'linear-gradient(135deg, #f59e0b, #ef4444)'
                                                        : user.role === 'MODERATOR'
                                                        ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                                                        : user.role === 'PREMIUM'
                                                        ? 'linear-gradient(135deg, #0ea5e9, #6366f1)'
                                                        : 'hsl(var(--bg-surface))',
                                                color: user.role === 'USER' ? 'hsl(var(--text-primary))' : '#ffffff',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontWeight: 900,
                                                fontSize: '0.86rem',
                                                flexShrink: 0,
                                                border: '1.5px solid hsl(var(--border))',
                                                boxShadow: 'var(--shadow-xs)',
                                            }}
                                        >
                                            {initials}
                                        </div>

                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                <span
                                                    style={{
                                                        fontWeight: 850,
                                                        fontSize: '0.95rem',
                                                        color: 'hsl(var(--text-primary))',
                                                        lineHeight: 1.25,
                                                        wordBreak: 'break-word',
                                                    }}
                                                >
                                                    {user.name || 'Anonymous User'}
                                                </span>
                                                {isBanned && (
                                                    <span
                                                        style={{
                                                            fontSize: '0.62rem',
                                                            fontWeight: 900,
                                                            padding: '0.12rem 0.48rem',
                                                            borderRadius: '999px',
                                                            background: 'hsl(var(--danger))',
                                                            color: '#ffffff',
                                                            letterSpacing: '0.03em',
                                                        }}
                                                    >
                                                        🚫 BANNED
                                                    </span>
                                                )}
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.22rem' }}>
                                                <span
                                                    style={{
                                                        fontSize: '0.69rem',
                                                        fontWeight: 800,
                                                        padding: '0.1rem 0.5rem',
                                                        borderRadius: '999px',
                                                        background:
                                                            user.role === 'ADMIN'
                                                                ? 'rgba(245, 158, 11, 0.15)'
                                                                : user.role === 'MODERATOR'
                                                                ? 'rgba(37, 99, 235, 0.14)'
                                                                : user.role === 'PREMIUM'
                                                                ? 'rgba(139, 92, 246, 0.14)'
                                                                : 'hsl(var(--bg-surface))',
                                                        color:
                                                            user.role === 'ADMIN'
                                                                ? '#d97706'
                                                                : user.role === 'MODERATOR'
                                                                ? '#2563eb'
                                                                : user.role === 'PREMIUM'
                                                                ? '#7c3aed'
                                                                : 'hsl(var(--text-secondary))',
                                                        border: '1px solid hsl(var(--border))',
                                                    }}
                                                >
                                                    {getMembershipLabel(user.role, userPlan)}
                                                </span>
                                                <span style={{ fontSize: '0.68rem', color: 'var(--muted)', fontFamily: 'monospace' }}>
                                                    ID: {user.id.slice(0, 8)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Column 2: Contact, Verification, Joined Date & Origin */}
                                    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.24rem' }}>
                                        <div
                                            style={{
                                                fontSize: '0.84rem',
                                                fontWeight: 700,
                                                color: 'hsl(var(--text-primary))',
                                                wordBreak: 'break-all',
                                            }}
                                        >
                                            {user.email}
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', fontSize: '0.73rem' }}>
                                            <span
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.22rem',
                                                    fontWeight: 800,
                                                    padding: '0.08rem 0.45rem',
                                                    borderRadius: '999px',
                                                    background: user.emailVerified ? 'hsl(142 70% 45% / 0.12)' : 'hsl(38 92% 50% / 0.14)',
                                                    color: user.emailVerified ? 'hsl(142 72% 30%)' : 'hsl(30 90% 35%)',
                                                }}
                                            >
                                                {user.emailVerified ? '✅ Email Verified' : '⚠️ Unverified'}
                                            </span>

                                            <span style={{ color: 'var(--muted)', fontWeight: 650 }}>
                                                📅 {new Date(user.createdAt).toLocaleDateString('en-IN', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </span>

                                            {user.phone && (
                                                <span style={{ color: 'hsl(var(--text-secondary))', fontWeight: 700 }}>
                                                    📞 {user.phone}{' '}
                                                    {phoneVerifiedMap.has(user.id) && (
                                                        <span style={{ color: 'hsl(142 72% 30%)', fontWeight: 800 }}>
                                                            (✅ SMS Verified)
                                                        </span>
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        {originMeta && (
                                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'hsl(215 70% 38%)' }}>
                                                🌐 {formatOriginSummary(originMeta)}
                                            </div>
                                        )}
                                    </div>

                                    {/* Column 3: User's Ads Portfolio & Moderation Health */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem', alignItems: 'flex-start' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                            <Link
                                                href={`/dashboard/admin/users?${baseFilterParams}&inspectUser=${user.id}`}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.3rem',
                                                    fontSize: '0.76rem',
                                                    fontWeight: 850,
                                                    padding: '0.34rem 0.78rem',
                                                    borderRadius: '9999px',
                                                    background: user._count.ads > 0 ? 'hsl(var(--primary) / 0.13)' : 'hsl(var(--bg-surface))',
                                                    color: user._count.ads > 0 ? 'hsl(var(--primary))' : 'var(--muted)',
                                                    border: `1px solid ${user._count.ads > 0 ? 'hsl(var(--primary) / 0.35)' : 'hsl(var(--border))'}`,
                                                    textDecoration: 'none',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                📋 See All Ads ({user._count.ads})
                                            </Link>

                                            {user._count.ads > 0 && (
                                                <Link
                                                    href={`/dashboard/moderator?tab=all&userId=${user.id}`}
                                                    style={{
                                                        fontSize: '0.72rem',
                                                        fontWeight: 800,
                                                        color: 'hsl(var(--text-secondary))',
                                                        textDecoration: 'underline',
                                                        whiteSpace: 'nowrap',
                                                    }}
                                                    title="Open user's ads in full moderation manager"
                                                >
                                                    Full View &rarr;
                                                </Link>
                                            )}
                                        </div>

                                        {isSpamFlagged ? (
                                            <span
                                                style={{
                                                    fontSize: '0.68rem',
                                                    fontWeight: 800,
                                                    color: 'hsl(var(--danger))',
                                                    background: 'hsl(var(--danger) / 0.1)',
                                                    padding: '0.12rem 0.5rem',
                                                    borderRadius: '6px',
                                                }}
                                            >
                                                🚨 {rejectedAdsCount > 0 ? `${rejectedAdsCount} Rejected` : ''}
                                                {rejectedAdsCount > 0 && reportedAdsCount > 0 ? ' • ' : ''}
                                                {reportedAdsCount > 0 ? `${reportedAdsCount} Reported` : ''}
                                            </span>
                                        ) : (
                                            <span style={{ fontSize: '0.68rem', color: 'var(--muted)', fontWeight: 650 }}>
                                                ✓ Clean moderation record
                                            </span>
                                        )}
                                    </div>

                                    {/* Column 4: Membership Plan & Role Selector */}
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: '0.67rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)', marginBottom: '0.25rem' }}>
                                            Membership Plan / Role
                                        </div>
                                        <form
                                            action={async formData => {
                                                'use server'
                                                const selection = formData.get('selection') as string
                                                await updateUserRoleAndMembership(user.id, selection)
                                            }}
                                            style={{ display: 'flex', gap: '0.38rem', alignItems: 'center', width: '100%' }}
                                        >
                                            <select
                                                name="selection"
                                                defaultValue={effectiveSelection}
                                                aria-label={`Change membership or role for ${user.email}`}
                                                style={{
                                                    flex: 1,
                                                    minWidth: 0,
                                                    padding: '0.42rem 0.65rem',
                                                    fontSize: '0.78rem',
                                                    borderRadius: '10px',
                                                    border: '1.5px solid hsl(var(--border))',
                                                    background: 'hsl(var(--bg-surface))',
                                                    color: 'hsl(var(--text-primary))',
                                                    fontWeight: 800,
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                <optgroup label="Seller Membership Plans">
                                                    <option value="FREE">🌱 Starter Free (₹0)</option>
                                                    <option value="SMART_SELLER">⚡ Smart Seller (₹149)</option>
                                                    <option value="PRO_SELLER">💎 Pro Seller (₹299)</option>
                                                    <option value="BUSINESS_HUB">🏢 Business Hub (₹499)</option>
                                                </optgroup>
                                                <optgroup label="Platform Staff Roles">
                                                    {user.role === 'MODERATOR' && (
                                                        <option value="MODERATOR">🛡️ Moderator</option>
                                                    )}
                                                    <option value="ADMIN">👑 Admin</option>
                                                </optgroup>
                                            </select>
                                            <button
                                                type="submit"
                                                className="btn btn-primary btn-sm"
                                                style={{
                                                    padding: '0.42rem 0.82rem',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 850,
                                                    borderRadius: '10px',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                Save
                                            </button>
                                        </form>
                                    </div>
                                </div>

                                {/* Bottom Tier: Clean Single-Row Horizontal Admin Action Bar */}
                                <div className="admin-user-actions-bar">
                                    {/* Left Group: Verification Status Controls */}
                                    <div className="admin-user-action-group">
                                        <form action={toggleUserEmailVerification.bind(null, user.id, !user.emailVerified)}>
                                            <button
                                                type="submit"
                                                className="admin-action-pill"
                                                style={{
                                                    color: user.emailVerified ? 'hsl(var(--text-secondary))' : 'var(--admin-green)',
                                                    borderColor: user.emailVerified ? 'hsl(var(--border))' : 'rgba(22, 163, 74, 0.38)',
                                                    background: user.emailVerified ? 'hsl(var(--bg-surface))' : 'rgba(22, 163, 74, 0.08)',
                                                }}
                                                title={user.emailVerified ? 'Mark email as unverified' : 'Mark email as verified immediately'}
                                            >
                                                {user.emailVerified ? '↩️ Mark Unverified' : '✅ Verify Email'}
                                            </button>
                                        </form>

                                        {user.phone && (
                                            <form action={toggleUserPhoneVerification.bind(null, user.id, !phoneVerifiedMap.has(user.id))}>
                                                <button
                                                    type="submit"
                                                    className="admin-action-pill"
                                                    style={{
                                                        color: phoneVerifiedMap.has(user.id) ? 'hsl(var(--text-secondary))' : '#2563eb',
                                                        borderColor: phoneVerifiedMap.has(user.id) ? 'hsl(var(--border))' : 'rgba(37, 99, 235, 0.35)',
                                                        background: phoneVerifiedMap.has(user.id) ? 'hsl(var(--bg-surface))' : 'rgba(37, 99, 235, 0.08)',
                                                    }}
                                                    title={phoneVerifiedMap.has(user.id) ? 'Mark mobile number as unverified' : 'Manually mark mobile number as SMS verified'}
                                                >
                                                    {phoneVerifiedMap.has(user.id) ? '↩️ Unverify Phone' : '📱 Verify Phone'}
                                                </button>
                                            </form>
                                        )}
                                    </div>

                                    {/* Right Group: Communication & Account Moderation */}
                                    <div className="admin-user-action-group">
                                        <form
                                            action={async () => {
                                                'use server'
                                                await startConversation(user.id)
                                            }}
                                        >
                                            <button type="submit" className="admin-action-pill">
                                                💬 Chat
                                            </button>
                                        </form>

                                        <Link
                                            href={`/dashboard/admin/users?${baseFilterParams}&emailUser=${user.id}#admin-email-composer`}
                                            className="admin-action-pill"
                                            title="Send email to this user"
                                        >
                                            ✉️ Email
                                        </Link>

                                        {user.role !== 'ADMIN' && (
                                            <form action={toggleBanUser.bind(null, user.id, !isBanned)}>
                                                <ConfirmSubmitButton
                                                    confirmMessage={
                                                        isBanned
                                                            ? `Unban account ${user.email} so they can sign in and post ads again?`
                                                            : `Ban/Suspend account ${user.email}? They will be blocked from signing in and their active ads will be unpublished.`
                                                    }
                                                    className="admin-action-pill"
                                                    style={{
                                                        color: isBanned ? 'var(--admin-green)' : 'var(--admin-amber)',
                                                        borderColor: isBanned ? 'rgba(22, 163, 74, 0.4)' : 'hsl(38 92% 50% / 0.42)',
                                                        background: isBanned ? 'rgba(22, 163, 74, 0.08)' : 'hsl(38 92% 50% / 0.08)',
                                                        fontWeight: 800,
                                                    }}
                                                    pendingLabel={isBanned ? 'Unbanning...' : 'Banning...'}
                                                >
                                                    {isBanned ? '🔓 Unban' : '🚫 Ban'}
                                                </ConfirmSubmitButton>
                                            </form>
                                        )}

                                        {user.role !== 'ADMIN' && user._count.ads > 0 && (
                                            <form action={purgeUserSpamAds.bind(null, user.id)}>
                                                <ConfirmSubmitButton
                                                    confirmMessage={`Purge all ${user._count.ads} ads posted by ${user.email}? This will remove all their listings.`}
                                                    className="admin-action-pill"
                                                    style={{
                                                        color: 'var(--admin-amber)',
                                                        borderColor: 'hsl(38 92% 50% / 0.4)',
                                                    }}
                                                    title="Delete all ads posted by this user"
                                                    pendingLabel="Purging..."
                                                >
                                                    🧹 Purge Ads
                                                </ConfirmSubmitButton>
                                            </form>
                                        )}

                                        {user.role !== 'ADMIN' && (
                                            <form action={deleteUser.bind(null, user.id)}>
                                                <ConfirmSubmitButton
                                                    confirmMessage={`Permanently DELETE user account ${user.email} along with all their ads, messages, and favorites? This cannot be undone.`}
                                                    className="admin-action-pill"
                                                    style={{
                                                        background: 'hsl(var(--danger) / 0.1)',
                                                        color: 'var(--admin-red)',
                                                        borderColor: 'hsl(var(--danger) / 0.3)',
                                                        fontWeight: 800,
                                                    }}
                                                    pendingLabel="Deleting..."
                                                >
                                                    🗑️ Delete
                                                </ConfirmSubmitButton>
                                            </form>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {currentPage > 1 && (
                        <Link
                            href={`/dashboard/admin/users?${baseFilterParams}&page=${currentPage - 1}`}
                            className="btn btn-secondary btn-sm"
                        >
                            &larr; Previous
                        </Link>
                    )}
                    <span style={{ fontSize: '0.82rem', fontWeight: 750, color: 'var(--muted)' }}>
                        Page {currentPage} of {totalPages}
                    </span>
                    {currentPage < totalPages && (
                        <Link
                            href={`/dashboard/admin/users?${baseFilterParams}&page=${currentPage + 1}`}
                            className="btn btn-secondary btn-sm"
                        >
                            Next &rarr;
                        </Link>
                    )}
                </div>
            )}
        </div>
    )
}
