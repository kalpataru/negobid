'use client'

import type { TrackedEventName } from './business-intelligence'

/**
 * Privacy-safe client-side analytics event dispatcher.
 * Respects visitor cookie consent ("Essential Only" suppresses tracking),
 * sends to GA4 gtag if present, and increments server-side aggregated event counters.
 */
export function trackClientEvent(
    eventName: TrackedEventName,
    params?: Record<string, string | number | boolean>
) {
    try {
        if (typeof window === 'undefined') return
        if (localStorage.getItem('cookie_consent') === 'essential') return

        // 1. Dispatch to Google Analytics 4 if configured
        const w = window as any
        if (typeof w.gtag === 'function') {
            w.gtag('event', eventName, params || {})
        }

        // 2. Dispatch non-blocking beacon to internal aggregated counter
        const payload = JSON.stringify({ event: eventName })
        if (navigator.sendBeacon) {
            const blob = new Blob([payload], { type: 'application/json' })
            navigator.sendBeacon('/api/analytics/event', blob)
        } else {
            fetch('/api/analytics/event', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload,
                keepalive: true,
            }).catch(() => {})
        }
    } catch {
        // Non-blocking
    }
}
