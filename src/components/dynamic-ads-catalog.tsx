'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import AdCard from '@/components/ad-card'
import styles from '@/app/ads/ads.module.css'

interface LiveSuggestions {
  keywords: string[]
  categories: { name: string; icon: string; slug: string }[]
  subcategories: { name: string; category: string; categorySlug: string }[]
  cities: { city: string; state: string; citySlug: string; stateSlug: string }[]
}

interface DynamicAdsCatalogProps {
  initialAds: any[]
  fallbackAds: any[]
  initialTotalCount: number
  initialSearch?: string
  activeCategory?: string
  activeCategoryIcon?: string
  activeSubcategories?: string[]
  activeState?: string
  activeCity?: string
  area?: string
  sub?: string
  minPrice?: string
  maxPrice?: string
  sort?: string
  stateMajorCities: string[]
  pvPath: string
  locationDisplay?: string
  targetSubject: string
  paginationNode?: React.ReactNode
}

const DEFAULT_TRENDING_SEARCHES = [
  'iPhone',
  'Used Car',
  '2 BHK Flat',
  'Laptop',
  'Bike & Scooter',
  'Furniture',
]

export default function DynamicAdsCatalog({
  initialAds,
  fallbackAds,
  initialTotalCount,
  initialSearch = '',
  activeCategory,
  activeCategoryIcon,
  activeSubcategories = [],
  activeState,
  activeCity,
  area,
  sub,
  minPrice,
  maxPrice,
  sort = 'newest',
  stateMajorCities,
  pvPath,
  locationDisplay,
  targetSubject,
  paginationNode,
}: DynamicAdsCatalogProps) {
  const [query, setQuery] = useState(initialSearch)
  const [serverAds, setServerAds] = useState<any[] | null>(null)
  const [serverCount, setServerCount] = useState<number | null>(null)
  const [liveSuggestions, setLiveSuggestions] = useState<LiveSuggestions | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setQuery(initialSearch)
    setServerAds(null)
    setServerCount(null)
  }, [initialSearch, activeCategory, activeState, activeCity, area, sub, minPrice, maxPrice, sort])

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFocused(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  // Instant client-side filtering on initialAds + fallbackAds for 0ms feedback while typing
  const instantFilteredAds = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    const trimmedInitial = initialSearch.trim().toLowerCase()
    if (trimmed === trimmedInitial || !trimmed) {
      return initialAds
    }
    const pool = initialAds.length > 0 ? initialAds : fallbackAds
    const tokens = trimmed.split(/\s+/).filter(Boolean)
    return pool.filter(ad => {
      const hay = `${ad.title || ''} ${ad.description || ''} ${ad.category || ''} ${ad.city || ''} ${ad.state || ''} ${ad.locality || ''} ${ad.location || ''}`.toLowerCase()
      return tokens.every(tok => hay.includes(tok))
    })
  }, [query, initialSearch, initialAds, fallbackAds])

  // Debounced live fetch from /api/ads/live-search as user types
  useEffect(() => {
    const trimmed = query.trim()
    const trimmedInitial = initialSearch.trim()

    if (trimmed === trimmedInitial) {
      setServerAds(null)
      setServerCount(null)
      if (!trimmed) setLiveSuggestions(null)
      setIsLoading(false)
      return
    }

    const controller = new AbortController()
    setIsLoading(true)

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams()
        if (trimmed) params.set('q', trimmed)
        if (activeCategory) params.set('category', activeCategory)
        if (activeState) params.set('state', activeState)
        if (activeCity) params.set('city', activeCity)
        if (area) params.set('area', area)
        if (sub) params.set('sub', sub)
        if (minPrice) params.set('minPrice', minPrice)
        if (maxPrice) params.set('maxPrice', maxPrice)
        if (sort) params.set('sort', sort)

        const res = await fetch(`/api/ads/live-search?${params.toString()}`, {
          signal: controller.signal,
        })
        if (res.ok) {
          const data = await res.json()
          setServerAds(data.ads || [])
          setServerCount(typeof data.totalCount === 'number' ? data.totalCount : (data.ads?.length || 0))
          setLiveSuggestions(data.suggestions || null)
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.error('Live ads search error:', err)
        }
      } finally {
        setIsLoading(false)
      }
    }, 160)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, initialSearch, activeCategory, activeState, activeCity, area, sub, minPrice, maxPrice, sort])

  const displayedAds = serverAds !== null ? serverAds : instantFilteredAds
  const displayedCount =
    serverCount !== null
      ? serverCount
      : query.trim() !== initialSearch.trim()
        ? instantFilteredAds.length
        : initialTotalCount

  const isLiveFiltered = query.trim() !== initialSearch.trim()

  const defaultQuickChips = useMemo(() => {
    if (activeSubcategories.length > 0) {
      return activeSubcategories.slice(0, 6)
    }
    return DEFAULT_TRENDING_SEARCHES
  }, [activeSubcategories])

  const showFloatingPopover =
    isFocused &&
    (query.trim().length === 0 ||
      (liveSuggestions &&
        (liveSuggestions.keywords.length > 0 ||
          liveSuggestions.categories.length > 0 ||
          liveSuggestions.subcategories.length > 0 ||
          liveSuggestions.cities.length > 0)))

  return (
    <div className={styles.dynamicCatalogWrap}>
      {/* ── Sleek, Minimalist Live Search Bar Above the Ads Panel ── */}
      <div className={styles.cleanSearchWrapper} ref={containerRef}>
        <form
          action={pvPath}
          onSubmit={() => setIsFocused(false)}
          className={styles.cleanSearchBar}
          role="search"
          aria-label="Search advertisements"
        >
          <span className={styles.cleanSearchIcon} aria-hidden="true">
            🔍
          </span>
          <input
            type="text"
            name="search"
            value={query}
            onFocus={() => setIsFocused(true)}
            onChange={e => {
              setQuery(e.target.value)
              setIsFocused(true)
            }}
            placeholder={
              activeCategory
                ? `Search in ${activeCategory}${locationDisplay ? ` (${locationDisplay})` : ''}...`
                : locationDisplay
                  ? `Search ads in ${locationDisplay}...`
                  : 'Search listings by title, brand, model, or city...'
            }
            className={styles.cleanSearchInput}
            autoComplete="off"
            aria-label="Search listings live as you type"
          />

          {area && <input type="hidden" name="area" value={area} />}
          {sub && <input type="hidden" name="sub" value={sub} />}
          {minPrice && <input type="hidden" name="minPrice" value={minPrice} />}
          {maxPrice && <input type="hidden" name="maxPrice" value={maxPrice} />}
          {sort && sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}

          <div className={styles.cleanSearchActions}>
            {isLoading ? (
              <span className={styles.cleanMatchPill}>⏳</span>
            ) : query.trim().length > 0 ? (
              <span className={styles.cleanMatchPillActive}>
                {displayedCount} {displayedCount === 1 ? 'ad' : 'ads'}
              </span>
            ) : null}

            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setServerAds(null)
                  setServerCount(null)
                }}
                className={styles.cleanClearBtn}
                title="Clear search"
                aria-label="Clear search query"
              >
                ✕
              </button>
            )}

            <button type="submit" className={styles.cleanSubmitBtn}>
              Search
            </button>
          </div>
        </form>

        {/* Clean Floating Suggestions Popover (Visible ONLY when input is focused) */}
        {showFloatingPopover && (
          <div className={styles.cleanPopover}>
            {query.trim().length === 0 ? (
              <div className={styles.cleanPopoverSection}>
                <span className={styles.cleanPopoverHeader}>
                  {activeCategory ? `Popular in ${activeCategory}` : 'Popular Searches'}
                </span>
                <div className={styles.cleanPopoverChips}>
                  {defaultQuickChips.map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setQuery(chip)
                        setIsFocused(false)
                      }}
                      className={styles.cleanPopoverChip}
                    >
                      🔍 {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {liveSuggestions?.keywords && liveSuggestions.keywords.length > 0 && (
                  <div className={styles.cleanPopoverSection}>
                    <span className={styles.cleanPopoverHeader}>Suggestions</span>
                    <div className={styles.cleanPopoverChips}>
                      {liveSuggestions.keywords.map(kw => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => {
                            setQuery(kw)
                            setIsFocused(false)
                          }}
                          className={styles.cleanPopoverChip}
                        >
                          🔍 {kw}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {liveSuggestions?.subcategories && liveSuggestions.subcategories.length > 0 && (
                  <div className={styles.cleanPopoverSection}>
                    <span className={styles.cleanPopoverHeader}>Subcategories</span>
                    <div className={styles.cleanPopoverChips}>
                      {liveSuggestions.subcategories.map(sc => (
                        <Link
                          key={`${sc.categorySlug}-${sc.name}`}
                          href={`/ads/category/${sc.categorySlug}?sub=${encodeURIComponent(sc.name)}`}
                          onClick={() => setIsFocused(false)}
                          className={styles.cleanPopoverChip}
                        >
                          🏷️ {sc.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {liveSuggestions?.categories && liveSuggestions.categories.length > 0 && (
                  <div className={styles.cleanPopoverSection}>
                    <span className={styles.cleanPopoverHeader}>Categories</span>
                    <div className={styles.cleanPopoverChips}>
                      {liveSuggestions.categories.map(cat => (
                        <Link
                          key={cat.slug}
                          href={`/ads/category/${cat.slug}`}
                          onClick={() => setIsFocused(false)}
                          className={styles.cleanPopoverChipAccent}
                        >
                          <span>{cat.icon}</span>
                          <span>{cat.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {liveSuggestions?.cities && liveSuggestions.cities.length > 0 && (
                  <div className={styles.cleanPopoverSection}>
                    <span className={styles.cleanPopoverHeader}>Locations</span>
                    <div className={styles.cleanPopoverChips}>
                      {liveSuggestions.cities.map(c => (
                        <Link
                          key={`${c.stateSlug}-${c.citySlug}`}
                          href={`/ads/state/${c.stateSlug}/city/${c.citySlug}`}
                          onClick={() => setIsFocused(false)}
                          className={styles.cleanPopoverChip}
                        >
                          📍 {c.city}, {c.state}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Dynamic Ads Grid Panel ── */}
      {displayedAds.length === 0 ? (
        <>
          <div className={styles.emptyState}>
            <span className={styles.emptyEmoji} style={{ fontSize: '2.4rem', marginBottom: '0.2rem', display: 'inline-block' }}>
              {activeCategoryIcon || '🔍'}
            </span>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 0.3rem' }}>
              {query.trim()
                ? `No active advertisements matched "${query.trim()}"`
                : sub
                  ? `No active listings found in "${sub}"`
                  : activeCategory && locationDisplay
                    ? `No active ${activeCategory} advertisements in ${locationDisplay} yet`
                    : activeCategory
                      ? `No active advertisements in ${activeCategory} right now`
                      : locationDisplay
                        ? `No active advertisements in ${locationDisplay} right now`
                        : 'No active listings matched your current filters'}
            </h2>
            <p style={{ color: 'var(--muted)', maxWidth: '540px', margin: '0 auto 0.9rem', fontSize: '0.86rem', lineHeight: 1.55 }}>
              {query.trim()
                ? 'Try a different keyword or click one of the popular searches below.'
                : activeCategory || locationDisplay
                  ? `Have something to offer in ${targetSubject}? Post a free advertisement in under 60 seconds to reach local buyers across ${stateMajorCities.slice(0, 5).join(', ')}.`
                  : 'Try removing one or more filters, broadening your price range, or exploring related categories below.'}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem', justifyContent: 'center', marginBottom: '0.9rem' }}>
              {defaultQuickChips.map(term => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className={styles.cleanPopoverChip}
                >
                  🔍 {term}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '0.5rem 1.15rem', fontWeight: 750 }}
                >
                  ✕ Clear Search
                </button>
              )}
              <Link href="/dashboard/user/post" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 1.25rem', fontWeight: 800 }}>
                + Post Free Ad
              </Link>
              {(activeCategory || activeState || activeCity || area || initialSearch || sub || minPrice || maxPrice) && (
                <Link href="/ads" className="btn btn-secondary btn-sm" style={{ padding: '0.5rem 1.15rem', fontWeight: 700 }}>
                  Browse All Categories
                </Link>
              )}
            </div>
          </div>

          {fallbackAds.length > 0 && (
            <div style={{ marginTop: '1.1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 850, margin: 0 }}>
                  Recently Added Advertisements Across India
                </h2>
                <Link href="/ads" style={{ fontSize: '0.8rem', fontWeight: 750, color: 'hsl(var(--primary))' }}>
                  View All Listings &rarr;
                </Link>
              </div>
              <div className={styles.adGrid}>
                {fallbackAds.map((ad, i) => (
                  <AdCard key={ad.id} ad={ad} index={i} />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.adGrid}>
            {displayedAds.map((ad, i) => (
              <AdCard key={ad.id} ad={ad} index={i} />
            ))}
          </div>

          {!isLiveFiltered && paginationNode}
        </>
      )}
    </div>
  )
}
