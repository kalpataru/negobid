'use client'

import { useState } from 'react'
import Link from 'next/link'
import { slugify } from '@/lib/seo'
import styles from '@/app/home.module.css'
import { StateData } from '@/lib/india-data'

export interface StateItem extends StateData {
  count?: number
}

interface LocationGridProps {
  states: StateItem[]
  showCounts?: boolean
}

export default function LocationGrid({ states, showCounts = false }: LocationGridProps) {
  const [showAll, setShowAll] = useState(false)

  return (
    <div>
      <div className={styles.statesGrid}>
        {states.map((state, i) => {
          let visibilityClass = ''
          if (!showAll) {
            if (i >= 16) visibilityClass += ` ${styles.itemCollapsed}`
            if (i >= 6) visibilityClass += ` ${styles.itemMobileHidden}`
            if (i >= 8) visibilityClass += ` ${styles.itemTabletHidden}`
          }

          return (
            <Link
              key={state.name}
              href={`/ads/state/${slugify(state.name)}`}
              className={`${styles.stateCard} animate-fade-in${visibilityClass}`}
              style={{ animationDelay: `${(i % 12) * 18}ms` }}
              title={`${state.name}${showCounts && typeof state.count === 'number' && state.count > 0 ? ` (${state.count} ${state.count === 1 ? 'ad' : 'ads'})` : ''}`}
            >
              <span className={styles.geoPinIcon}>📍</span>
              <span className={styles.geoTextCol}>
                <span className={styles.stateCardName}>{state.name}</span>
                {showCounts && typeof state.count === 'number' && state.count > 0 ? (
                  <span className={styles.geoSubMeta}>
                    {state.count} active {state.count === 1 ? 'listing' : 'listings'}
                  </span>
                ) : (
                  <span className={styles.geoSubMetaMuted}>
                    {state.districts?.length ? `${state.districts.length} districts` : 'Explore ads'}
                  </span>
                )}
              </span>
            </Link>
          )
        })}
      </div>

      {states.length > 6 && (
        <div className={styles.expandBtnRow}>
          <button
            type="button"
            onClick={() => setShowAll(prev => !prev)}
            className={styles.expandTogglePill}
          >
            {showAll ? (
              <>Show Less States (2 Lines) ↑</>
            ) : (
              <>Show All {states.length} States &amp; UTs ↓</>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
