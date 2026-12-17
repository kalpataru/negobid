'use client'

import { useState } from 'react'
import Link from 'next/link'
import { slugify } from '@/lib/seo'
import styles from '@/app/home.module.css'
import { StateData } from '@/lib/india-data'

export interface StateItem {
  name: string
  cities?: string[]
  districts?: StateData['districts']
  count?: number
}

export interface MajorCityItem {
  name: string
  state: string
  count?: number
}

interface IndiaLocationHubProps {
  states: StateItem[]
  cities: MajorCityItem[]
  showCounts?: boolean
}

export default function IndiaLocationHub({
  states,
  cities,
  showCounts = false,
}: IndiaLocationHubProps) {
  const [activeTab, setActiveTab] = useState<'states' | 'cities'>('states')
  const [query, setQuery] = useState('')
  const [showAllStates, setShowAllStates] = useState(false)
  const [showAllCities, setShowAllCities] = useState(false)

  const trimmedQuery = query.trim().toLowerCase()
  const isFiltering = trimmedQuery.length > 0

  return (
    <div className={styles.geoHubShell}>
      {/* Top Bar: Segmented Switcher (States vs Major Cities) + Instant Filter */}
      <div className={styles.geoHubControls}>
        <div className={styles.geoTabBar} role="tablist" aria-label="Browse classifieds by States or Cities">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'states'}
            onClick={() => setActiveTab('states')}
            className={`${styles.geoTabBtn} ${activeTab === 'states' ? styles.geoTabBtnActive : ''}`}
          >
            <span aria-hidden="true">🗺️</span>
            <span>States &amp; UTs</span>
            <span className={styles.geoTabCount}>{states.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'cities'}
            onClick={() => setActiveTab('cities')}
            className={`${styles.geoTabBtn} ${activeTab === 'cities' ? styles.geoTabBtnActive : ''}`}
          >
            <span aria-hidden="true">🏙️</span>
            <span>Major Cities</span>
            <span className={styles.geoTabCount}>{cities.length}</span>
          </button>
        </div>

        <div className={styles.geoSearchInputWrap}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={styles.geoSearchSvg}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={
              activeTab === 'states'
                ? 'Quick filter state (e.g. Maharashtra, Odisha)...'
                : 'Quick filter city (e.g. Mumbai, Bengaluru, Bhubaneswar)...'
            }
            aria-label="Filter states or cities"
            className={styles.geoSearchInput}
          />
          {isFiltering && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear location filter"
              className={styles.geoSearchClear}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ── Panel 1: All 36 States & UTs (Always present in SSR DOM for 100% Search Engine Crawlability) ── */}
      <div
        role="tabpanel"
        aria-label="Explore Classified Ads by Indian State and Union Territory"
        className={activeTab !== 'states' ? styles.geoPanelHidden : ''}
      >
        <div className={styles.statesGrid}>
          {states.map((state, i) => {
            const matchesFilter =
              !isFiltering ||
              state.name.toLowerCase().includes(trimmedQuery) ||
              (state.cities || []).some(c => c.toLowerCase().includes(trimmedQuery)) ||
              (state.districts || []).some(d =>
                (typeof d === 'string' ? d : d.name || '').toLowerCase().includes(trimmedQuery)
              )

            let visibilityClass = ''
            if (!matchesFilter) {
              visibilityClass = ` ${styles.itemCollapsed}`
            } else if (!isFiltering && !showAllStates) {
              if (i >= 16) visibilityClass += ` ${styles.itemCollapsed}`
              if (i >= 6) visibilityClass += ` ${styles.itemMobileHidden}`
              if (i >= 8) visibilityClass += ` ${styles.itemTabletHidden}`
            }

            return (
              <Link
                key={state.name}
                href={`/ads/state/${slugify(state.name)}`}
                className={`${styles.stateCard}${visibilityClass}`}
                title={`Classified Ads in ${state.name}${
                  showCounts && typeof state.count === 'number' && state.count > 0
                    ? ` (${state.count} active ${state.count === 1 ? 'ad' : 'ads'})`
                    : ''
                }`}
              >
                <span className={styles.geoPinIcon} aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </span>
                <span className={styles.geoTextCol}>
                  <span className={styles.stateCardName}>{state.name}</span>
                  {showCounts && typeof state.count === 'number' && state.count > 0 ? (
                    <span className={styles.geoSubMeta}>
                      {state.count} active {state.count === 1 ? 'ad' : 'ads'}
                    </span>
                  ) : (
                    <span className={styles.geoSubMetaMuted}>
                      {state.districts?.length ? `${state.districts.length} districts` : 'Browse local'}
                    </span>
                  )}
                </span>
              </Link>
            )
          })}
        </div>

        {!isFiltering && states.length > 6 && (
          <div className={styles.expandBtnRow}>
            <button
              type="button"
              onClick={() => setShowAllStates(prev => !prev)}
              className={styles.expandTogglePill}
            >
              {showAllStates ? (
                <>Show Top 16 States &amp; UTs &uarr;</>
              ) : (
                <>View All {states.length} Indian States &amp; UTs &darr;</>
              )}
            </button>
          </div>
        )}
      </div>

      {/* ── Panel 2: Top 50 Major Indian Cities (Always present in SSR DOM for 100% Search Engine Crawlability) ── */}
      <div
        role="tabpanel"
        aria-label="Explore Classified Ads by Major Indian Cities"
        className={activeTab !== 'cities' ? styles.geoPanelHidden : ''}
      >
        <div className={styles.citiesGrid}>
          {cities.map((city, i) => {
            const matchesFilter =
              !isFiltering ||
              city.name.toLowerCase().includes(trimmedQuery) ||
              city.state.toLowerCase().includes(trimmedQuery)

            let visibilityClass = ''
            if (!matchesFilter) {
              visibilityClass = ` ${styles.itemCollapsed}`
            } else if (!isFiltering && !showAllCities) {
              if (i >= 16) visibilityClass += ` ${styles.itemCollapsed}`
              if (i >= 6) visibilityClass += ` ${styles.itemMobileHidden}`
              if (i >= 8) visibilityClass += ` ${styles.itemTabletHidden}`
            }

            return (
              <Link
                key={`${city.name}-${city.state}`}
                href={`/ads/state/${slugify(city.state)}/city/${slugify(city.name)}`}
                className={`${styles.cityCard}${visibilityClass}`}
                title={`Free Classifieds in ${city.name}, ${city.state}`}
              >
                <span className={styles.geoCityIcon} aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
                    <path d="M9 22v-4h6v4" />
                    <path d="M8 6h.01" />
                    <path d="M16 6h.01" />
                    <path d="M12 6h.01" />
                    <path d="M12 10h.01" />
                    <path d="M12 14h.01" />
                    <path d="M16 10h.01" />
                    <path d="M16 14h.01" />
                    <path d="M8 10h.01" />
                    <path d="M8 14h.01" />
                  </svg>
                </span>
                <span className={styles.geoTextCol}>
                  <span className={styles.cityCardName}>{city.name}</span>
                  <span
                    className={
                      showCounts && typeof city.count === 'number' && city.count > 0
                        ? styles.geoSubMeta
                        : styles.cityCardState
                    }
                  >
                    {showCounts && typeof city.count === 'number' && city.count > 0
                      ? `${city.count} ${city.count === 1 ? 'ad' : 'ads'} · ${city.state}`
                      : city.state}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>

        {!isFiltering && cities.length > 6 && (
          <div className={styles.expandBtnRow}>
            <button
              type="button"
              onClick={() => setShowAllCities(prev => !prev)}
              className={styles.expandTogglePill}
            >
              {showAllCities ? (
                <>Show Top 16 Metro Cities &uarr;</>
              ) : (
                <>View All {cities.length} Major Indian Cities &darr;</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
