import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { restoreAd, permanentDeleteAd } from '@/app/actions/ad'
import { purgeExpiredTrashAds } from '@/app/actions/admin'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import { getAdOriginMetaMap, formatOriginSummary } from '@/lib/privacy-origin'
import ConfirmSubmitButton from '@/components/admin/confirm-submit-button'

export const dynamic = 'force-dynamic'

export default async function AdminTrashPage({
    searchParams,
}: {
    searchParams?: Promise<{ q?: string }>
}) {
    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }
    if (!session || session.role !== 'ADMIN') redirect('/dashboard/user')

    const params = searchParams ? await searchParams : {}
    const q = (params.q || '').trim()

    let trashedAds: any[] = []
    try {
        trashedAds =
            (await prisma.ad.findMany({
                where: {
                    status: 'TRASHED',
                    ...(q
                        ? {
                              OR: [
                                  { title: { contains: q, mode: 'insensitive' } },
                                  { category: { contains: q, mode: 'insensitive' } },
                                  { user: { name: { contains: q, mode: 'insensitive' } } },
                                  { user: { email: { contains: q, mode: 'insensitive' } } },
                              ],
                          }
                        : {}),
                },
                include: { user: true },
                orderBy: { deletedAt: 'desc' },
            })) || []
    } catch (err) {
        console.error('Error fetching trashed ads in AdminTrashPage:', err)
    }

    const staffDeletedCount = trashedAds.filter(
        a => a.deletedByRole === 'ADMIN' || a.deletedByRole === 'MODERATOR'
    ).length
    const userDeletedCount = trashedAds.length - staffDeletedCount
    const expiringSoonCount = trashedAds.filter(ad => {
        const deletedDate = ad.deletedAt ? new Date(ad.deletedAt) : new Date(ad.updatedAt)
        const elapsedDays = Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
        return Math.max(0, 30 - elapsedDays) <= 5
    }).length

    const expiredPast30DaysCount = trashedAds.filter(ad => {
        const deletedDate = ad.deletedAt ? new Date(ad.deletedAt) : new Date(ad.updatedAt)
        const elapsedDays = Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
        return elapsedDays >= 30
    }).length

    const trashOriginMap = await getAdOriginMetaMap(trashedAds.map(a => a.id))

    return (
        <div className="animate-slide-up admin-page-stack">
            {/* Executive Header Banner */}
            <div
                className="admin-exec-header"
                style={{
                    background:
                        'linear-gradient(135deg, hsl(var(--danger) / 0.08) 0%, hsl(35 95% 50% / 0.05) 55%, hsl(var(--bg-card)) 100%)',
                    borderColor: 'hsl(var(--danger) / 0.22)',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                padding: '0.18rem 0.65rem',
                                borderRadius: '9999px',
                                background: 'hsl(var(--danger) / 0.12)',
                                color: 'hsl(var(--danger))',
                                fontSize: '0.72rem',
                                fontWeight: 850,
                                marginBottom: '0.35rem',
                            }}
                        >
                            <span>🗄️</span>
                            <span>30-Day Data Retention Vault</span>
                        </div>
                        <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.7rem)', fontWeight: 900, marginBottom: '0.18rem', letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))' }}>
                            Admin Recovery &amp; Purge Vault
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.82rem', margin: 0 }}>
                            Inspect, restore, or permanently purge deleted listings within the 30-day safety window
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        {expiredPast30DaysCount > 0 && (
                            <form action={purgeExpiredTrashAds}>
                                <ConfirmSubmitButton
                                    confirmMessage={`Permanently purge all ${expiredPast30DaysCount} trashed listing(s) past the 30-day retention window? This cannot be undone.`}
                                    className="btn btn-sm"
                                    style={{
                                        background: 'hsl(var(--danger))',
                                        color: '#ffffff',
                                        border: 'none',
                                        padding: '0.5rem 0.9rem',
                                        borderRadius: '10px',
                                        fontWeight: 800,
                                    }}
                                    pendingLabel="Purging..."
                                >
                                    🧹 Purge Expired ({expiredPast30DaysCount})
                                </ConfirmSubmitButton>
                            </form>
                        )}
                        <form action="/dashboard/admin/trash" style={{ display: 'flex', gap: '0.4rem', width: '100%', maxWidth: '330px' }}>
                        <input
                            name="q"
                            type="text"
                            defaultValue={q}
                            placeholder="Search title, seller, or email..."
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
                        <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 0.95rem', borderRadius: '10px', fontWeight: 800 }}>
                            Search
                        </button>
                        {q && (
                            <Link href="/dashboard/admin/trash" className="btn btn-secondary btn-sm" style={{ padding: '0.5rem 0.75rem', borderRadius: '10px', fontWeight: 750 }}>
                                ✕
                            </Link>
                        )}
                        </form>
                    </div>
                </div>
            </div>

            {/* 4-KPI Vault Summary Strip */}
            <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 0 }}>
                <div className="admin-kpi-card">
                    <span className="stat-label">🗄️ Total in Vault</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--text-primary))' }}>{trashedAds.length}</span>
                    <span className="stat-sub">Held up to 30 days before purge</span>
                </div>

                <div className="admin-kpi-card kpi-blue">
                    <span className="stat-label">🛡️ Removed by Staff</span>
                    <span className="stat-val" style={{ color: '#2563eb' }}>{staffDeletedCount}</span>
                    <span className="stat-sub">Admin &amp; Moderator actions</span>
                </div>

                <div className="admin-kpi-card kpi-purple">
                    <span className="stat-label">👤 Removed by Sellers</span>
                    <span className="stat-val" style={{ color: '#8b5cf6' }}>{userDeletedCount}</span>
                    <span className="stat-sub">Deleted from seller dashboards</span>
                </div>

                <div className="admin-kpi-card kpi-red">
                    <span className="stat-label">⏳ Expiring (&le;5 Days)</span>
                    <span className="stat-val" style={{ color: 'hsl(var(--danger))' }}>{expiringSoonCount}</span>
                    <span className="stat-sub">Approaching auto-purge cutoff</span>
                </div>
            </div>

            {trashedAds.length === 0 ? (
                <div className="admin-panel" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', color: 'var(--muted)' }}>
                    <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '0.6rem' }}>✨</span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 850, color: 'hsl(var(--text-primary))', marginBottom: '0.3rem' }}>
                        {q ? 'No Matching Deleted Ads' : 'Recovery Vault is Clean'}
                    </h3>
                    <p style={{ fontSize: '0.86rem', maxWidth: '440px', margin: '0 auto', color: 'var(--muted)' }}>
                        {q
                            ? 'No trashed listings matched your search query.'
                            : 'No deleted listings are currently stored in the 30-day retention vault.'}
                    </p>
                </div>
            ) : (
                <>
                    {/* Desktop Vault Table */}
                    <div className="table-wrap admin-desktop-table" style={{ marginBottom: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr className="table-header">
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Listing Preview</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Seller</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Category</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Removed By</th>
                                    <th className="table-cell" style={{ fontWeight: 800 }}>Retention Window</th>
                                    <th className="table-cell" style={{ fontWeight: 800, textAlign: 'right' }}>Recovery Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {trashedAds.map(ad => {
                                    const images = parseImages(ad.images)
                                    const img = images[0] || ''
                                    const deletedDate = ad.deletedAt ? new Date(ad.deletedAt) : new Date(ad.updatedAt)
                                    const elapsedDays = Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
                                    const daysLeft = Math.max(0, 30 - elapsedDays)
                                    const pctLeft = Math.round((daysLeft / 30) * 100)

                                    return (
                                        <tr key={ad.id} className="table-row">
                                            <td className="table-cell">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                    <div style={{ width: '46px', height: '46px', borderRadius: '8px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                                                        {img ? <img src={img} alt={ad.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '📦'}
                                                    </div>
                                                    <div style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{ad.title}</div>
                                                        <div style={{ fontSize: '0.76rem', color: 'hsl(var(--primary))', fontWeight: 800 }}>{formatPrice(ad.price)}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                <Link href={`/dashboard/moderator?tab=all&userId=${ad.userId}`} style={{ fontSize: '0.84rem', fontWeight: 750, color: 'hsl(var(--text-primary))', textDecoration: 'underline' }}>
                                                    {ad.user?.name || 'Seller'}
                                                </Link>
                                                <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>{ad.user?.email}</div>
                                                {trashOriginMap.get(ad.id) && (
                                                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--admin-blue)', marginTop: '0.18rem' }}>
                                                        🌐 {formatOriginSummary(trashOriginMap.get(ad.id))}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="table-cell">
                                                <span className="badge badge-secondary" style={{ fontSize: '0.7rem' }}>📁 {ad.category}</span>
                                            </td>
                                            <td className="table-cell">
                                                <span className={`badge ${ad.deletedByRole === 'MODERATOR' ? 'badge-danger' : ad.deletedByRole === 'ADMIN' ? 'badge-primary' : 'badge-secondary'}`} style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                                                    {ad.deletedByRole === 'MODERATOR' ? '🛡️ Moderator' : ad.deletedByRole === 'ADMIN' ? '👑 Admin' : '👤 Seller'}
                                                </span>
                                            </td>
                                            <td className="table-cell">
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.22rem', minWidth: '115px' }}>
                                                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: daysLeft <= 5 ? 'hsl(var(--danger))' : 'var(--text-primary)' }}>
                                                        ⏳ {daysLeft}d remaining
                                                    </span>
                                                    <div style={{ width: '100%', height: '5px', borderRadius: '999px', background: 'hsl(var(--border))', overflow: 'hidden' }}>
                                                        <div style={{ width: `${pctLeft}%`, height: '100%', background: daysLeft <= 5 ? 'hsl(var(--danger))' : '#10b981' }} />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="table-cell" style={{ textAlign: 'right' }}>
                                                <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                                                    <form action={restoreAd.bind(null, ad.id)}>
                                                        <button type="submit" className="btn btn-sm btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.76rem', fontWeight: 800 }}>
                                                            ⚡ Restore
                                                        </button>
                                                    </form>

                                                    <form action={permanentDeleteAd.bind(null, ad.id)}>
                                                        <ConfirmSubmitButton
                                                            confirmMessage={`Permanently delete "${ad.title}"? This will erase the listing forever and cannot be undone.`}
                                                            className="btn btn-sm"
                                                            style={{ background: 'hsl(var(--danger) / 0.1)', color: 'var(--admin-red)', border: '1px solid hsl(var(--danger) / 0.25)', padding: '0.35rem 0.7rem', fontSize: '0.76rem', fontWeight: 800 }}
                                                            pendingLabel="..."
                                                        >
                                                            🗑️ Purge
                                                        </ConfirmSubmitButton>
                                                    </form>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Responsive Vault Cards */}
                    <div className="admin-mobile-cards">
                        {trashedAds.map(ad => {
                            const images = parseImages(ad.images)
                            const img = images[0] || ''
                            const deletedDate = ad.deletedAt ? new Date(ad.deletedAt) : new Date(ad.updatedAt)
                            const elapsedDays = Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
                            const daysLeft = Math.max(0, 30 - elapsedDays)

                            return (
                                <div key={ad.id} className="admin-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                    <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center' }}>
                                        <div style={{ width: '50px', height: '50px', borderRadius: '8px', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                                            {img ? <img src={img} alt={ad.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '📦'}
                                        </div>
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {ad.title}
                                            </div>
                                            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                                                <strong style={{ color: 'hsl(var(--primary))' }}>{formatPrice(ad.price)}</strong> • {ad.category}
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
                                        <span>👤 {ad.user?.name || 'Seller'} ({ad.user?.email})</span>
                                        <span style={{ fontWeight: 800, color: daysLeft <= 5 ? 'hsl(var(--danger))' : 'var(--text-primary)' }}>
                                            ⏳ {daysLeft}d left
                                        </span>
                                    </div>

                                    <div style={{ display: 'flex', gap: '0.45rem', paddingTop: '0.45rem', borderTop: '1px solid hsl(var(--border) / 0.7)' }}>
                                        <form action={restoreAd.bind(null, ad.id)} style={{ flex: 1 }}>
                                            <button type="submit" className="btn btn-sm btn-primary" style={{ width: '100%', padding: '0.4rem', fontSize: '0.78rem', fontWeight: 800 }}>
                                                ⚡ Restore Ad
                                            </button>
                                        </form>
                                        <form action={permanentDeleteAd.bind(null, ad.id)} style={{ flex: 1 }}>
                                            <ConfirmSubmitButton
                                                confirmMessage={`Permanently delete "${ad.title}"? This cannot be undone.`}
                                                className="btn btn-sm"
                                                style={{ width: '100%', background: 'hsl(var(--danger) / 0.1)', color: 'var(--admin-red)', border: '1px solid hsl(var(--danger) / 0.25)', padding: '0.4rem', fontSize: '0.78rem', fontWeight: 800 }}
                                                pendingLabel="Purging..."
                                            >
                                                🗑️ Permanent Purge
                                            </ConfirmSubmitButton>
                                        </form>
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
