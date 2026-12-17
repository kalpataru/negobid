import Link from 'next/link'
import prisma from '@/lib/prisma'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import { slugify } from '@/lib/seo'

interface SimilarAdsProps {
  currentAdId: string
  category: string
  state?: string | null
  city?: string | null
}

export default async function SimilarAds({ currentAdId, category, state, city }: SimilarAdsProps) {
  let ads: any[] = []
  try {
    // Query similar ads matching category or location
    ads = await prisma.ad.findMany({
      where: {
        status: 'ACTIVE',
        id: { not: currentAdId },
        OR: [
          { category: category },
          ...(city ? [{ city: city }] : []),
          ...(state ? [{ state: state }] : [])
        ]
      },
      take: 4,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        price: true,
        slug: true,
        category: true,
        city: true,
        state: true,
        images: true,
        isFeatured: true
      }
    })
  } catch (err) {
    console.error('SimilarAds DB error:', err)
    return null
  }

  if (!ads || ads.length === 0) return null

  return (
    <section style={{ margin: '3.5rem 0 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 850, margin: 0, letterSpacing: '-0.02em' }}>
            Similar Recommendations
          </h2>
          <p style={{ margin: '0.2rem 0 0', color: 'var(--muted)', fontSize: '0.85rem' }}>
            More listings in {category} {city ? `around ${city}` : 'across India'}
          </p>
        </div>
        <Link href={`/ads/category/${slugify(category)}`} className="btn btn-secondary btn-sm">
          View All {category} &rarr;
        </Link>
      </div>

      <div className="ad-detail-similar-grid">
        {ads.map((ad) => {
          const images = parseImages(ad.images)
          const img = images[0]
          return (
            <Link
              key={ad.id}
              href={`/ads/${ad.slug || ad.id}`}
              className="card glass-hover animate-fade-in"
              style={{
                display: 'flex',
                flexDirection: 'column',
                padding: 0,
                overflow: 'hidden',
                textDecoration: 'none',
                color: 'inherit',
                borderRadius: '12px',
                border: '1.5px solid hsl(var(--border))',
                minWidth: 0
              }}
            >
              <div style={{ position: 'relative', height: 'clamp(120px, 30vw, 150px)', background: 'hsl(var(--bg-surface))', overflow: 'hidden' }}>
                {img ? (
                  <img src={img} alt={ad.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', color: 'var(--muted)' }}>
                    📷
                  </div>
                )}
                <span className="badge badge-primary" style={{ position: 'absolute', top: '0.45rem', left: '0.45rem', fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
                  {ad.category}
                </span>
                {ad.isFeatured && (
                  <span className="badge badge-featured" style={{ position: 'absolute', top: '0.45rem', right: '0.45rem', fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
                    ⭐ Boosted
                  </span>
                )}
              </div>
              <div style={{ padding: '0.75rem 0.85rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1 }}>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 750, margin: '0.1rem 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.25 }}>
                  {ad.title}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', marginTop: 'auto', paddingTop: '0.4rem', borderTop: '1px solid hsl(var(--border))' }}>
                  <span style={{ fontSize: '1rem', fontWeight: 850, color: 'hsl(var(--primary))' }}>
                    {formatPrice(ad.price)}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    📍 {ad.city || ad.state || 'India'}
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
