'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { isAdSenseBlockedPath } from '@/lib/adsense-policy'

export default function AdSenseRouteGuard() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof document === 'undefined') return

    const syncSuppression = () => {
      const blockedByRoute = isAdSenseBlockedPath(pathname)
      const hasActiveContentSlot = Boolean(
        document.querySelector('[data-adsense-active-slot="true"]')
      )

      if (blockedByRoute || !hasActiveContentSlot) {
        document.documentElement.setAttribute('data-adsense-suppress', 'true')
      } else {
        document.documentElement.removeAttribute('data-adsense-suppress')
      }
    }

    syncSuppression()
    const timer = window.setTimeout(syncSuppression, 150)
    window.addEventListener('adsense_slot_state_changed', syncSuppression)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('adsense_slot_state_changed', syncSuppression)
    }
  }, [pathname])

  return (
    <style>{`
      html[data-adsense-suppress="true"] .google-auto-placed,
      html[data-adsense-suppress="true"] ins.adsbygoogle[data-ad-status],
      html[data-adsense-suppress="true"] div.google-revocation-link-placeholder {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        min-height: 0 !important;
        overflow: hidden !important;
      }
    `}</style>
  )
}
