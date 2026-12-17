'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Silently refreshes the seller's "My Listings" view shortly after submitting a new/edited ad
 * so background AI auto-approval updates (`PENDING` -> `ACTIVE`) appear automatically without manual reload.
 */
export default function PendingAiAutoRefresher({ active }: { active: boolean }) {
    const router = useRouter()

    useEffect(() => {
        if (!active) return
        const t1 = setTimeout(() => router.refresh(), 1600)
        const t2 = setTimeout(() => router.refresh(), 4200)
        const t3 = setTimeout(() => router.refresh(), 8000)
        return () => {
            clearTimeout(t1)
            clearTimeout(t2)
            clearTimeout(t3)
        }
    }, [active, router])

    return null
}
