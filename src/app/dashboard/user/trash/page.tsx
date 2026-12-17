import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { restoreAd } from '@/app/actions/ad'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'

export const dynamic = 'force-dynamic'

export default async function UserTrashPage() {
    let session = null
    try {
        session = await getSession()
    } catch (e) {
        // Silent
    }
    if (!session) redirect('/auth/login')

    let trashedAds: any[] = []
    try {
        trashedAds = await prisma.ad.findMany({
            where: {
                userId: session.userId,
                status: 'TRASHED'
            },
            orderBy: { deletedAt: 'desc' }
        }) || []
    } catch (err) {
        console.error('Error fetching trashed ads in UserTrashPage:', err)
    }

    return (
        <div className="animate-slide-up" style={{ width: '100%', minWidth: 0, paddingBottom: '2rem' }}>
            <div
                className="dashboard-hero-banner"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.7rem',
                    gap: '0.6rem',
                    flexWrap: 'wrap',
                    borderRadius: '15px',
                }}
            >
                <div>
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.38rem',
                            padding: '0.16rem 0.6rem',
                            borderRadius: '999px',
                            background: 'hsl(var(--primary) / 0.12)',
                            color: 'hsl(var(--primary))',
                            fontSize: '0.7rem',
                            fontWeight: 850,
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            marginBottom: '0.3rem',
                        }}
                    >
                        <span>🗑️ 30-Day Recovery</span>
                    </div>
                    <h1 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.75rem)', margin: 0, fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                        My Trash Can ({trashedAds.length})
                    </h1>
                    <p style={{ color: 'var(--muted)', fontSize: '0.86rem', marginTop: '0.2rem', marginBottom: 0 }}>
                        Deleted listings are held here for 30 days before permanent deletion. Restore them anytime in 1 click.
                    </p>
                </div>
                <Link href="/dashboard/user/ads" className="btn btn-secondary btn-sm" style={{ borderRadius: '999px', fontWeight: 750, background: 'hsl(var(--bg-card))' }}>
                    &larr; My Listings
                </Link>
            </div>

            {trashedAds.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--muted)' }}>
                    <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>✨</span>
                    <h3>Your trash is empty</h3>
                    <p style={{ fontSize: '0.9rem' }}>Listings you delete will appear here for 30 days.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {trashedAds.map(ad => {
                        const images = parseImages(ad.images)
                        const img = images[0] || 'https://via.placeholder.com/150'
                        const deletedDate = ad.deletedAt ? new Date(ad.deletedAt) : new Date(ad.updatedAt)
                        const elapsedDays = Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
                        const daysLeft = Math.max(0, 30 - elapsedDays)

                        return (
                            <div key={ad.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', gap: '0.75rem', flexWrap: 'wrap', minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: '1 1 240px' }}>
                                    <img src={img} alt={ad.title} style={{ width: '52px', height: '52px', objectFit: 'cover', borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <h3 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 0.15rem 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {ad.title}
                                        </h3>
                                        <div style={{ fontSize: '0.74rem', color: 'var(--muted)', display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                            <span>📂 {ad.category}</span>
                                            <span>•</span>
                                            <span style={{ fontWeight: 750, color: 'hsl(var(--primary))' }}>{formatPrice(ad.price)}</span>
                                            <span>•</span>
                                            <span>📅 {deletedDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginLeft: 'auto' }}>
                                    <span className="badge badge-primary" style={{ fontSize: '0.7rem', background: daysLeft < 5 ? 'hsl(var(--danger) / 0.15)' : 'hsl(var(--primary) / 0.1)', color: daysLeft < 5 ? 'hsl(var(--danger))' : 'hsl(var(--primary))' }}>
                                        ⏳ {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
                                    </span>

                                    <form action={restoreAd.bind(null, ad.id)}>
                                        <button type="submit" className="btn btn-primary btn-sm" style={{ fontWeight: 700, padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}>
                                            ⚡ Restore
                                        </button>
                                    </form>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
