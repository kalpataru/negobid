'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ensureAdSenseScriptLoaded, isAdSenseBlockedPath } from '@/lib/adsense-policy'

interface AdPlacementProps {
  type?: 'horizontal' | 'vertical' | 'square'
  label?: string
  hasContent?: boolean
}

let sharedAdsEnabledPromise: Promise<boolean> | null = null

async function getAdsEnabledSetting(): Promise<boolean> {
  if (sharedAdsEnabledPromise) return sharedAdsEnabledPromise

  sharedAdsEnabledPromise = (async () => {
    try {
      const res = await fetch('/api/system/settings')
      if (res.ok) {
        const data = await res.json()
        if (data.settings && data.settings.google_ads_enabled === 'false') {
          return false
        }
      }
      return true
    } catch {
      return true
    }
  })()

  return sharedAdsEnabledPromise
}

export default function AdPlacement({
  type = 'horizontal',
  label = 'Advertisement',
  hasContent = true,
}: AdPlacementProps) {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [adsEnabled, setAdsEnabled] = useState(true)
  const [consentAllowed, setConsentAllowed] = useState(true)

  // Use configured publisher ID or default MyAdsIndia AdSense publisher ID
  const adClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || 'ca-pub-7427984923350789'
  const routeBlocked = isAdSenseBlockedPath(pathname)

  useEffect(() => {
    setMounted(true)

    let initialAllowed = true
    try {
      const storedConsent = localStorage.getItem('cookie_consent')
      if (storedConsent === 'essential') {
        initialAllowed = false
        setConsentAllowed(false)
      }
    } catch {
      // ignore
    }

    const handleConsentChange = (e: Event) => {
      const detail = (e as CustomEvent)?.detail
      if (detail?.consent === 'essential') {
        setConsentAllowed(false)
      } else {
        setConsentAllowed(true)
      }
    }
    window.addEventListener('cookie_consent_updated', handleConsentChange)

    if (adClientId && hasContent && !routeBlocked && initialAllowed) {
      getAdsEnabledSetting().then(enabled => {
        setAdsEnabled(enabled)
        if (enabled && typeof window !== 'undefined' && !isAdSenseBlockedPath(window.location.pathname)) {
          ensureAdSenseScriptLoaded(adClientId)
          try {
            const adsbygoogle = (window as any).adsbygoogle || []
            adsbygoogle.push({})
          } catch {
            // AdSense initialization handled by script
          }
          window.dispatchEvent(new Event('adsense_slot_state_changed'))
        }
      })
    }

    return () => {
      window.removeEventListener('cookie_consent_updated', handleConsentChange)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('adsense_slot_state_changed'))
      }
    }
  }, [adClientId, hasContent, routeBlocked])

  // Never render on auth/utility/legal pages, 0-result browse pages, unapproved/expired listings, or when consent is denied
  if (!mounted || routeBlocked || !hasContent || !adsEnabled || !consentAllowed || !adClientId) {
    return null
  }

  const isHorizontal = type === 'horizontal'
  const isVertical = type === 'vertical'

  const minHeight = isHorizontal ? '90px' : isVertical ? '600px' : '250px'
  const width = isHorizontal ? '100%' : isVertical ? '160px' : '300px'

  return (
    <aside
      aria-label={label}
      data-adsense-active-slot="true"
      className="ad-placement-box"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '1.75rem auto',
        padding: '0.65rem',
        textAlign: 'center',
        width: width,
        maxWidth: '100%',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid hsl(var(--border) / 0.7)',
        background: 'hsl(var(--bg-surface) / 0.5)',
      }}
    >
      <span
        style={{
          fontSize: '0.65rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--muted)',
          marginBottom: '0.35rem',
          userSelect: 'none',
        }}
      >
        {label}
      </span>
      <ins
        className="adsbygoogle"
        style={{
          display: 'block',
          width: '100%',
          minHeight: minHeight,
        }}
        data-ad-client={adClientId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  )
}
