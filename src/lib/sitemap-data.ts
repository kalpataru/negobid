import type { MetadataRoute } from 'next'
import prisma from '@/lib/prisma'
import {
  PUBLIC_PRODUCTION_URL,
  slugify,
  CATEGORIES,
  getCategoryFromSlug,
  getStateFromSlug,
  getCityFromSlug,
  getCanonicalSellerHandle,
} from '@/lib/seo'
import { indianStates } from '@/lib/india-data'
import { CURATED_SEO_TOPICS } from '@/lib/categories-data'
import { BUYER_GUIDES } from '@/lib/buyer-guides-data'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { isParasiteSeoOrFakeAdSpam, evaluateListingSafety } from '@/lib/scam-filter'
import { cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'

export type SitemapPartName =
  | 'pages'
  | 'categories'
  | 'locations'
  | 'cities'
  | 'listings'
  | 'sellers'

export const SITEMAP_PARTS: SitemapPartName[] = [
  'pages',
  'categories',
  'locations',
  'cities',
  'listings',
  'sellers',
]

export interface SitemapSections {
  baseUrl: string
  generatedAt: Date
  pages: MetadataRoute.Sitemap
  categories: MetadataRoute.Sitemap
  locations: MetadataRoute.Sitemap
  cities: MetadataRoute.Sitemap
  listings: MetadataRoute.Sitemap
  sellers: MetadataRoute.Sitemap
  all: MetadataRoute.Sitemap
}

// All 50 Major Commercial Hubs featured on Homepage & Regional Navigation
const TOP_50_INDIAN_CITIES: { city: string; state: string }[] = [
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'New Delhi', state: 'Delhi' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Bhubaneswar', state: 'Odisha' },
  { city: 'Noida', state: 'Uttar Pradesh' },
  { city: 'Gurugram', state: 'Haryana' },
  { city: 'Chandigarh', state: 'Chandigarh' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Indore', state: 'Madhya Pradesh' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { city: 'Bhopal', state: 'Madhya Pradesh' },
  { city: 'Vadodara', state: 'Gujarat' },
  { city: 'Thane', state: 'Maharashtra' },
  { city: 'Navi Mumbai', state: 'Maharashtra' },
  { city: 'Ghaziabad', state: 'Uttar Pradesh' },
  { city: 'Ludhiana', state: 'Punjab' },
  { city: 'Agra', state: 'Uttar Pradesh' },
  { city: 'Nashik', state: 'Maharashtra' },
  { city: 'Faridabad', state: 'Haryana' },
  { city: 'Kanpur', state: 'Uttar Pradesh' },
  { city: 'Varanasi', state: 'Uttar Pradesh' },
  { city: 'Rajkot', state: 'Gujarat' },
  { city: 'Guwahati', state: 'Assam' },
  { city: 'Ranchi', state: 'Jharkhand' },
  { city: 'Raipur', state: 'Chhattisgarh' },
  { city: 'Dehradun', state: 'Uttarakhand' },
  { city: 'Amritsar', state: 'Punjab' },
  { city: 'Prayagraj', state: 'Uttar Pradesh' },
  { city: 'Vijayawada', state: 'Andhra Pradesh' },
  { city: 'Madurai', state: 'Tamil Nadu' },
  { city: 'Jodhpur', state: 'Rajasthan' },
  { city: 'Kota', state: 'Rajasthan' },
  { city: 'Meerut', state: 'Uttar Pradesh' },
  { city: 'Jabalpur', state: 'Madhya Pradesh' },
  { city: 'Gwalior', state: 'Madhya Pradesh' },
  { city: 'Aurangabad', state: 'Maharashtra' },
  { city: 'Srinagar', state: 'Jammu and Kashmir' },
  { city: 'Dhanbad', state: 'Jharkhand' },
  { city: 'Howrah', state: 'West Bengal' },
]

// High-search-volume categories paired with Top 30 Metro Hubs for local search discovery
const CORE_METRO_CATEGORIES = [
  'Real Estate',
  'Vehicles',
  'Bikes & Scooters',
  'Mobiles',
  'Jobs',
  'Electronics',
  'Home Appliances',
  'Services',
  'Furniture',
  'Education',
  'Tutorial & Classes',
  'Business',
]

export const CURATED_HIGH_INTENT_HUB_PATHS: string[] = [
  '/ads/category/real-estate/topic/house-rent/state/maharashtra/city/mumbai',
  '/ads/category/vehicles/topic/used-cars/state/karnataka/city/bengaluru',
  '/ads/category/real-estate/state/maharashtra/city/mumbai',
  '/ads/category/vehicles/state/karnataka/city/bengaluru',
  '/ads/category/real-estate/state/maharashtra',
  '/ads/category/real-estate/state/karnataka',
  '/ads/category/real-estate/state/delhi',
  '/ads/category/vehicles/state/delhi',
  '/ads/category/vehicles/state/tamil-nadu',
  '/ads/category/electronics/state/maharashtra',
  '/ads/category/jobs/state/karnataka',
]

const STABLE_POLICY_DATE = new Date('2026-11-01T00:00:00.000Z')

let cachedSections: { expiresAt: number; data: SitemapSections } | null = null
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes

export function invalidateSitemapCache() {
  cachedSections = null
}

export function getSitemapBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_BASE_URL || '').trim()
  if (!raw) return PUBLIC_PRODUCTION_URL
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  const clean = withProto.replace(/\/+$/, '')
  if (/localhost|127\.0\.0\.1/i.test(clean) && process.env.NODE_ENV === 'production') {
    return PUBLIC_PRODUCTION_URL
  }
  return clean || PUBLIC_PRODUCTION_URL
}

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 1200): Promise<T> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (attempt === retries - 1) throw err
      await new Promise(r => setTimeout(r, delayMs * (attempt + 1)))
    }
  }
  throw new Error('Sitemap query retry failed')
}

export function escapeSitemapXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function buildUrlSetXml(entries: MetadataRoute.Sitemap): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(e => {
    const lastModIso = e.lastModified
      ? new Date(e.lastModified).toISOString()
      : new Date().toISOString()
    const freq = e.changeFrequency || 'daily'
    const prio = typeof e.priority === 'number' ? e.priority.toFixed(2) : '0.80'
    return `  <url>
    <loc>${escapeSitemapXml(e.url)}</loc>
    <lastmod>${lastModIso}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${prio}</priority>
  </url>`
  })
  .join('\n')}
</urlset>`
}

function dedupeSitemapEntries(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const map = new Map<string, MetadataRoute.Sitemap[number]>()
  for (const item of entries) {
    if (!item?.url) continue
    const cleanUrl = item.url.replace(/([^:]\/)\/+/g, '$1')
    const existing = map.get(cleanUrl)
    if (!existing) {
      map.set(cleanUrl, { ...item, url: cleanUrl })
    } else {
      const existingPriority = existing.priority ?? 0.5
      const nextPriority = item.priority ?? 0.5
      const existingTime = existing.lastModified ? new Date(existing.lastModified).getTime() : 0
      const nextTime = item.lastModified ? new Date(item.lastModified).getTime() : 0
      if (nextPriority > existingPriority || nextTime > existingTime) {
        map.set(cleanUrl, {
          ...existing,
          ...item,
          url: cleanUrl,
          priority: Math.max(existingPriority, nextPriority),
          lastModified: nextTime >= existingTime ? item.lastModified : existing.lastModified,
        })
      }
    }
  }
  return Array.from(map.values())
}

function getAllIndexedStateCities(): {
  stateSlug: string
  citySlug: string
  isTopMetro: boolean
}[] {
  const results: { stateSlug: string; citySlug: string; isTopMetro: boolean }[] = []
  const seen = new Set<string>()

  // 1. Guarantee all 50 Major Commercial Hubs first
  for (const item of TOP_50_INDIAN_CITIES) {
    const stateSlug = slugify(item.state)
    const citySlug = slugify(item.city)
    if (!stateSlug || !citySlug) continue
    if (!getStateFromSlug(stateSlug) || !getCityFromSlug(citySlug, item.state)) continue
    const key = `${stateSlug}__${citySlug}`
    if (!seen.has(key)) {
      seen.add(key)
      results.push({ stateSlug, citySlug, isTopMetro: true })
    }
  }

  // 2. Include all State & District primary cities across all 36 States & UTs
  for (const st of indianStates) {
    const stateSlug = slugify(st.name)
    if (!stateSlug) continue

    const candidates: string[] = []
    if (st.cities && st.cities.length > 0) {
      candidates.push(...st.cities)
    }
    for (const d of st.districts || []) {
      if (d.name) candidates.push(d.name.replace(/\s*\([^)]*\)/g, '').trim())
      if (d.cities && d.cities.length > 0) {
        candidates.push(...d.cities.slice(0, 2))
      }
    }

    for (const rawCity of candidates) {
      const citySlug = slugify(rawCity)
      if (!citySlug) continue
      if (!getCityFromSlug(citySlug, st.name)) continue
      const key = `${stateSlug}__${citySlug}`
      if (!seen.has(key)) {
        seen.add(key)
        results.push({ stateSlug, citySlug, isTopMetro: false })
      }
    }
  }

  return results
}

function buildStaticPages(baseUrl: string, latestSiteAdDate: Date): MetadataRoute.Sitemap {
  const cleanBase = baseUrl.replace(/\/+$/, '')
  const corePages: {
    path: string
    priority: number
    changeFrequency: 'daily' | 'weekly' | 'monthly'
    useDynamicDate?: boolean
  }[] = [
    { path: '/', priority: 1.0, changeFrequency: 'daily', useDynamicDate: true },
    { path: '/post-free-ad', priority: 0.98, changeFrequency: 'daily', useDynamicDate: true },
    { path: '/ads', priority: 0.95, changeFrequency: 'daily', useDynamicDate: true },
    { path: '/about', priority: 0.76, changeFrequency: 'monthly' },
    { path: '/guides', priority: 0.84, changeFrequency: 'weekly', useDynamicDate: true },
    { path: '/pricing', priority: 0.78, changeFrequency: 'monthly' },
    { path: '/contact', priority: 0.76, changeFrequency: 'monthly' },
    { path: '/faq', priority: 0.76, changeFrequency: 'monthly' },
    { path: '/auth/login', priority: 0.78, changeFrequency: 'monthly' },
    { path: '/auth/signup', priority: 0.82, changeFrequency: 'monthly' },
    { path: '/guidelines', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/safety', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/prohibited-items', priority: 0.62, changeFrequency: 'monthly' },
    { path: '/moderation-policy', priority: 0.62, changeFrequency: 'monthly' },
    { path: '/report-abuse', priority: 0.62, changeFrequency: 'monthly' },
    { path: '/refund-policy', priority: 0.62, changeFrequency: 'monthly' },
    { path: '/privacy', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/cookie-policy', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.6, changeFrequency: 'monthly' },
  ]

  const staticEntries = corePages.map(p => ({
    url: p.path === '/' ? cleanBase : `${cleanBase}${p.path}`,
    lastModified: p.useDynamicDate ? latestSiteAdDate : STABLE_POLICY_DATE,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }))

  const guideEntries: MetadataRoute.Sitemap = BUYER_GUIDES.map(g => ({
    url: `${cleanBase}/guides/${g.slug}`,
    lastModified: new Date(`${g.updatedDate}T00:00:00.000Z`),
    changeFrequency: 'monthly',
    priority: 0.82,
  }))

  return [...staticEntries, ...guideEntries]
}

export async function buildAllSitemapSections(): Promise<SitemapSections> {
  const nowMs = Date.now()
  if (cachedSections && cachedSections.expiresAt > nowMs) {
    return cachedSections.data
  }

  const baseUrl = getSitemapBaseUrl()
  let ads: {
    id: string
    slug: string | null
    title: string
    description: string
    category: string
    state: string | null
    city: string | null
    updatedAt: Date
  }[] = []
  let sellers: { id: string; username: string | null; updatedAt: Date }[] = []
  let hadDbError = false

  try {
    const [fetchedAds, fetchedSellers] = await Promise.all([
      withRetry(() =>
        prisma.ad.findMany({
          where: getActiveAdWhere(),
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            category: true,
            state: true,
            city: true,
            updatedAt: true,
          },
          orderBy: { updatedAt: 'desc' },
          take: 25000,
        })
      ),
      withRetry(() =>
        prisma.user.findMany({
          where: {
            ads: { some: getActiveAdWhere() },
          },
          select: {
            id: true,
            username: true,
            updatedAt: true,
          },
          take: 2500,
        })
      ).catch(() => [] as { id: string; username: string | null; updatedAt: Date }[]),
    ])
    // Exclude legacy Parasite-SEO blog articles, phone-only titles, safety-flagged posts, and ultra-thin (<12 word) posts from sitemap.xml
    ads = fetchedAds.filter(ad => {
      if (isParasiteSeoOrFakeAdSpam(ad.title, ad.description)) return false
      const safety = evaluateListingSafety(ad.title, ad.description)
      if (safety.isSuspicious) return false
      const cleanBody = cleanDescriptionWithoutSpecs(ad.description).replace(/\s+/g, ' ').trim()
      const wordCount = cleanBody ? cleanBody.split(/\s+/).filter(Boolean).length : 0
      const isFallback = /located in .+\. Contact seller for more information and price inquiry\.?$/i.test(cleanBody)
      return wordCount >= 12 && !isFallback
    })
    sellers = fetchedSellers
  } catch (err) {
    hadDbError = true
    console.error('Sitemap DB fetch error (falling back to cached or full taxonomy):', err)
    if (cachedSections?.data) {
      return cachedSections.data
    }
  }

  const latestSiteAdDate = ads[0]?.updatedAt || new Date()

  // Track freshest real timestamps per taxonomy dimension (strictly validated against canonical slug resolvers)
  const categoryLastMod = new Map<string, Date>()
  const stateLastMod = new Map<string, Date>()
  const cityLastMod = new Map<string, { stateSlug: string; citySlug: string; updatedAt: Date }>()
  const catStateLastMod = new Map<string, { catSlug: string; stateSlug: string; updatedAt: Date }>()
  const catStateCityLastMod = new Map<
    string,
    { catSlug: string; stateSlug: string; citySlug: string; updatedAt: Date }
  >()

function normalizeCanonicalCitySlug(rawCitySlug: string): string {
  const s = rawCitySlug.trim().toLowerCase()
  if (s === 'bangalore') return 'bengaluru'
  if (s === 'gurgaon') return 'gurugram'
  if (s === 'allahabad') return 'prayagraj'
  if (s === 'delhi') return 'new-delhi'
  if (s === 'vizag') return 'visakhapatnam'
  if (s === 'cochin') return 'kochi'
  if (s === 'trivandrum') return 'thiruvananthapuram'
  return s
}

  for (const ad of ads) {
    const adDate = ad.updatedAt || latestSiteAdDate
    const rawCatSlug = ad.category ? slugify(ad.category) : ''
    const rawStateSlug = ad.state ? slugify(ad.state) : ''
    const rawCitySlug = ad.city ? normalizeCanonicalCitySlug(slugify(ad.city)) : ''

    if (rawStateSlug === 'all-india' || rawCitySlug === 'all-india') continue

    const validCategoryName = rawCatSlug ? getCategoryFromSlug(rawCatSlug) : undefined
    const validStateName = rawStateSlug ? getStateFromSlug(rawStateSlug) : undefined
    const validCityName =
      rawCitySlug && validStateName ? getCityFromSlug(rawCitySlug, validStateName) : undefined

    const catSlug = validCategoryName ? slugify(validCategoryName) : ''
    const stateSlug = validStateName ? slugify(validStateName) : ''
    // Strictly require a canonical validated city from india-data.ts so typos/junk cities
    // (e.g. "chandgarh", "ghaziabd", "other", "marseille") never enter sitemap.xml as noindex URLs.
    const citySlug = validCityName ? slugify(validCityName) : ''

    if (catSlug) {
      const prev = categoryLastMod.get(catSlug)
      if (!prev || adDate > prev) categoryLastMod.set(catSlug, adDate)
    }
    if (stateSlug) {
      const prev = stateLastMod.get(stateSlug)
      if (!prev || adDate > prev) stateLastMod.set(stateSlug, adDate)
    }
    if (stateSlug && citySlug) {
      const key = `${stateSlug}__${citySlug}`
      const prev = cityLastMod.get(key)
      if (!prev || adDate > prev.updatedAt) {
        cityLastMod.set(key, { stateSlug, citySlug, updatedAt: adDate })
      }
    }
    if (catSlug && stateSlug) {
      const key = `${catSlug}__${stateSlug}`
      const prev = catStateLastMod.get(key)
      if (!prev || adDate > prev.updatedAt) {
        catStateLastMod.set(key, { catSlug, stateSlug, updatedAt: adDate })
      }
    }
    if (catSlug && stateSlug && citySlug) {
      const key = `${catSlug}__${stateSlug}__${citySlug}`
      const prev = catStateCityLastMod.get(key)
      if (!prev || adDate > prev.updatedAt) {
        catStateCityLastMod.set(key, { catSlug, stateSlug, citySlug, updatedAt: adDate })
      }
    }
  }

  // 1. Static Core Pages
  const pages = dedupeSitemapEntries(buildStaticPages(baseUrl, latestSiteAdDate))

  // 2. Active Marketplace Categories & Topics (Only emit hubs that currently have >= 1 active listing so Google/AdSense never crawls 0-ad pages from sitemap.xml)
  const categoriesRaw: MetadataRoute.Sitemap = []
  for (const cat of CATEGORIES) {
    const catSlug = slugify(cat)
    if (!catSlug || !getCategoryFromSlug(catSlug)) continue
    const activeCatDate = categoryLastMod.get(catSlug)
    if (!hadDbError && !activeCatDate) continue
    categoriesRaw.push({
      url: `${baseUrl}/ads/category/${catSlug}`,
      lastModified: activeCatDate || latestSiteAdDate,
      changeFrequency: 'daily',
      priority: 0.9,
    })
  }
  const topicLastMod = new Map<string, Date>()
  for (const topic of CURATED_SEO_TOPICS) {
    const terms = (topic.searchTerms || []).map(t => t.toLowerCase())
    const allowedCategories =
      topic.slug === 'restaurants-cafes'
        ? ['business', 'real estate', 'commercial equipment', 'food, catering & produce']
        : [topic.category.toLowerCase()]

    for (const ad of ads) {
      if (!ad.category || !allowedCategories.includes(ad.category.trim().toLowerCase())) continue
      const haystack = `${ad.title || ''} ${ad.description || ''}`.toLowerCase()
      if (terms.length === 0 || terms.some(term => haystack.includes(term))) {
        const adDate = ad.updatedAt || latestSiteAdDate
        const prev = topicLastMod.get(topic.slug)
        if (!prev || adDate > prev) topicLastMod.set(topic.slug, adDate)
      }
    }
  }

  for (const topic of CURATED_SEO_TOPICS) {
    const tCatSlug = slugify(topic.category)
    if (!tCatSlug) continue
    const activeTopicDate = topicLastMod.get(topic.slug)
    if (!hadDbError && !activeTopicDate) continue
    categoriesRaw.push({
      url: `${baseUrl}/ads/category/${tCatSlug}/topic/${topic.slug}`,
      lastModified: activeTopicDate || latestSiteAdDate,
      changeFrequency: 'daily',
      priority: 0.91,
    })
  }
  const categories = dedupeSitemapEntries(categoriesRaw)

  // 3. Active States/UTs + Active Category × State combinations (Strictly excludes 0-listing states so sitemap stays 100% high-value content)
  const locationsRaw: MetadataRoute.Sitemap = []

  for (const st of indianStates) {
    const stateSlug = slugify(st.name)
    if (!stateSlug) continue
    const activeStDate = stateLastMod.get(stateSlug)
    if (!hadDbError && !activeStDate) continue
    locationsRaw.push({
      url: `${baseUrl}/ads/state/${stateSlug}`,
      lastModified: activeStDate || STABLE_POLICY_DATE,
      changeFrequency: 'daily',
      priority: 0.88,
    })
  }
  for (const item of catStateLastMod.values()) {
    locationsRaw.push({
      url: `${baseUrl}/ads/category/${item.catSlug}/state/${item.stateSlug}`,
      lastModified: item.updatedAt,
      changeFrequency: 'daily',
      priority: 0.85,
    })
  }
  const locations = dedupeSitemapEntries(locationsRaw)

  // 4. Active Cities & Active Category × City Pages (Strictly excludes 0-listing city hubs)
  const citiesRaw: MetadataRoute.Sitemap = []
  const baselineCities = getAllIndexedStateCities().filter(c => c.isTopMetro)
  const topMetroKeys = new Set(
    baselineCities.map(c => `${c.stateSlug}__${c.citySlug}`)
  )

  for (const c of baselineCities) {
    const key = `${c.stateSlug}__${c.citySlug}`
    const activeCity = cityLastMod.get(key)
    if (!hadDbError && !activeCity) continue
    citiesRaw.push({
      url: `${baseUrl}/ads/state/${c.stateSlug}/city/${c.citySlug}`,
      lastModified: activeCity?.updatedAt || STABLE_POLICY_DATE,
      changeFrequency: 'daily',
      priority: 0.87,
    })
  }

  for (const [key, val] of cityLastMod.entries()) {
    if (!topMetroKeys.has(key)) {
      citiesRaw.push({
        url: `${baseUrl}/ads/state/${val.stateSlug}/city/${val.citySlug}`,
        lastModified: val.updatedAt,
        changeFrequency: 'daily',
        priority: 0.85,
      })
    }
  }

  for (const item of catStateCityLastMod.values()) {
    citiesRaw.push({
      url: `${baseUrl}/ads/category/${item.catSlug}/state/${item.stateSlug}/city/${item.citySlug}`,
      lastModified: item.updatedAt,
      changeFrequency: 'daily',
      priority: 0.86,
    })
  }
  const cities = dedupeSitemapEntries(citiesRaw)

  // 5. All Active, Non-Deleted Classified Advertisements (clean same-origin URLs without third-party CDN links)
  const listings = dedupeSitemapEntries(
    ads.map(ad => ({
      url: `${baseUrl}/ads/${ad.slug || ad.id}`,
      lastModified: ad.updatedAt || latestSiteAdDate,
      changeFrequency: 'daily' as const,
      priority: 0.95,
    }))
  )

  // 6. All Active Seller Storefronts (using canonical handles that match <link rel="canonical"> 100%)
  const sellersList = dedupeSitemapEntries(
    sellers.map(seller => ({
      url: `${baseUrl}/seller/${getCanonicalSellerHandle(seller)}`,
      lastModified: seller.updatedAt || latestSiteAdDate,
      changeFrequency: 'weekly' as const,
      priority: 0.68,
    }))
  )

  const all = dedupeSitemapEntries([
    ...pages.slice(0, 3),
    ...listings,
    ...categories,
    ...locations,
    ...cities,
    ...sellersList,
    ...pages.slice(3),
  ])

  const result: SitemapSections = {
    baseUrl,
    generatedAt: latestSiteAdDate,
    pages,
    categories,
    locations,
    cities,
    listings,
    sellers: sellersList,
    all,
  }

  if (!hadDbError) {
    cachedSections = {
      expiresAt: nowMs + CACHE_TTL_MS,
      data: result,
    }
  }

  return result
}
