'use client'

import { useState } from 'react'
import Link from 'next/link'
import { slugify } from '@/lib/seo'
import styles from '@/app/home.module.css'

export interface MajorCityItem {
  name: string
  state: string
  count?: number
}

interface CityGridProps {
  cities: MajorCityItem[]
  showCounts?: boolean
}

export default function CityGrid({ cities, showCounts = false }: CityGridProps) {
  const [showAll, setShowAll] = useState(false)

  return (
    <div>
      <div className={styles.citiesGrid}>
        {cities.map((city, i) => {
          let visibilityClass = ''
          if (!showAll) {
            if (i >= 16) visibilityClass += ` ${styles.itemCollapsed}`
            if (i >= 6) visibilityClass += ` ${styles.itemMobileHidden}`
            if (i >= 8) visibilityClass += ` ${styles.itemTabletHidden}`
          }

          return (
            <Link
              key={`${city.name}-${city.state}`}
              href={`/ads/state/${slugify(city.state)}/city/${slugify(city.name)}`}
              className={`${styles.cityCard} animate-fade-in${visibilityClass}`}
              style={{ animationDelay: `${(i % 12) * 16}ms` }}
              title={`Classified Ads in ${city.name}, ${city.state}${showCounts && typeof city.count === 'number' && city.count > 0 ? ` (${city.count} ${city.count === 1 ? 'ad' : 'ads'})` : ''}`}
            >
              <span className={styles.geoCityIcon}>🏙️</span>
              <span className={styles.geoTextCol}>
                <span className={styles.cityCardName}>{city.name}</span>
                <span className={styles.cityCardState}>
                  {showCounts && typeof city.count === 'number' && city.count > 0
                    ? `${city.count} ${city.count === 1 ? 'ad' : 'ads'} · ${city.state}`
                    : city.state}
                </span>
              </span>
            </Link>
          )
        })}
      </div>

      {cities.length > 6 && (
        <div className={styles.expandBtnRow}>
          <button
            type="button"
            onClick={() => setShowAll(prev => !prev)}
            className={styles.expandTogglePill}
          >
            {showAll ? (
              <>Show Less Cities (2 Lines) ↑</>
            ) : (
              <>Show All {cities.length} Major Cities ↓</>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
