'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  CATEGORIES_DATA,
  HOT_BROWSE_TOPICS,
  PUBLIC_AD_COUNT_THRESHOLD,
  type HotBrowseTopic,
  type RankedSidebarCategory,
} from '@/lib/categories-data'
import { indianStates } from '@/lib/india-data'
import { slugify, getStateForCity } from '@/lib/seo'
import styles from '@/app/ads/ads.module.css'

interface AdsSidebarFiltersProps {
  activeCategory?: string
  activeTopicSlug?: string
  activeState?: string
  activeCity?: string
  area?: string
  sub?: string
  search?: string
  minPrice?: string
  maxPrice?: string
  sort?: string
  sidebarCategories: RankedSidebarCategory[]
  totalMarketplaceAds?: number
  subcategories: string[]
  stateMajorCities: string[]
  pvPath: string
}

export default function AdsSidebarFilters({
  activeCategory,
  activeTopicSlug,
  activeState,
  activeCity,
  area,
  sub,
  search,
  minPrice,
  maxPrice,
  sort = 'newest',
  sidebarCategories,
  totalMarketplaceAds = 0,
  subcategories,
  stateMajorCities,
  pvPath,
}: AdsSidebarFiltersProps) {
  const router = useRouter()
  const [showAllCats, setShowAllCats] = useState(false)
  const showPublicCounts = totalMarketplaceAds >= PUBLIC_AD_COUNT_THRESHOLD

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const finalCategory = overrides.hasOwnProperty('category') ? overrides.category : activeCategory
    const finalTopic = overrides.hasOwnProperty('topic') ? overrides.topic : activeTopicSlug
    const finalCity = overrides.hasOwnProperty('city') ? overrides.city : activeCity
    const finalState = overrides.hasOwnProperty('state')
      ? overrides.state
      : activeState || (finalCity ? getStateForCity(finalCity) : undefined)

    let path = '/ads'
    if (finalCategory) path += `/category/${slugify(finalCategory)}`
    if (finalTopic) path += `/topic/${finalTopic}`
    if (finalState) path += `/state/${slugify(finalState)}`
    if (finalCity) path += `/city/${slugify(finalCity)}`

    const p = new URLSearchParams()
    const currentSearch = overrides.hasOwnProperty('search') ? overrides.search : search
    const currentArea = overrides.hasOwnProperty('area') ? overrides.area : area
    const currentSub = overrides.hasOwnProperty('sub') ? overrides.sub : sub
    const currentMin = overrides.hasOwnProperty('minPrice') ? overrides.minPrice : minPrice
    const currentMax = overrides.hasOwnProperty('maxPrice') ? overrides.maxPrice : maxPrice
    const currentSort = overrides.hasOwnProperty('sort') ? overrides.sort : sort

    if (currentSearch) p.set('search', currentSearch)
    if (currentArea) p.set('area', currentArea)
    if (currentSub) p.set('sub', currentSub)
    if (currentMin) p.set('minPrice', currentMin)
    if (currentMax) p.set('maxPrice', currentMax)
    if (currentSort && currentSort !== 'newest') p.set('sort', currentSort)

    const queryString = p.toString()
    return path + (queryString ? `?${queryString}` : '')
  }

  // Uses clean indexable /topic/<slug> paths while preserving active State/City filters
  const buildHotTopicHref = (topic: HotBrowseTopic) => {
    return buildUrl({
      category: topic.category,
      topic: topic.topicSlug || undefined,
      sub: undefined,
      search: undefined,
    })
  }

  const isHotTopicActive = (topic: HotBrowseTopic) => {
    if (topic.topicSlug) {
      return activeTopicSlug === topic.topicSlug
    }
    return (
      Boolean(topic.category) &&
      activeCategory?.toLowerCase() === topic.category?.toLowerCase() &&
      !activeTopicSlug &&
      !sub &&
      !search
    )
  }

  const fallbackCategories: RankedSidebarCategory[] =
    sidebarCategories.length > 0
      ? sidebarCategories
      : CATEGORIES_DATA.map((c, idx) => ({
          name: c.name,
          displayLabel: c.name === 'Vehicles' ? 'Cars & Vehicles' : c.name,
          icon: c.icon,
          color: c.color,
          count: 0,
          isHot: idx < 3,
        }))

  const orderedCategories = [...fallbackCategories]
  if (
    activeCategory &&
    !orderedCategories.slice(0, 10).some(c => c.name === activeCategory)
  ) {
    const idx = orderedCategories.findIndex(c => c.name === activeCategory)
    if (idx > -1) {
      const [picked] = orderedCategories.splice(idx, 1)
      orderedCategories.unshift(picked)
    }
  }
  // Keep all 37 category links rendered in SSR DOM (collapsing >10 via CSS) so search engines retain full internal link equity
  const visibleCategories = orderedCategories

  const hasAnyFilter = Boolean(
    activeCategory ||
      activeTopicSlug ||
      search ||
      activeState ||
      activeCity ||
      area ||
      sub ||
      minPrice ||
      maxPrice
  )

  return (
    <div className={`${styles.filterCard} glass`}>
      <div className={styles.filterHeaderRow}>
        <h2 className={styles.filterTitle}>📂 Browse &amp; Refine</h2>
        {hasAnyFilter && (
          <Link href="/ads" className={styles.resetAllLink}>
            ✕ Reset
          </Link>
        )}
      </div>

      {/* 1. Ranked Category Navigation (Ordered by Ads Count + Real Estate, Cars & Jobs on Top) */}
      <div className={styles.filterGroup}>
        <label className={styles.filterLabel}>Top Categories</label>
        <div className={styles.categoryNavList}>
          <Link
            href={buildUrl({ category: undefined, topic: undefined, sub: undefined, search: undefined })}
            className={`${styles.catNavItem} ${
              !activeCategory && !activeTopicSlug && !search ? styles.catNavItemActive : ''
            }`}
          >
            <span className={styles.catNavIcon}>🌐</span>
            <span className={styles.catNavText}>All Marketplace Ads</span>
            {showPublicCounts && totalMarketplaceAds > 0 && (
              <span className={styles.catNavCountBadge}>{totalMarketplaceAds}</span>
            )}
          </Link>

          {visibleCategories.map((cat, index) => {
            const isSelected = activeCategory === cat.name && !activeTopicSlug
            const showHotBadge =
              !isSelected &&
              (cat.name === 'Real Estate' ||
                cat.name === 'Vehicles' ||
                cat.name === 'Jobs' ||
                (index < 3 && cat.count > 0))

            const isCollapsedExtra = !showAllCats && index >= 10 && !isSelected

            return (
              <Link
                key={cat.name}
                href={buildUrl({ category: cat.name, topic: undefined, sub: undefined, search: undefined })}
                style={isCollapsedExtra ? { display: 'none' } : undefined}
                className={`${styles.catNavItem} ${isSelected ? styles.catNavItemActive : ''} ${
                  showHotBadge ? styles.catNavItemPriority : ''
                }`}
              >
                <span className={styles.catNavIcon}>{cat.icon}</span>
                <span className={styles.catNavText}>{cat.displayLabel}</span>
                <span className={styles.catNavMetaRight}>
                  {showHotBadge && <span className={styles.catNavHotTag}>HOT</span>}
                  {showPublicCounts && cat.count > 0 && (
                    <span className={styles.catNavCountBadge}>{cat.count}</span>
                  )}
                </span>
              </Link>
            )
          })}
        </div>

        {orderedCategories.length > 10 && (
          <button
            type="button"
            onClick={() => setShowAllCats(prev => !prev)}
            className={styles.showMoreCatsBtn}
          >
            {showAllCats
              ? 'Show Top 10 Categories ↑'
              : `+ Explore All ${orderedCategories.length} Categories ↓`}
          </button>
        )}
      </div>

      {/* 2. Highlighted Hot Topics (100% Indexable Clean Paths!) */}
      <div className={styles.hotTopicsBox}>
        <div className={styles.hotTopicsHeader}>
          <span className={styles.hotTopicsTitle}>🔥 Hot Topics</span>
          <span className={styles.hotTopicsBadge}>Quick Browse</span>
        </div>
        <div className={styles.hotTopicsGrid}>
          {HOT_BROWSE_TOPICS.map(topic => {
            const active = isHotTopicActive(topic)
            return (
              <Link
                key={topic.id}
                href={buildHotTopicHref(topic)}
                className={`${styles.hotTopicPill} ${
                  active ? styles.hotTopicPillActive : ''
                } ${topic.isTop ? styles.hotTopicPillStar : ''}`}
              >
                <span aria-hidden="true">{topic.icon}</span>
                <span>{topic.label}</span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* 3. Subcategories Filter (when a category is active) */}
      {subcategories.length > 0 && (
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel}>{activeCategory} Type</label>
          <div className={styles.filterChips}>
            <Link
              href={buildUrl({ sub: undefined, topic: undefined })}
              className={`${styles.chip} ${!sub && !activeTopicSlug ? styles.chipActive : ''}`}
            >
              All
            </Link>
            {subcategories.map(subName => (
              <Link
                key={subName}
                href={buildUrl({ sub: subName, topic: undefined })}
                className={`${styles.chip} ${sub === subName ? styles.chipActive : ''}`}
              >
                {subName}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 4. Compact Location Selectors (State & City Dropdowns + Top City Quick Pills) */}
      <div className={styles.filterGroup}>
        <label className={styles.filterLabel}>Location (State &amp; City)</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <select
            value={activeState || ''}
            onChange={e => {
              const newState = e.target.value || undefined
              router.push(buildUrl({ state: newState, city: undefined, area: undefined }))
            }}
            className={styles.filterSelect}
            aria-label="Filter by State or Union Territory"
          >
            <option value="">🇮🇳 All States &amp; UTs (36)</option>
            {indianStates.map(s => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={activeCity || ''}
            onChange={e => {
              const newCity = e.target.value || undefined
              router.push(buildUrl({ city: newCity, area: undefined }))
            }}
            className={styles.filterSelect}
            aria-label="Filter by City"
          >
            <option value="">
              🏙️ {activeState ? `All Cities in ${activeState}` : 'All Major Indian Cities'}
            </option>
            {stateMajorCities.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Top 6 Quick City Pills */}
        <div className={styles.filterChips} style={{ marginTop: '0.2rem' }}>
          {stateMajorCities.slice(0, 6).map(c => (
            <Link
              key={c}
              href={buildUrl({ city: activeCity?.toLowerCase() === c.toLowerCase() ? undefined : c, area: undefined })}
              className={`${styles.chip} ${activeCity?.toLowerCase() === c.toLowerCase() ? styles.chipActive : ''}`}
            >
              📍 {c}
            </Link>
          ))}
        </div>
      </div>

      {/* 5. Compact Price Budget */}
      <div className={styles.filterGroup}>
        <label className={styles.filterLabel}>Price Budget (₹)</label>
        <div className={styles.budgetGrid}>
          {[
            { label: 'Any', min: undefined, max: undefined },
            { label: '< ₹5k', min: undefined, max: '5000' },
            { label: '₹5k–₹25k', min: '5000', max: '25000' },
            { label: '₹25k–₹1L', min: '25000', max: '100000' },
            { label: '₹1L–₹5L', min: '100000', max: '500000' },
            { label: '₹5L+', min: '500000', max: undefined },
          ].map((bracket, idx) => {
            const isActive = minPrice === bracket.min && maxPrice === bracket.max
            return (
              <Link
                key={idx}
                href={buildUrl({ minPrice: bracket.min, maxPrice: bracket.max })}
                className={`${styles.budgetChip} ${isActive ? styles.chipActive : ''}`}
              >
                {bracket.label}
              </Link>
            )
          })}
        </div>

        <form action={pvPath} className={styles.priceRange}>
          <input
            type="number"
            name="minPrice"
            placeholder="Min ₹"
            defaultValue={minPrice}
            className={styles.filterInput}
            min={0}
          />
          <span className={styles.priceSep}>–</span>
          <input
            type="number"
            name="maxPrice"
            placeholder="Max ₹"
            defaultValue={maxPrice}
            className={styles.filterInput}
            min={0}
          />
          {search && <input type="hidden" name="search" value={search} />}
          {area && <input type="hidden" name="area" value={area} />}
          {sub && <input type="hidden" name="sub" value={sub} />}
          {sort && sort !== 'newest' && <input type="hidden" name="sort" value={sort} />}
          <button type="submit" className={`btn btn-secondary btn-sm ${styles.priceApplyBtn}`}>
            Go
          </button>
        </form>
      </div>
    </div>
  )
}
