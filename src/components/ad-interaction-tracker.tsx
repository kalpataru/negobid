'use client'

import { useEffect } from 'react'
import { trackClientEvent } from '@/lib/client-analytics'

interface AdInteractionTrackerProps {
  mode: 'category' | 'ad_detail'
  categoryName?: string
  locationName?: string
}

/**
 * Lightweight client tracker for Phase 10 Analytics:
 * - Tracks `category_visit` when a user views a category landing page
 * - Tracks `whatsapp_click` and `contact_seller_click` via delegated click handling on ad detail pages
 * - Never collects PII (no user phone numbers, emails, or search queries stored in event counters)
 */
export default function AdInteractionTracker({
  mode,
  categoryName,
  locationName,
}: AdInteractionTrackerProps) {
  useEffect(() => {
    if (mode === 'category' && categoryName) {
      trackClientEvent('category_visit', {
        category: categoryName,
        location: locationName || 'India',
      })
    }
  }, [mode, categoryName, locationName])

  useEffect(() => {
    if (mode !== 'ad_detail') return

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      const anchor = target.closest('a')
      if (!anchor) return

      const href = anchor.getAttribute('href') || ''
      if (href.includes('wa.me') || href.includes('api.whatsapp.com')) {
        trackClientEvent('whatsapp_click', {
          category: categoryName || 'listing',
          location: locationName || 'India',
        })
      } else if (
        href.startsWith('tel:') ||
        href.includes('/dashboard/messages')
      ) {
        trackClientEvent('contact_seller_click', {
          category: categoryName || 'listing',
          location: locationName || 'India',
        })
      }
    }

    document.addEventListener('click', handleClick, { passive: true })
    return () => document.removeEventListener('click', handleClick)
  }, [mode, categoryName, locationName])

  return null
}
