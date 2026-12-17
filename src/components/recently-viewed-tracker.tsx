'use client'

import { useEffect } from 'react'

export interface ViewedAdItem {
  id: string
  slug?: string | null
  title: string
  price: number
  image?: string | null
  category: string
  location?: string | null
  viewedAt: number
}

const STORAGE_KEY = 'negobid_recently_viewed'
const MAX_HISTORY = 12

export function getRecentlyViewed(): ViewedAdItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function clearRecentlyViewed() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent('recently_viewed_updated'))
}

export default function RecentlyViewedTracker({ ad }: { ad: Omit<ViewedAdItem, 'viewedAt'> }) {
  useEffect(() => {
    try {
      const history = getRecentlyViewed()
      // Remove duplicate
      const filtered = history.filter(item => item.id !== ad.id)
      const newItem: ViewedAdItem = {
        ...ad,
        viewedAt: Date.now()
      }
      const updated = [newItem, ...filtered].slice(0, MAX_HISTORY)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('recently_viewed_updated'))
    } catch (e) {
      console.warn('Failed to save to recently viewed:', e)
    }
  }, [ad.id])

  return null
}
