'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import styles from '@/app/home.module.css'
import { CATEGORIES_DATA, CategoryMeta } from '@/lib/categories-data'
import { indianStates, StateData } from '@/lib/india-data'
import { formatPrice } from '@/lib/formatters'
import { parseNaturalQuery } from '@/lib/search-parser'
import { slugify, getStateForCity, getCityFromSlug } from '@/lib/seo'
import { trackClientEvent } from '@/lib/client-analytics'

  interface SuggestionAd {
  id: string
  listingType?: string | null
  title: string
  companyName?: string | null
  price: number
  currencyCode?: string | null
  budgetMin?: number | null
  budgetMax?: number | null
  slug?: string | null
  category: string
  city?: string | null
  state?: string | null
}

interface SuggestionSeller {
  id: string
  handle: string
  displayName: string
  businessType?: string | null
  hasGst?: boolean
}

interface SuggestionResult {
  categories: string[]
  locations: string[]
  sellers?: SuggestionSeller[]
  ads: SuggestionAd[]
}

interface LiveSearchBarProps {
  categories?: (CategoryMeta | string)[]
  states?: StateData[]
}

const POPULAR_FALLBACK_CITIES: { city: string; state: string }[] = [
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Bhubaneswar', state: 'Odisha' },
  { city: 'Noida', state: 'Uttar Pradesh' },
  { city: 'Gurugram', state: 'Haryana' },
  { city: 'Chandigarh', state: 'Chandigarh' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Indore', state: 'Madhya Pradesh' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { city: 'Guwahati', state: 'Assam' },
  { city: 'Ranchi', state: 'Jharkhand' },
  { city: 'Raipur', state: 'Chhattisgarh' },
  { city: 'Dehradun', state: 'Uttarakhand' },
]

export default function LiveSearchBar({
  categories = CATEGORIES_DATA,
  states = indianStates,
}: LiveSearchBarProps) {
  const router = useRouter()
  const [searchMode, setSearchMode] = useState<'SELLER_BUSINESS' | 'BUYER_REQUIREMENT' | 'ALL'>('SELLER_BUSINESS')
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedState, setSelectedState] = useState('')
  const [selectedPlace, setSelectedPlace] = useState('') // format: '' | 'city:Bengaluru' | 'area:Bengaluru::Indiranagar'
  const [customAreaMode, setCustomAreaMode] = useState(false)
  const [customAreaInput, setCustomAreaInput] = useState('')
  const [detectedNearbyArea, setDetectedNearbyArea] = useState<{
    city: string
    subLocality?: string
  } | null>(null)

  const [isDetectingLocation, setIsDetectingLocation] = useState(false)
  const [locationStatus, setLocationStatus] = useState<string | null>(null)

  const [suggestions, setSuggestions] = useState<SuggestionResult | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const customInputRef = useRef<HTMLInputElement>(null)

  // Cities belonging to currently selected State
  const stateCities = useMemo(() => {
    if (!selectedState) return []
    const st = states.find(s => s.name === selectedState)
    if (!st) return []
    const set = new Set<string>()
    if (st.cities && st.cities.length > 0) {
      st.cities.forEach(c => set.add(c))
    }
    st.districts?.forEach(d => {
      d.cities?.forEach(c => set.add(c))
      set.add(d.name)
    })
    return Array.from(set)
  }, [selectedState, states])

  // Debounced search query fetching
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setSuggestions(null)
      setIsOpen(false)
      return
    }

    const timer = setTimeout(async () => {
      setIsLoading(true)
      try {
        const parsed = parseNaturalQuery(query.trim())
        const keyword = parsed.keyword || query.trim()
        const activeCityFromPlace = selectedPlace.startsWith('city:')
          ? selectedPlace.slice(5)
          : selectedPlace.startsWith('area:')
          ? selectedPlace.slice(5).split('::')[0]
          : ''
        const cityParam = activeCityFromPlace || parsed.city || ''
        const qs = new URLSearchParams({ q: keyword })
        if (cityParam) qs.set('city', cityParam)
        if (searchMode !== 'ALL') qs.set('type', searchMode)
        const res = await fetch(`/api/search/suggestions?${qs.toString()}`)
        if (res.ok) {
          const data = await res.json()
          setSuggestions(data)
          setIsOpen(true)
        }
      } catch (err) {
        console.error('Failed to fetch suggestions:', err)
      } finally {
        setIsLoading(false)
      }
    }, 200)

    return () => clearTimeout(timer)
  }, [query, selectedPlace, searchMode])

  // Click outside or Escape key to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Geolocation auto-detection with Server/IP fallback — auto-loads BOTH State AND City/Locality!
  const handleDetectLocation = async () => {
    if (isDetectingLocation) return
    setIsDetectingLocation(true)
    setLocationStatus('📍 Detecting your city & area...')

    const applyDetectedPlace = (
      rawState?: string,
      matchedState?: string | null,
      rawCity?: string,
      rawLocality?: string
    ) => {
      const candidate = matchedState || rawState || ''
      let resolvedStateName = ''
      if (candidate) {
        const matched = states.find(
          s =>
            s.name.toLowerCase() === candidate.toLowerCase() ||
            s.name.toLowerCase().includes(candidate.toLowerCase()) ||
            candidate.toLowerCase().includes(s.name.toLowerCase())
        )
        if (matched) {
          resolvedStateName = matched.name
          setSelectedState(matched.name)
        }
      }

      const cleanCity = (rawCity || '').trim()
      // Extract concise primary neighbourhood/area name (strip PIN suffix and repeated city)
      const cleanedSub = (rawLocality || '')
        .replace(/\s*-\s*(?:PIN\s*)?\d{6}\s*$/i, '')
        .replace(/\(PIN\s*\d{6}\)/i, '')
        .split(',')
        .map(p => p.trim())
        .filter(
          p =>
            p.length >= 2 &&
            p.toLowerCase() !== cleanCity.toLowerCase() &&
            p.toLowerCase() !== resolvedStateName.toLowerCase()
        )[0] || ''

      setCustomAreaMode(false)
      setCustomAreaInput('')

      if (cleanCity) {
        if (!resolvedStateName) {
          const inferred = getStateForCity(cleanCity)
          if (inferred) {
            resolvedStateName = inferred
            setSelectedState(inferred)
          }
        }
        setDetectedNearbyArea({
          city: cleanCity,
          subLocality: cleanedSub || undefined,
        })
        setSelectedPlace(`city:${cleanCity}`)
        const badgeLabel = cleanedSub
          ? `📍 Auto-loaded: ${cleanedSub}, ${cleanCity}`
          : `📍 Auto-loaded: ${cleanCity}${resolvedStateName ? `, ${resolvedStateName}` : ''}`
        setLocationStatus(badgeLabel)
        return true
      }

      if (resolvedStateName) {
        setSelectedPlace('')
        setLocationStatus(`📍 Auto-loaded: ${resolvedStateName}`)
        return true
      }
      return false
    }

    const runApiFallback = async (lat?: number, lon?: number) => {
      try {
        const q =
          typeof lat === 'number' && typeof lon === 'number'
            ? `?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`
            : ''
        const res = await fetch(`/api/location/detect${q}`, { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()
          if (applyDetectedPlace(data.state, data.matchedState, data.city, data.locality)) {
            return true
          }
        }
      } catch {
        // try BigDataCloud client next
      }

      try {
        const bdcUrl =
          typeof lat === 'number' && typeof lon === 'number'
            ? `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
            : 'https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en'
        const bdcRes = await fetch(bdcUrl)
        if (bdcRes.ok) {
          const bdc = await bdcRes.json()
          const bdcCity = bdc.city || bdc.locality || ''
          const bdcSub = bdc.locality && bdc.locality !== bdcCity ? bdc.locality : ''
          if (applyDetectedPlace(bdc.principalSubdivision, null, bdcCity, bdcSub)) {
            return true
          }
        }
      } catch {
        // ignore
      }
      return false
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      const ok = await runApiFallback()
      if (!ok) setLocationStatus('Select state & city manually')
      setIsDetectingLocation(false)
      setTimeout(() => setLocationStatus(null), 4200)
      return
    }

    let settled = false
    const timer = setTimeout(async () => {
      if (!settled) {
        settled = true
        const ok = await runApiFallback()
        if (!ok) setLocationStatus('Select state & city manually')
        setIsDetectingLocation(false)
        setTimeout(() => setLocationStatus(null), 4200)
      }
    }, 6000)

    navigator.geolocation.getCurrentPosition(
      async pos => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        const ok = await runApiFallback(pos.coords.latitude, pos.coords.longitude)
        if (!ok) setLocationStatus('📍 Location detected')
        setIsDetectingLocation(false)
        setTimeout(() => setLocationStatus(null), 4200)
      },
      async () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        const ok = await runApiFallback()
        if (!ok) setLocationStatus('Select state & city manually')
        setIsDetectingLocation(false)
        setTimeout(() => setLocationStatus(null), 3800)
      },
      { timeout: 5500, enableHighAccuracy: true, maximumAge: 60000 }
    )
  }

  const handleStateSelectChange = (newState: string) => {
    setSelectedState(newState)
    setSelectedPlace('')
    setCustomAreaMode(false)
    setCustomAreaInput('')
  }

  const handlePlaceSelectChange = (val: string) => {
    if (val === '__CUSTOM_AREA__') {
      setCustomAreaMode(true)
      setSelectedPlace('')
      setTimeout(() => customInputRef.current?.focus(), 50)
      return
    }
    setSelectedPlace(val)
    if (val.startsWith('city:') && !selectedState) {
      const pickedCity = val.slice(5)
      const inferredState =
        POPULAR_FALLBACK_CITIES.find(p => p.city === pickedCity)?.state ||
        getStateForCity(pickedCity)
      if (inferredState) {
        setSelectedState(inferredState)
      }
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsOpen(false)

    const raw = query.trim()
    const parsed = parseNaturalQuery(raw)

    const resolvedCategory = selectedCategory || parsed.category || undefined

    let chosenCity = ''
    let chosenArea = ''
    if (customAreaMode && customAreaInput.trim()) {
      const typed = customAreaInput.trim()
      const knownCity = getCityFromSlug(slugify(typed), selectedState || undefined)
      if (knownCity) {
        chosenCity = knownCity
      } else {
        chosenArea = typed
      }
    } else if (selectedPlace.startsWith('city:')) {
      const c = selectedPlace.slice(5).trim()
      const knownCity = getCityFromSlug(slugify(c), selectedState || undefined)
      if (knownCity) {
        chosenCity = knownCity
      } else {
        chosenArea = c
      }
    } else if (selectedPlace.startsWith('area:')) {
      const [cPart, aPart] = selectedPlace.slice(5).split('::')
      const knownCity = cPart ? getCityFromSlug(slugify(cPart), selectedState || undefined) : null
      if (knownCity) chosenCity = knownCity
      if (aPart?.trim()) chosenArea = aPart.trim()
    }

    const resolvedCity = chosenCity || parsed.city || undefined
    const resolvedState =
      selectedState ||
      parsed.state ||
      (resolvedCity ? getStateForCity(resolvedCity) : undefined)
    const resolvedMin = parsed.minPrice !== null ? String(parsed.minPrice) : undefined
    const resolvedMax = parsed.maxPrice !== null ? String(parsed.maxPrice) : undefined
    const resolvedKeyword =
      parsed.keyword ||
      (parsed.category || parsed.state || parsed.city || parsed.minPrice !== null || parsed.maxPrice !== null
        ? ''
        : raw)

    let path = '/ads'
    if (resolvedCategory) path += `/category/${slugify(resolvedCategory)}`
    if (resolvedState) path += `/state/${slugify(resolvedState)}`
    if (resolvedCity) path += `/city/${slugify(resolvedCity)}`

    const params = new URLSearchParams()
    if (resolvedKeyword) params.set('search', resolvedKeyword)
    if (chosenArea) params.set('area', chosenArea)
    if (resolvedMin) params.set('minPrice', resolvedMin)
    if (resolvedMax) params.set('maxPrice', resolvedMax)
    if (searchMode !== 'ALL') params.set('type', searchMode)

    trackClientEvent('search_usage', {
      category: resolvedCategory || 'all',
      location: chosenArea || resolvedCity || resolvedState || 'India',
    })

    // Direct clean routing when searching Sellers/Products or Buyer RFQs without complex city/area facets
    if (searchMode === 'BUYER_REQUIREMENT' && !resolvedCity && !chosenArea) {
      const rfqParams = new URLSearchParams()
      if (resolvedKeyword) rfqParams.set('q', resolvedKeyword)
      if (resolvedCategory) rfqParams.set('category', resolvedCategory)
      if (resolvedState) rfqParams.set('state', resolvedState)
      const rqs = rfqParams.toString()
      router.push(`/requirements${rqs ? `?${rqs}` : ''}`)
      return
    }
    if (searchMode === 'SELLER_BUSINESS' && !resolvedCity && !chosenArea) {
      const bizParams = new URLSearchParams()
      if (resolvedKeyword) bizParams.set('q', resolvedKeyword)
      if (resolvedCategory) bizParams.set('category', resolvedCategory)
      if (resolvedState) bizParams.set('state', resolvedState)
      const bqs = bizParams.toString()
      router.push(`/businesses${bqs ? `?${bqs}` : ''}`)
      return
    }

    const qs = params.toString()
    router.push(`${path}${qs ? `?${qs}` : ''}`)
  }

  const hasSuggestions =
    suggestions &&
    (suggestions.categories.length > 0 ||
      suggestions.locations.length > 0 ||
      (suggestions.sellers && suggestions.sellers.length > 0) ||
      suggestions.ads.length > 0)

  return (
    <div style={{ position: 'relative', width: '100%' }} ref={searchWrapRef}>
      {locationStatus && (
        <div
          style={{
            position: 'absolute',
            top: '-2.4rem',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'hsl(220 40% 15%)',
            color: 'white',
            padding: '0.25rem 0.85rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            boxShadow: 'var(--shadow-md)',
            zIndex: 101,
            whiteSpace: 'nowrap',
            maxWidth: '94vw',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {locationStatus}
        </div>
      )}

      {/* Search Intent Mode Switcher: Sellers & Products vs Buyer RFQs vs All */}
      <div
        role="tablist"
        aria-label="Search Mode"
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0.35rem',
          marginBottom: '0.55rem',
          padding: '0.24rem',
          borderRadius: '999px',
          background: 'rgba(15, 23, 42, 0.55)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          backdropFilter: 'blur(10px)',
        }}
      >
        {[
          { id: 'SELLER_BUSINESS' as const, label: '🏢 Search Sellers & Products' },
          { id: 'BUYER_REQUIREMENT' as const, label: '🎯 Search Buyer RFQs (To Bid)' },
          { id: 'ALL' as const, label: '⚡ All Marketplace' },
        ].map(tab => {
          const active = searchMode === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSearchMode(tab.id)}
              style={{
                border: 'none',
                cursor: 'pointer',
                padding: '0.36rem 0.88rem',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: 850,
                transition: 'all 0.15s ease',
                background: active
                  ? tab.id === 'BUYER_REQUIREMENT'
                    ? 'linear-gradient(135deg, hsl(220 85% 50%), hsl(226 85% 42%))'
                    : 'linear-gradient(135deg, hsl(25 95% 53%), hsl(340 80% 55%))'
                  : 'transparent',
                color: active ? '#ffffff' : 'rgba(226, 232, 240, 0.88)',
                boxShadow: active ? '0 3px 10px rgba(0, 0, 0, 0.25)' : 'none',
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className={styles.searchWrap}
        role="search"
        aria-label="Search NegoBid sellers, products, and buyer requirements"
      >
        {/* 1. Keyword Input */}
        <div className={styles.searchBox}>
          <span className={styles.searchIcon} aria-hidden="true">🔍</span>
          <input
            name="search"
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => {
              if (hasSuggestions) setIsOpen(true)
            }}
            placeholder={
              searchMode === 'BUYER_REQUIREMENT'
                ? 'Search buyer requirements (corrugated boxes, bulk t-shirts, software, steel)...'
                : searchMode === 'SELLER_BUSINESS'
                  ? 'Search sellers, manufacturers, products, packaging, machinery, agencies...'
                  : 'Search verified sellers, products, or open buyer RFQs...'
            }
            className={styles.searchInput}
            autoComplete="off"
            aria-label="Search keywords"
          />
          {isLoading && (
            <span className={styles.searchLoadingIcon} aria-hidden="true">
              ⏳
            </span>
          )}
        </div>

        <div className={styles.searchDivider} />

        {/* 2. Category + State + City/Locality Selectors */}
        <div className={styles.searchDropdownsWrap}>
          {/* Category */}
          <select
            name="category"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className={styles.searchCategory}
            aria-label="Select Category"
          >
            <option value="">All Categories</option>
            {categories.map(c => {
              const name = typeof c === 'string' ? c : c.name
              const icon = typeof c === 'string' ? '' : `${c.icon} `
              return (
                <option key={name} value={name}>
                  {icon}{name}
                </option>
              )
            })}
          </select>

          <div className={styles.searchDividerDropdowns} />

          {/* State */}
          <div className={styles.searchStateCell}>
            <select
              name="state"
              value={selectedState}
              onChange={e => handleStateSelectChange(e.target.value)}
              className={styles.searchLocationSelect}
              aria-label="Select State"
            >
              <option value="">🇮🇳 All States</option>
              {states.map(s => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.searchDividerDropdowns} />

          {/* City or Locality + Auto-Detect Button */}
          <div className={styles.searchCityCell}>
            {customAreaMode ? (
              <>
                <input
                  ref={customInputRef}
                  type="text"
                  list="home-search-city-datalist"
                  value={customAreaInput}
                  onChange={e => setCustomAreaInput(e.target.value)}
                  placeholder={
                    selectedState
                      ? `Type city or area in ${selectedState}...`
                      : 'Type city, area or locality...'
                  }
                  className={styles.searchCustomAreaInput}
                  aria-label="Enter City or Locality"
                />
                <datalist id="home-search-city-datalist">
                  {stateCities.map(c => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <button
                  type="button"
                  onClick={() => {
                    setCustomAreaMode(false)
                    setCustomAreaInput('')
                  }}
                  title="Switch back to City list"
                  aria-label="Switch back to City dropdown"
                  className={styles.customAreaResetBtn}
                >
                  ✕
                </button>
              </>
            ) : (
              <select
                name="cityOrLocality"
                value={selectedPlace}
                onChange={e => handlePlaceSelectChange(e.target.value)}
                className={styles.searchCitySelect}
                aria-label="Select City or Locality"
              >
                <option value="">
                  {selectedState ? `📍 All in ${selectedState}` : '📍 City / Locality'}
                </option>

                {detectedNearbyArea && (
                  <optgroup label="🎯 Auto-Detected Near You">
                    <option value={`city:${detectedNearbyArea.city}`}>
                      🏙️ {detectedNearbyArea.city}
                    </option>
                    {detectedNearbyArea.subLocality && (
                      <option
                        value={`area:${detectedNearbyArea.city}::${detectedNearbyArea.subLocality}`}
                      >
                        📍 {detectedNearbyArea.subLocality}, {detectedNearbyArea.city}
                      </option>
                    )}
                  </optgroup>
                )}

                <option value="__CUSTOM_AREA__">✍️ Type Area / Locality...</option>

                {selectedState ? (
                  <optgroup label={`Cities in ${selectedState}`}>
                    {stateCities.map(city => (
                      <option key={city} value={`city:${city}`}>
                        {city}
                      </option>
                    ))}
                  </optgroup>
                ) : (
                  <optgroup label="🔥 Popular Cities">
                    {POPULAR_FALLBACK_CITIES.map(item => (
                      <option key={item.city} value={`city:${item.city}`}>
                        {item.city} ({item.state})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            )}

            <button
              type="button"
              onClick={handleDetectLocation}
              title="Auto-Detect My State, City & Locality"
              aria-label="Auto-detect my city and locality"
              className={`${styles.gpsDetectBtn} ${isDetectingLocation ? styles.gpsDetectBtnActive : ''}`}
            >
              <span>{isDetectingLocation ? '⏳' : '🎯'}</span>
            </button>
          </div>
        </div>

        {/* 3. Search Button */}
        <button type="submit" className={`btn btn-primary btn-lg ${styles.searchBtn}`}>
          <span className={styles.searchBtnText}>Search</span>
          <span className={styles.searchBtnIcon} aria-hidden="true">🔍</span>
        </button>
      </form>

      {/* Instant Suggestions Dropdown */}
      {isOpen && hasSuggestions && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            background: 'hsl(var(--bg-card))',
            color: 'hsl(var(--text-primary))',
            borderRadius: '16px',
            border: '1.5px solid hsl(var(--border))',
            boxShadow: '0 20px 45px rgba(0, 0, 0, 0.35)',
            zIndex: 100,
            overflow: 'hidden',
            maxHeight: 'min(380px, 60dvh)',
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            textAlign: 'left',
          }}
        >
          {suggestions.categories.length > 0 && (
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', fontWeight: 800, marginBottom: '0.4rem' }}>
                📁 Matching Categories
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {suggestions.categories.map(cat => (
                  <Link
                    key={cat}
                    href={`/ads/category/${slugify(cat)}`}
                    onClick={() => setIsOpen(false)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.3rem 0.65rem',
                      borderRadius: '8px',
                      background: 'hsl(var(--primary) / 0.12)',
                      color: 'hsl(var(--primary))',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <span>🏷️</span>
                    <span>{cat}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {suggestions.locations.length > 0 && (
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', fontWeight: 800, marginBottom: '0.4rem' }}>
                📍 Matching Locations
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {suggestions.locations.map(loc => (
                  <Link
                    key={loc}
                    href={`/ads/state/${slugify(loc)}`}
                    onClick={() => setIsOpen(false)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.3rem 0.65rem',
                      borderRadius: '8px',
                      background: 'hsl(var(--bg-surface))',
                      color: 'hsl(var(--text-primary))',
                      fontSize: '0.8rem',
                      fontWeight: 650,
                      textDecoration: 'none',
                    }}
                  >
                    <span>📍</span>
                    <span>{loc}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {suggestions.sellers && suggestions.sellers.length > 0 && (
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid hsl(var(--border))' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#047857', fontWeight: 850, marginBottom: '0.4rem' }}>
                🏢 Matching Verified Sellers &amp; Companies
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                {suggestions.sellers.map(s => (
                  <Link
                    key={s.id}
                    href={`/seller/${s.handle}`}
                    onClick={() => setIsOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      background: 'rgba(16, 185, 129, 0.07)',
                      color: 'hsl(var(--text-primary))',
                    }}
                  >
                    <span style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                      🏢 {s.displayName}
                    </span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#047857' }}>
                      {s.hasGst ? '✓ GST Verified · ' : ''}View Storefront &rarr;
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {suggestions.ads.length > 0 && (
            <div style={{ padding: '0.75rem 1rem' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', fontWeight: 800, marginBottom: '0.4rem' }}>
                ⚡ Matching Products, Businesses &amp; Buyer RFQs
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {suggestions.ads.map(ad => {
                  const isRfq = ad.listingType === 'BUYER_REQUIREMENT'
                  return (
                    <Link
                      key={ad.id}
                      href={`/ads/${ad.slug || ad.id}`}
                      onClick={() => setIsOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        padding: '0.5rem 0.65rem',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        color: 'hsl(var(--text-primary))',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'hsl(var(--bg-surface))')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 750, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: '0.38rem' }}>
                          <span
                            style={{
                              fontSize: '0.66rem',
                              fontWeight: 850,
                              padding: '0.1rem 0.42rem',
                              borderRadius: '999px',
                              background: isRfq ? 'rgba(29, 78, 216, 0.12)' : 'rgba(5, 150, 105, 0.12)',
                              color: isRfq ? '#1d4ed8' : '#047857',
                              flexShrink: 0,
                            }}
                          >
                            {isRfq ? '🎯 RFQ' : '📦 Product'}
                          </span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{ad.title}</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          {ad.companyName && <span style={{ fontWeight: 700 }}>{ad.companyName} •</span>}
                          <span>{ad.category}</span>
                          {(ad.city || ad.state) && (
                            <>
                              <span>•</span>
                              <span>📍 {ad.city || ad.state}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.83rem', color: isRfq ? '#1d4ed8' : '#047857', whiteSpace: 'nowrap' }}>
                        {ad.price > 0 ? formatPrice(ad.price) : isRfq ? 'Open Bids' : 'Negotiable'}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
