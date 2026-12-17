/**
 * Google AdSense Program Policy Route & Content Guard Helpers
 * Prevents AdSense scripts and Auto-Ads from loading or displaying on:
 *  - Authentication screens (/auth/login, /auth/signup, /auth/forgot-password, etc.)
 *  - Private dashboards, forms, and chat screens (/dashboard/*)
 *  - Legal, compliance, and utility contact/abuse forms
 *  - Empty / 0-result browse pages (enforced via AdPlacement hasContent={...})
 */

const BLOCKED_ADSENSE_PREFIXES = [
  '/auth',
  '/dashboard',
  '/api',
  '/report-abuse',
  '/contact',
  '/privacy',
  '/cookie-policy',
  '/terms',
  '/refund-policy',
  '/prohibited-items',
  '/moderation-policy',
]

export function isAdSenseBlockedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return true
  const clean = pathname.split('?')[0].trim().toLowerCase() || '/'
  return BLOCKED_ADSENSE_PREFIXES.some(
    prefix => clean === prefix || clean.startsWith(`${prefix}/`)
  )
}

let scriptInjectedForClient: string | null = null

export function ensureAdSenseScriptLoaded(clientId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (!clientId) return
  if (isAdSenseBlockedPath(window.location.pathname)) return

  if (scriptInjectedForClient === clientId) return
  const existing = document.querySelector<HTMLScriptElement>(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  )
  if (existing) {
    scriptInjectedForClient = clientId
    return
  }

  const script = document.createElement('script')
  script.id = 'google-adsense-content-loader'
  script.async = true
  script.crossOrigin = 'anonymous'
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`
  document.head.appendChild(script)
  scriptInjectedForClient = clientId
}
