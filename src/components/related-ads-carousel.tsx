'use client'

import { useRef } from 'react'
import Link from 'next/link'
import AdCard from '@/components/ad-card'

interface RelatedAdsCarouselProps {
  ads: any[]
  category: string
  categoryHref: string
  heading: string
}

export default function RelatedAdsCarousel({
  ads,
  category,
  categoryHref,
  heading,
}: RelatedAdsCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null)

  if (!ads || ads.length === 0) return null

  const scrollByCards = (dir: -1 | 1) => {
    if (!scrollerRef.current) return
    scrollerRef.current.scrollBy({ left: dir * 560, behavior: 'smooth' })
  }

  return (
    <section
      className="recently-viewed-section"
      style={{
        marginTop: '2.5rem',
        paddingTop: '1.75rem',
        borderTop: '1px solid hsl(var(--border))',
      }}
    >
      <div className="recently-viewed-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
          <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>🏷️</span>
          <div>
            <h2
              style={{
                fontSize: 'clamp(1.15rem, 2.3vw, 1.48rem)',
                fontWeight: 850,
                margin: 0,
                letterSpacing: '-0.025em',
              }}
            >
              {heading}
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0 }}>
              Swipe or scroll horizontally to explore {ads.length} similar{' '}
              {ads.length === 1 ? 'listing' : 'listings'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {ads.length > 2 && (
            <div className="hide-on-mobile" style={{ display: 'inline-flex', gap: '0.3rem' }}>
              <button
                type="button"
                onClick={() => scrollByCards(-1)}
                aria-label="Scroll related ads left"
                className="recently-viewed-arrow"
              >
                &lsaquo;
              </button>
              <button
                type="button"
                onClick={() => scrollByCards(1)}
                aria-label="Scroll related ads right"
                className="recently-viewed-arrow"
              >
                &rsaquo;
              </button>
            </div>
          )}

          <Link
            href={categoryHref}
            style={{
              background: 'hsl(var(--primary) / 0.1)',
              border: '1px solid hsl(var(--primary) / 0.25)',
              borderRadius: '999px',
              padding: '0.34rem 0.85rem',
              color: 'hsl(var(--primary))',
              fontSize: '0.76rem',
              fontWeight: 800,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            View All {category} &rarr;
          </Link>
        </div>
      </div>

      <div ref={scrollerRef} className="recently-viewed-scroller">
        {ads.map((simAd, idx) => (
          <div key={simAd.id} className="recently-viewed-card-slot">
            <AdCard ad={simAd} index={idx} compact />
          </div>
        ))}
      </div>
    </section>
  )
}
