import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import Link from 'next/link'
import { toggleFavorite } from '@/app/actions/favorite'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'

export const dynamic = 'force-dynamic'

export default async function FavoritesPage() {
    let session = null
    try {
        session = await getSession()
    } catch (e) {
        // Silent
    }
    if (!session) return <div>Unauthorized</div>

    let favorites: any[] = []
    try {
        favorites = await prisma.favorite.findMany({
            where: { userId: session.userId },
            include: {
                ad: {
                    include: { user: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        }) || []
    } catch (err) {
        console.error('Error fetching favorites in FavoritesPage:', err)
    }

    return (
        <div className="animate-slide-up" style={{ width: '100%', paddingBottom: '2rem' }}>
            <div
                className="dashboard-hero-banner"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.6rem',
                    borderRadius: '15px',
                    marginBottom: '0.7rem',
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
                        <span>❤️ Saved Watchlist</span>
                    </div>
                    <h1 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.75rem)', fontWeight: 900, marginBottom: '0.15rem', color: 'hsl(var(--text-primary))' }}>
                        My Saved Listings ({favorites.length})
                    </h1>
                    <p style={{ color: 'var(--muted)', fontSize: '0.86rem', margin: 0 }}>
                        Review or contact sellers on products, storefronts, and RFQs you bookmarked for later.
                    </p>
                </div>
                <Link href="/ads" className="btn btn-secondary btn-sm" style={{ borderRadius: '999px', fontWeight: 750, background: 'hsl(var(--bg-card))' }}>
                    Browse Marketplace &rarr;
                </Link>
            </div>

            {favorites.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                    <span style={{ fontSize: '3rem' }}>❤️</span>
                    <h3 style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>No Favorites Saved</h3>
                    <p style={{ marginBottom: '1.5rem', color: 'var(--muted)', fontSize: '0.95rem' }}>Bookmark products, seller storefronts, or buyer RFQs on NegoBid to track them here.</p>
                    <Link href="/businesses" className="btn btn-primary">Explore Sellers &amp; Products</Link>
                </div>
            ) : (
                <div className="ad-detail-similar-grid">
                    {favorites.map(fav => {
                        const ad = fav.ad
                        const images = parseImages(ad.images)
                        const image = images[0]
                        return (
                            <div key={fav.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0, borderRadius: '12px' }}>
                                <div style={{ height: 'clamp(120px, 30vw, 170px)', position: 'relative', background: 'hsl(var(--bg-surface))' }}>
                                    {image ? (
                                        <img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={ad.title} />
                                    ) : (
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted)', fontSize: '1.8rem' }}>📦</div>
                                    )}
                                    <span className="badge badge-primary" style={{ position: 'absolute', top: '0.45rem', left: '0.45rem', fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
                                        {ad.category}
                                    </span>
                                    {ad.status !== 'ACTIVE' && (
                                        <span className="badge badge-blue" style={{ position: 'absolute', top: '0.45rem', right: '0.45rem', fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
                                            {ad.status}
                                        </span>
                                    )}
                                </div>
                                <div style={{ padding: '0.85rem 0.95rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '0.35rem' }}>
                                    <h3 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '0.1rem 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.25 }}>
                                        {ad.title}
                                    </h3>
                                    <p style={{ fontSize: '0.74rem', color: 'var(--muted)', margin: 0 }}>By {ad.user?.name || 'Seller'}</p>
                                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: 'hsl(var(--primary-dark))', margin: '0.2rem 0' }}>
                                        {formatPrice(ad.price)}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.4rem', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid var(--border)', alignItems: 'center' }}>
                                        <Link href={`/ads/${ad.slug || ad.id}`} className="btn btn-secondary btn-sm" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.76rem', justifyContent: 'center' }}>
                                            View Details
                                        </Link>
                                        <form action={toggleFavorite.bind(null, ad.id)} style={{ flexShrink: 0 }}>
                                            <button type="submit" className="btn btn-sm" style={{ background: 'hsl(var(--danger) / 0.1)', color: 'hsl(var(--danger))', border: '1px solid hsl(var(--danger) / 0.25)', padding: '0.35rem 0.55rem', fontSize: '0.82rem' }} aria-label="Remove favorite">
                                                💔
                                            </button>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
