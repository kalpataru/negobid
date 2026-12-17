'use client'

import { useState, useEffect, useRef } from 'react'
import { getRecentlyViewed, clearRecentlyViewed, ViewedAdItem } from './recently-viewed-tracker'
import AdCard from '@/components/ad-card'

export default function RecentlyViewedSection({ currentAdId }: { currentAdId?: string }) {
  const [items, setItems] = useState<ViewedAdItem[]>([])
  const [mounted, setMounted] = useState(false)
  const scrollerRef = useRef<HTMLDivElement | null>(null)

  const loadItems = () => {
    const list = getRecentlyViewed()
    const filtered = currentAdId ? list.filter(i => i.id !== currentAdId) : list
    setItems(filtered.slice(0, 10))
  }

  useEffect(() => {
    setMounted(true)
    loadItems()

    const handleUpdate = () => loadItems()
    window.addEventListener('recently_viewed_updated', handleUpdate)
    return () => window.removeEventListener('recently_viewed_updated', handleUpdate)
  }, [currentAdId])

  const scrollByCards = (dir: -1 | 1) => {
    if (!scrollerRef.current) return
    scrollerRef.current.scrollBy({ left: dir * 560, behavior: 'smooth' })
  }

  if (!mounted || items.length === 0) return null

  return (
    <section className="recently-viewed-section">
      <div className="recently-viewed-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
          <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>👀</span>
          <div>
            <h2 style={{ fontSize: 'clamp(1.15rem, 2.2vw, 1.45rem)', fontWeight: 850, margin: 0, letterSpacing: '-0.025em' }}>
              Recently Viewed Ads
            </h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: 0 }}>
              Swipe or scroll to revisit your latest {items.length} viewed {items.length === 1 ? 'listing' : 'listings'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
          {items.length > 2 && (
            <div className="hide-on-mobile" style={{ display: 'inline-flex', gap: '0.3rem' }}>
              <button
                type="button"
                onClick={() => scrollByCards(-1)}
                aria-label="Scroll recently viewed left"
                className="recently-viewed-arrow"
              >
                &lsaquo;
              </button>
              <button
                type="button"
                onClick={() => scrollByCards(1)}
                aria-label="Scroll recently viewed right"
                className="recently-viewed-arrow"
              >
                &rsaquo;
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={clearRecentlyViewed}
            style={{
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '999px',
              padding: '0.32rem 0.75rem',
              color: 'var(--muted)',
              fontSize: '0.75rem',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            Clear
          </button>
        </div>
      </div>

      <div ref={scrollerRef} className="recently-viewed-scroller">
        {items.map((item, idx) => (
          <div key={item.id} className="recently-viewed-card-slot">
            <AdCard
              ad={{
                id: item.id,
                slug: item.slug,
                title: item.title,
                price: item.price,
                category: item.category,
                image: item.image,
                location: item.location,
              }}
              index={idx}
              compact
            />
          </div>
        ))}
      </div>
    </section>
  )
}
