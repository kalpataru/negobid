'use client'

import { useState } from 'react'
import Link from 'next/link'
import { slugify } from '@/lib/seo'
import styles from '@/app/home.module.css'

export interface CategoryItem {
  name: string
  displayLabel?: string
  icon: string
  color?: string
  description?: string
  count?: number
  isHot?: boolean
}

interface CategoryGridProps {
  categories: CategoryItem[]
  showCounts?: boolean
}

export default function CategoryGrid({ categories, showCounts = false }: CategoryGridProps) {
  const [showAll, setShowAll] = useState(false)

  return (
    <div>
      <div className={styles.categoryGrid}>
        {categories.map((cat, i) => {
          let visibilityClass = ''
          if (!showAll) {
            if (i >= 16) visibilityClass += ` ${styles.itemCollapsed}`
            if (i >= 6) visibilityClass += ` ${styles.itemMobileHidden}`
            if (i >= 8) visibilityClass += ` ${styles.itemTabletHidden}`
          }

          const accentColor = cat.color || '#1d4ed8'
          const hasAds = showCounts && typeof cat.count === 'number' && cat.count > 0
          const isB2bCore =
            cat.name === 'Packaging, Printing & Branding' ||
            cat.name === 'Industrial, Machinery & Raw Materials' ||
            cat.name === 'Wholesale, Apparel & FMCG' ||
            cat.name === 'B2B Services, IT & Agencies'

          return (
            <Link
              key={cat.name}
              href={`/ads/category/${slugify(cat.name)}`}
              className={`${styles.categoryCard} animate-fade-in${visibilityClass}`}
              style={
                {
                  animationDelay: `${(i % 12) * 18}ms`,
                  '--cat-accent': accentColor,
                } as React.CSSProperties
              }
              title={
                hasAds
                  ? `${cat.name} (${cat.count} ${cat.count === 1 ? 'listing' : 'listings'})`
                  : `${cat.displayLabel || cat.name} Sellers & RFQs`
              }
            >
              <span
                className={styles.categoryIconOrb}
                style={{
                  background: `color-mix(in srgb, ${accentColor} 13%, transparent)`,
                  borderColor: `color-mix(in srgb, ${accentColor} 26%, transparent)`,
                }}
              >
                <span className={styles.categoryEmoji}>{cat.icon}</span>
              </span>

              <span className={styles.categoryName}>{cat.displayLabel || cat.name}</span>

              {hasAds ? (
                <span className={styles.categoryCountPill}>
                  {cat.count} {cat.count === 1 ? 'listing' : 'listings'}
                </span>
              ) : isB2bCore ? (
                <span className={styles.categoryCountPill}>⚡ High Demand</span>
              ) : (
                <span className={styles.categoryExploreCue}>Source &rsaquo;</span>
              )}
            </Link>
          )
        })}
      </div>

      {categories.length > 6 && (
        <div className={styles.expandBtnRow}>
          <button
            type="button"
            onClick={() => setShowAll(prev => !prev)}
            className={styles.expandTogglePill}
          >
            {showAll ? (
              <>Show Top 16 Popular Categories &uarr;</>
            ) : (
              <>Explore All {categories.length} Categories &darr;</>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
