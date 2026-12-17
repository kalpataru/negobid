import { permanentRedirect } from 'next/navigation'
import { getStateFromSlug, getCityFromSlug, slugify } from '@/lib/seo'

/**
 * Supports human-friendly /classifieds/[state] and /classifieds/[state]/[city]
 * location routes (e.g., /classifieds/odisha, /classifieds/odisha/bhubaneswar,
 * /classifieds/maharashtra/mumbai, /classifieds/karnataka/bengaluru)
 * and permanently redirects (308) to the canonical /ads/state/... URL structure
 * to prevent duplicate content while preserving existing indexed URLs.
 */
export default async function ClassifiedsLocationRedirectPage({
    params,
}: {
    params: Promise<{ slug?: string[] }>
}) {
    const resolved = await params
    const slugArray = resolved.slug || []

    if (slugArray.length === 0) {
        permanentRedirect('/ads')
    }

    const stateName = getStateFromSlug(slugArray[0])
    if (stateName) {
        const stateSlug = slugify(stateName)
        if (slugArray.length >= 2) {
            const cityName = getCityFromSlug(slugArray[1], stateName)
            if (cityName) {
                permanentRedirect(`/ads/state/${stateSlug}/city/${slugify(cityName)}`)
            }
        }
        permanentRedirect(`/ads/state/${stateSlug}`)
    }

    // Fallback: if first segment is a city name directly (e.g., /classifieds/mumbai)
    const directCity = getCityFromSlug(slugArray[0])
    if (directCity) {
        permanentRedirect(`/ads/city/${slugify(directCity)}`)
    }

    permanentRedirect('/ads')
}
