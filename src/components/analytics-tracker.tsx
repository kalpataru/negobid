'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

interface AnalyticsTrackerProps {
    pageViewId?: string | null
    url?: string
}

export default function AnalyticsTracker({ pageViewId: initialPvId, url: staticUrl }: AnalyticsTrackerProps) {
    const pathname = usePathname()
    const activeUrl = staticUrl || pathname || '/'
    const pvIdRef = useRef<string | null>(initialPvId || null)
    const isInitialMountRef = useRef<boolean>(true)

    useEffect(() => {
        // Skip tracking api, static assets or internal routes
        if (activeUrl.startsWith('/api/') || activeUrl.startsWith('/_next/')) return

        // Fire GA4 SPA page_view on client-side <Link> navigations (initial load is handled by gtag('config') in layout.tsx)
        if (isInitialMountRef.current) {
            isInitialMountRef.current = false
        } else {
            try {
                const win = window as any
                if (typeof win.gtag === 'function') {
                    win.gtag('event', 'page_view', {
                        page_path: activeUrl,
                        page_location: window.location.href,
                        page_title: document.title,
                    })
                }
            } catch {
                // ignore gtag errors
            }
        }

        // Skip internal DB PageView tracking for search engine bots/crawlers so Googlebot never waits on analytics POSTs
        if (typeof navigator !== 'undefined' && /bot|crawl|spider|slurp|googlebot|bingbot|yandex|duckduckbot|baiduspider|facebookexternalhit|lighthouse|pagespeed/i.test(navigator.userAgent || '')) {
            return
        }

        // Skip internal DB PageView tracking on private dashboard & token-only auth routes (keep /auth/login & /auth/signup tracked!)
        if (
            activeUrl.startsWith('/dashboard') ||
            activeUrl.startsWith('/auth/verify-email') ||
            activeUrl.startsWith('/auth/reset-password') ||
            activeUrl.startsWith('/auth/accept-moderator')
        ) {
            return
        }

        // Respect visitor's Cookie Consent choice ("Essential Only" disables analytics tracking)
        try {
            if (localStorage.getItem('cookie_consent') === 'essential') {
                return
            }
        } catch {
            // ignore storage access errors
        }

        let currentPvId: string | null = initialPvId || null
        pvIdRef.current = currentPvId
        const startTime = Date.now()
        let lastSentSeconds = 0

        // If pageViewId was not passed from SSR (e.g. on cached / ISR static pages), defer tracking until browser is idle after paint
        let idleTimerId: ReturnType<typeof setTimeout> | null = null
        if (!currentPvId) {
            const fireTrack = () => {
                fetch('/api/analytics/track', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: activeUrl }),
                    keepalive: true,
                })
                    .then(res => (res.ok ? res.json() : null))
                    .then(data => {
                        if (data?.pageViewId) {
                            currentPvId = data.pageViewId
                            pvIdRef.current = data.pageViewId
                        }
                    })
                    .catch(() => {})
            }
            if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
                ;(window as any).requestIdleCallback(fireTrack, { timeout: 2000 })
            } else {
                idleTimerId = setTimeout(fireTrack, 600)
            }
        }

        const sendHeartbeat = () => {
            const id = pvIdRef.current || currentPvId
            if (!id) return

            const currentSeconds = Math.round((Date.now() - startTime) / 1000)
            if (currentSeconds <= lastSentSeconds) return
            lastSentSeconds = currentSeconds

            try {
                const data = JSON.stringify({ pageViewId: id, seconds: currentSeconds })
                const blob = new Blob([data], { type: 'application/json' })
                navigator.sendBeacon('/api/analytics/heartbeat', blob)
            } catch {
                // Silent fail
            }
        }

        // Throttle heartbeat to every 30 seconds to prevent Neon DB connection/compute starvation
        const interval = setInterval(sendHeartbeat, 30000)

        // Ping when tab is hidden or page is navigated away
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                sendHeartbeat()
            }
        }

        window.addEventListener('visibilitychange', handleVisibilityChange)
        window.addEventListener('beforeunload', sendHeartbeat)

        return () => {
            if (idleTimerId) clearTimeout(idleTimerId)
            const elapsedSec = Math.round((Date.now() - startTime) / 1000)
            if (elapsedSec >= 3) {
                sendHeartbeat()
            }
            clearInterval(interval)
            window.removeEventListener('visibilitychange', handleVisibilityChange)
            window.removeEventListener('beforeunload', sendHeartbeat)
        }
    }, [activeUrl, initialPvId])

    return null
}

