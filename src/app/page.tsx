import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { getOrSetCache, getCache, setCache } from '@/lib/redis'
import styles from './home.module.css'
import { BASE_URL, getCanonicalSellerHandle, getItemListSchema, getFaqSchema, CORE_SEO_KEYWORDS } from '@/lib/seo'
import AdPlacement from '@/components/ad-placement'
import { indianStates } from '@/lib/india-data'
import CategoryGrid from '@/components/category-grid'
import IndiaLocationHub, { MajorCityItem } from '@/components/india-location-hub'
import LiveSearchBar from '@/components/live-search-bar'
import RecentlyViewedSection from '@/components/recently-viewed-section'
import AdCard from '@/components/ad-card'
import HomeFeaturedListings from '@/components/home-featured-listings'
import SellerStorefrontCard, { type SellerStorefrontSummary } from '@/components/seller-storefront-card'
import {
  CATEGORIES_DATA,
  B2B_PRIORITY_CATEGORIES,
  B2B_PRIORITY_SET,
  PUBLIC_AD_COUNT_THRESHOLD,
  rankCategoriesByAdsAndDemand,
} from '@/lib/categories-data'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { BUYER_GUIDES } from '@/lib/buyer-guides-data'
import {
  ensureMarketplaceDemoSeed,
  STATIC_FALLBACK_PRODUCTS,
  STATIC_FALLBACK_RFQS,
  STATIC_FALLBACK_SELLERS,
} from '@/lib/demo-marketplace-seed'

const CATEGORIES = CATEGORIES_DATA

// Demand-weighted priority order for Indian States & UTs so top economic/population hubs lead by default
const PRIORITY_STATE_ORDER: string[] = [
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Gujarat',
  'West Bengal',
  'Odisha',
  'Rajasthan',
  'Kerala',
  'Madhya Pradesh',
  'Haryana',
  'Punjab',
  'Bihar',
  'Andhra Pradesh',
  'Assam',
  'Chhattisgarh',
  'Jharkhand',
  'Chandigarh',
  'Uttarakhand',
  'Goa',
]

const MAJOR_INDIAN_CITIES: { name: string; state: string }[] = [
  { name: 'Mumbai', state: 'Maharashtra' },
  { name: 'New Delhi', state: 'Delhi' },
  { name: 'Bengaluru', state: 'Karnataka' },
  { name: 'Hyderabad', state: 'Telangana' },
  { name: 'Ahmedabad', state: 'Gujarat' },
  { name: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Kolkata', state: 'West Bengal' },
  { name: 'Pune', state: 'Maharashtra' },
  { name: 'Jaipur', state: 'Rajasthan' },
  { name: 'Surat', state: 'Gujarat' },
  { name: 'Lucknow', state: 'Uttar Pradesh' },
  { name: 'Bhubaneswar', state: 'Odisha' },
  { name: 'Noida', state: 'Uttar Pradesh' },
  { name: 'Gurugram', state: 'Haryana' },
  { name: 'Chandigarh', state: 'Chandigarh' },
  { name: 'Kochi', state: 'Kerala' },
  { name: 'Indore', state: 'Madhya Pradesh' },
  { name: 'Nagpur', state: 'Maharashtra' },
  { name: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Patna', state: 'Bihar' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { name: 'Bhopal', state: 'Madhya Pradesh' },
  { name: 'Vadodara', state: 'Gujarat' },
  { name: 'Thane', state: 'Maharashtra' },
  { name: 'Navi Mumbai', state: 'Maharashtra' },
  { name: 'Ghaziabad', state: 'Uttar Pradesh' },
  { name: 'Ludhiana', state: 'Punjab' },
  { name: 'Agra', state: 'Uttar Pradesh' },
  { name: 'Nashik', state: 'Maharashtra' },
  { name: 'Faridabad', state: 'Haryana' },
  { name: 'Kanpur', state: 'Uttar Pradesh' },
  { name: 'Varanasi', state: 'Uttar Pradesh' },
  { name: 'Rajkot', state: 'Gujarat' },
  { name: 'Guwahati', state: 'Assam' },
  { name: 'Ranchi', state: 'Jharkhand' },
  { name: 'Raipur', state: 'Chhattisgarh' },
  { name: 'Dehradun', state: 'Uttarakhand' },
  { name: 'Amritsar', state: 'Punjab' },
  { name: 'Prayagraj', state: 'Uttar Pradesh' },
  { name: 'Vijayawada', state: 'Andhra Pradesh' },
  { name: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Jodhpur', state: 'Rajasthan' },
  { name: 'Kota', state: 'Rajasthan' },
  { name: 'Meerut', state: 'Uttar Pradesh' },
  { name: 'Jabalpur', state: 'Madhya Pradesh' },
  { name: 'Gwalior', state: 'Madhya Pradesh' },
  { name: 'Aurangabad', state: 'Maharashtra' },
  { name: 'Srinagar', state: 'Jammu and Kashmir' },
  { name: 'Dhanbad', state: 'Jharkhand' },
  { name: 'Howrah', state: 'West Bengal' },
]

const baseUrl = BASE_URL

export const metadata: Metadata = {
  title: {
    absolute: 'NegoBid – Buyer Requirement Bidding (RFQ) & Verified Business Negotiation Marketplace',
  },
  description:
    'For Sellers: List your business, display products/services, bid on buyers’ posted requirements, and grow your revenue and profit. For Buyers: Post your requirements to get bids or directly negotiate with trusted sellers for the lowest price and better quality.',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: `${baseUrl}/`,
  },
  openGraph: {
    title: 'NegoBid – List Products, Bid on Requirements & Buy at Lowest Price',
    description:
      'Sellers list their business, display products/services & bid on requirements to grow revenue and profit. Buyers post requirements for bids or negotiate directly with trusted sellers.',
    url: `${baseUrl}/`,
    siteName: 'NegoBid',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${baseUrl}/negobid-mark-v3.png`,
        width: 512,
        height: 512,
        alt: 'NegoBid Official Marketplace Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NegoBid – List Products, Bid on Buyer Requirements & Negotiate Deals',
    description:
      'Sellers display products & bid on requirements to grow profit. Buyers get bids or negotiate directly with trusted sellers for lowest price & better quality.',
    images: [`${baseUrl}/negobid-mark-v3.png`],
  },
}

// Revalidate home page feed in the background every 60 seconds (ISR)
export const revalidate = 60

interface HomeFeedCachePayload {
  sellerProducts: any[]
  buyerRfqs: any[]
  sellerStorefronts: SellerStorefrontSummary[]
  totalAds: number
  categoryCounts: { category: string; count: number }[]
  stateCounts: { state: string; count: number }[]
  cityCounts: { city: string; count: number }[]
}

const HOME_AD_SELECT = {
  id: true,
  listingType: true,
  title: true,
  price: true,
  currencyCode: true,
  countryCode: true,
  quantity: true,
  unit: true,
  budgetMin: true,
  budgetMax: true,
  deliveryTimeline: true,
  rfqPrivacyMode: true,
  awardedBidId: true,
  bidCount: true,
  companyName: true,
  businessType: true,
  gstin: true,
  moq: true,
  moqUnit: true,
  serviceCoverage: true,
  category: true,
  images: true,
  createdAt: true,
  city: true,
  state: true,
  location: true,
  slug: true,
  isFeatured: true,
  views: true,
  description: true,
  userId: true,
  user: {
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      companyName: true,
      businessType: true,
      gstin: true,
      gstVerified: true,
    },
  },
} as const

// Persistent in-memory fallback snapshot so midnight DB cold starts NEVER serve an empty page to Googlebot
let lastGoodHomeFeed: HomeFeedCachePayload | null = null

export default async function Home() {
  let sellerProducts: any[] = []
  let buyerRfqs: any[] = []
  let sellerStorefronts: SellerStorefrontSummary[] = []
  let totalAds = 0
  let categoryCounts: { category: string; count: number }[] = []
  let stateCounts: { state: string; count: number }[] = []
  let cityCounts: { city: string; count: number }[] = []

  try {
    await ensureMarketplaceDemoSeed()
    const cachedData = await getOrSetCache<HomeFeedCachePayload>(
      'home:feed-v17',
      60,
      async () => {
        let lastErr: unknown = null
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const [
              productRows,
              rfqRows,
              countData,
              catCountsData,
              stateCountsData,
              cityCountsData,
            ] = await Promise.all([
              prisma.ad.findMany({
                where: { status: 'ACTIVE', deletedAt: null, listingType: 'SELLER_BUSINESS' },
                take: 32,
                orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                select: HOME_AD_SELECT,
              }),
              prisma.ad.findMany({
                where: { status: 'ACTIVE', deletedAt: null, listingType: 'BUYER_REQUIREMENT' },
                take: 12,
                orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                select: HOME_AD_SELECT,
              }),
              prisma.ad.count({ where: { status: 'ACTIVE', deletedAt: null } }),
              prisma.ad.groupBy({
                by: ['category'],
                _count: { _all: true },
                where: { status: 'ACTIVE', deletedAt: null },
              }),
              prisma.ad.groupBy({
                by: ['state'],
                _count: { _all: true },
                where: { status: 'ACTIVE', deletedAt: null, state: { not: null } },
              }),
              prisma.ad.groupBy({
                by: ['city'],
                _count: { _all: true },
                where: { status: 'ACTIVE', deletedAt: null, city: { not: null } },
              }),
            ])

            const trimAdPreview = (ad: any) => ({
              ...ad,
              description:
                typeof ad.description === 'string' && ad.description.length > 260
                  ? ad.description.slice(0, 260)
                  : ad.description,
            })

            const [enrichedProductsRaw, enrichedRfqsRaw] = await Promise.all([
              attachSellerIdentitiesToAds(productRows || []),
              attachSellerIdentitiesToAds(rfqRows || []),
            ])

            const enrichedProducts = enrichedProductsRaw.map(trimAdPreview)
            const enrichedRfqs = enrichedRfqsRaw.map(trimAdPreview)

            // Build up to 12 unique Verified Seller Storefronts (4 x 3 = 3 full lines on laptop)
            const storefrontMap = new Map<string, SellerStorefrontSummary>()
            for (const ad of enrichedProducts) {
              const sid = ad.userId || ad.user?.id || ad.id
              const existing = storefrontMap.get(sid)
              const cName =
                ad.companyName || ad.user?.companyName || ad.user?.name || 'Verified Business'
              const loc = [ad.city, ad.state].filter(Boolean).join(', ') || 'India'
              if (!existing) {
                storefrontMap.set(sid, {
                  sellerId: sid,
                  handle: ad.user ? getCanonicalSellerHandle(ad.user) : sid,
                  companyName: cName,
                  businessType: ad.businessType || ad.user?.businessType || null,
                  gstin: ad.gstin || ad.user?.gstin || null,
                  gstVerified: Boolean(ad.user?.gstVerified),
                  cityState: loc,
                  primaryCategory: ad.category,
                  serviceCoverage: ad.serviceCoverage || null,
                  productCount: 1,
                  sampleTitles: [ad.title],
                })
              } else {
                existing.productCount += 1
                if (existing.sampleTitles.length < 3) {
                  existing.sampleTitles.push(ad.title)
                }
              }
            }

            if (storefrontMap.size < 12) {
              const extraSellers = await prisma.user.findMany({
                where: {
                  companyName: { not: null },
                  ads: { some: { status: 'ACTIVE', deletedAt: null, listingType: 'SELLER_BUSINESS' } },
                },
                take: 16,
                select: {
                  id: true,
                  name: true,
                  username: true,
                  companyName: true,
                  businessType: true,
                  gstin: true,
                  gstVerified: true,
                  ads: {
                    where: { status: 'ACTIVE', deletedAt: null, listingType: 'SELLER_BUSINESS' },
                    take: 3,
                    select: { title: true, category: true, city: true, state: true, serviceCoverage: true },
                  },
                  _count: {
                    select: {
                      ads: { where: { status: 'ACTIVE', deletedAt: null, listingType: 'SELLER_BUSINESS' } },
                    },
                  },
                },
              })
              for (const u of extraSellers) {
                if (storefrontMap.size >= 12) break
                if (storefrontMap.has(u.id)) continue
                const firstAd = u.ads[0]
                storefrontMap.set(u.id, {
                  sellerId: u.id,
                  handle: getCanonicalSellerHandle(u),
                  companyName: u.companyName || u.name || 'Verified Business',
                  businessType: u.businessType || null,
                  gstin: u.gstin || null,
                  gstVerified: Boolean(u.gstVerified),
                  cityState: [firstAd?.city, firstAd?.state].filter(Boolean).join(', ') || 'India',
                  primaryCategory: firstAd?.category,
                  serviceCoverage: firstAd?.serviceCoverage || null,
                  productCount: u._count.ads || u.ads.length || 1,
                  sampleTitles: u.ads.length > 0 ? u.ads.map(a => a.title) : ['Verified B2B Supplier'],
                })
              }
            }

            const payload: HomeFeedCachePayload = {
              sellerProducts: enrichedProducts.slice(0, 16),
              buyerRfqs: enrichedRfqs.slice(0, 12),
              sellerStorefronts: Array.from(storefrontMap.values()).slice(0, 12),
              totalAds: countData || 0,
              categoryCounts: (catCountsData || []).map(c => ({
                category: c.category,
                count: c._count._all,
              })),
              stateCounts: (stateCountsData || []).map(s => ({
                state: s.state!,
                count: s._count._all,
              })),
              cityCounts: (cityCountsData || []).map(c => ({
                city: c.city!,
                count: c._count._all,
              })),
            }
            if (payload.sellerProducts.length > 0 || payload.buyerRfqs.length > 0) {
              lastGoodHomeFeed = payload
              setCache('backup:home-feed-v17-last-good', payload, 7 * 24 * 3600).catch(() => {})
            }
            return payload
          } catch (err) {
            lastErr = err
            if (attempt === 0) {
              await new Promise(r => setTimeout(r, 700))
            }
          }
        }
        throw lastErr
      }
    )
    sellerProducts = cachedData?.sellerProducts || []
    buyerRfqs = cachedData?.buyerRfqs || []
    sellerStorefronts = cachedData?.sellerStorefronts || []
    totalAds = cachedData?.totalAds || 0
    categoryCounts = cachedData?.categoryCounts || []
    stateCounts = cachedData?.stateCounts || []
    cityCounts = cachedData?.cityCounts || []
  } catch (dbError) {
    console.error('Home page DB fetch error (serving last good snapshot):', dbError)
    const fallbackSnapshot =
      lastGoodHomeFeed ||
      (await getCache<HomeFeedCachePayload>('backup:home-feed-v17-last-good').catch(() => null))
    if (fallbackSnapshot) {
      sellerProducts = fallbackSnapshot.sellerProducts || []
      buyerRfqs = fallbackSnapshot.buyerRfqs || []
      sellerStorefronts = fallbackSnapshot.sellerStorefronts || []
      totalAds = fallbackSnapshot.totalAds || 0
      categoryCounts = fallbackSnapshot.categoryCounts || []
      stateCounts = fallbackSnapshot.stateCounts || []
      cityCounts = fallbackSnapshot.cityCounts || []
    }
  }

  if (sellerProducts.length === 0) {
    sellerProducts = STATIC_FALLBACK_PRODUCTS
  }
  if (buyerRfqs.length === 0) {
    buyerRfqs = STATIC_FALLBACK_RFQS
  }
  if (sellerStorefronts.length === 0) {
    sellerStorefronts = STATIC_FALLBACK_SELLERS
  }
  if (totalAds === 0) {
    totalAds = sellerProducts.length + buyerRfqs.length
  }

  const featuredAds = [...sellerProducts, ...buyerRfqs]

  const countMap = new Map<string, number>()
  for (const item of categoryCounts) {
    if (item.category) {
      countMap.set(item.category.trim().toLowerCase(), item.count)
    }
  }

  // Strictly showcase authentic B2B & commercial verticals on the homepage
  const sortedCategories = rankCategoriesByAdsAndDemand(
    B2B_PRIORITY_CATEGORIES,
    countMap
  ).filter(c => B2B_PRIORITY_SET.has(c.name.toLowerCase()))

  const stateCountMap = new Map<string, number>()
  for (const item of stateCounts) {
    if (item.state) {
      stateCountMap.set(item.state.trim().toLowerCase(), item.count)
    }
  }

  const statePriorityMap = new Map<string, number>(
    PRIORITY_STATE_ORDER.map((name, idx) => [name.toLowerCase(), idx])
  )

  const sortedStates = [...indianStates]
    .map(st => ({
      name: st.name,
      cities: (st.cities || []).slice(0, 8),
      count: stateCountMap.get(st.name.trim().toLowerCase()) || 0,
      _priority: statePriorityMap.get(st.name.trim().toLowerCase()) ?? 999,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count
      if (a._priority !== b._priority) return a._priority - b._priority
      return a.name.localeCompare(b.name)
    })
    .map(({ _priority, ...rest }) => rest)

  const cityCountMap = new Map<string, number>()
  for (const item of cityCounts) {
    if (item.city) {
      cityCountMap.set(item.city.trim().toLowerCase(), item.count)
    }
  }

  const getCityAdCount = (cityName: string): number => {
    const key = cityName.trim().toLowerCase()
    let total = cityCountMap.get(key) || 0
    if (key === 'bengaluru') total += cityCountMap.get('bangalore') || 0
    if (key === 'new delhi') total += cityCountMap.get('delhi') || 0
    if (key === 'gurugram') total += cityCountMap.get('gurgaon') || 0
    if (key === 'prayagraj') total += cityCountMap.get('allahabad') || 0
    return total
  }

  const sortedMajorCities: MajorCityItem[] = MAJOR_INDIAN_CITIES.map((c, idx) => ({
    ...c,
    count: getCityAdCount(c.name),
    _idx: idx,
  }))
    .sort((a, b) => {
      if ((b.count || 0) !== (a.count || 0)) return (b.count || 0) - (a.count || 0)
      return a._idx - b._idx
    })
    .map(({ _idx, ...rest }) => rest)

  const homeItemListSchema = getItemListSchema(
    featuredAds.map(ad => ({
      name: ad.title,
      url: `${baseUrl}/ads/${ad.slug || ad.id}`,
    }))
  )

  const homeFaqs = [
    {
      q: 'How is NegoBid different from IndiaMART or TradeIndia?',
      a: 'Traditional directories sell a buyer’s phone number as a "buy lead" to 10 sellers who immediately spam-call the buyer without structured quotes. On NegoBid, buyers post structured Requirements (RFQs) with masked phone privacy—sellers submit comparable bids (Unit Price, MOQ, Delivery Days, GST%), and the buyer unlocks direct chat only with shortlisted bidders.',
    },
    {
      q: 'What are the two types of listings allowed on NegoBid?',
      a: 'Strictly two high-intent types: (1) Buyer Requirements (RFQs) where buyers specify quantity, specs, and target budget so sellers can bid competitively; and (2) Seller Business Listings where manufacturers, wholesalers, exporters, and service agencies showcase their business so buyers can ask inquiries, request samples, or send counter-offers.',
    },
    {
      q: 'Is NegoBid built for Indian MSMEs as well as global buyers and exporters?',
      a: 'Yes! NegoBid supports all 36 Indian States & 200+ cities with INR & 15-digit GSTIN support out of the box, plus multi-currency quotes (INR, USD, AED, EUR, GBP) and Global Export coverage for international sourcing.',
    },
    {
      q: 'How do live counter-offers and Proforma Deal Memos work?',
      a: 'Inside any deal thread or RFQ bid matrix, you can send structured counter-offers (Price, Quantity, Delivery Timeline, Payment Terms) and click "Award Deal" to automatically generate a printable Proforma Purchase Order / Deal Memo.',
    },
  ]
  const homeFaqSchema = getFaqSchema(homeFaqs)

  const displayedStorefronts = sellerStorefronts.slice(0, 12)
  const displayedBuyerRfqs = buyerRfqs.slice(0, 12)

  return (
    <div className={styles.page}>
      {featuredAds.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homeItemListSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqSchema) }}
      />

      {/* ── 1. Clean, Compact Executive Hero & Live Search (Matches MyAdsIndia Top Panel Polish) ── */}
      <section className={styles.hero}>
        <div className={styles.heroBg} aria-hidden />
        <div className="container">
          <div className={styles.heroInner}>
            <div className={`${styles.heroPill} animate-slide-up`}>
              <span className={styles.heroLiveDot} aria-hidden />
              <svg width="15" height="11" viewBox="0 0 15 11" fill="none" aria-hidden="true" style={{ borderRadius: '2px', flexShrink: 0, boxShadow: '0 0 0 1px rgba(15,23,42,0.12)' }}>
                <rect width="15" height="3.67" fill="#FF9933" />
                <rect y="3.67" width="15" height="3.67" fill="#FFFFFF" />
                <rect y="7.33" width="15" height="3.67" fill="#138808" />
                <circle cx="7.5" cy="5.5" r="1.25" stroke="#1E3A8A" strokeWidth="0.8" />
              </svg>
              <span>India&apos;s Verified B2B Supplier Catalog &amp; Buyer RFQ Marketplace</span>
            </div>
            <h1 className={`${styles.heroTitle} animate-slide-up`}>
              Trusted Sellers &amp; Smart Buyers.{' '}
              <span className="text-gradient">Bid, Negotiate &amp; Grow.</span>
            </h1>
            <p className={`${styles.heroSub} animate-slide-up`} style={{ maxWidth: '820px' }}>
              <strong>For Sellers:</strong> List your business, display products &amp; services, and bid on buyer requirements to grow revenue and profit.{' '}
              <strong>For Buyers:</strong> Post requirements to get bids or negotiate directly with trusted sellers for the lowest price and better quality.
            </p>

            {/* Live Search Bar — Positioned high above the fold with clean pill geometry */}
            <div className={styles.filterFormContainer}>
              <LiveSearchBar
                categories={CATEGORIES_DATA.filter(c => B2B_PRIORITY_SET.has(c.name.toLowerCase()))}
              />

              <div className={styles.quickChipsBar}>
                <Link
                  href="/dashboard/user/post?type=SELLER_BUSINESS"
                  className={styles.quickChip}
                  style={{ borderColor: 'hsl(25 95% 53% / 0.35)', fontWeight: 750 }}
                >
                  + List Business &amp; Products
                </Link>
                <Link
                  href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                  className={styles.quickChip}
                  style={{ borderColor: 'hsl(220 85% 50% / 0.32)', fontWeight: 750 }}
                >
                  + Post Buyer RFQ (Get Bids)
                </Link>
                <Link href="/businesses?view=sellers" className={styles.quickChip}>
                  Verified Storefronts
                </Link>
                <Link href="/ads/category/packaging-printing-branding" className={styles.quickChip}>
                  Packaging &amp; Printing
                </Link>
                <Link href="/ads/category/industrial-machinery-raw-materials" className={styles.quickChip}>
                  Industrial &amp; Machinery
                </Link>
                <Link href="/ads/category/b2b-services-it-agencies" className={styles.quickChip}>
                  IT &amp; B2B Agencies
                </Link>
              </div>
            </div>

            <div className={styles.trustStrip}>
              <span className={styles.trustItem}>
                <strong>Trusted Sellers</strong> Better Quality
              </span>
              <span className={styles.trustDot} />
              <span className={styles.trustItem}>
                <strong>Lowest Price</strong> via Bidding &amp; Negotiation
              </span>
              <span className={styles.trustDot} />
              <span className={styles.trustItem}>
                <strong>0% Commission</strong> Higher Seller Profit
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 1A. Prominent Two-Way Value Cards: For Sellers & For Buyers ── */}
      <section style={{ padding: '1.45rem 0 0.35rem' }}>
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
              gap: '1.15rem',
            }}
          >
            {/* Card 1: For Sellers */}
            <div
              className="card"
              style={{
                padding: '1.35rem 1.5rem',
                borderRadius: '18px',
                borderTop: '4px solid hsl(var(--primary))',
                background: 'linear-gradient(180deg, hsl(25 95% 53% / 0.045) 0%, hsl(var(--bg-card)) 45%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.95rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.73rem',
                    fontWeight: 900,
                    color: '#c2410c',
                    background: 'hsl(var(--primary) / 0.11)',
                    padding: '0.24rem 0.72rem',
                    borderRadius: '999px',
                    letterSpacing: '0.04em',
                    marginBottom: '0.65rem',
                  }}
                >
                  FOR SELLERS &amp; BUSINESS OWNERS
                </div>
                <h2 style={{ fontSize: '1.16rem', fontWeight: 900, color: 'hsl(var(--text-primary))', margin: '0 0 0.4rem', lineHeight: 1.3 }}>
                  List Your Business, Display Products/Services &amp; Grow Profit
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.58 }}>
                  List your business and display products or services, bid for buyers&apos; posted requirements, and grow your revenue and profit with 0% middleman commission.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                <Link
                  href="/dashboard/user/post?type=SELLER_BUSINESS"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: '999px', fontWeight: 800, padding: '0.52rem 1.05rem' }}
                >
                  + List Business &amp; Products &rarr;
                </Link>
                <Link
                  href="/requirements"
                  className="btn btn-secondary btn-sm"
                  style={{ borderRadius: '999px', fontWeight: 750, padding: '0.52rem 0.95rem' }}
                >
                  Bid on Buyer Requirements
                </Link>
              </div>
            </div>

            {/* Card 2: For Buyers */}
            <div
              className="card"
              style={{
                padding: '1.35rem 1.5rem',
                borderRadius: '18px',
                borderTop: '4px solid hsl(var(--secondary))',
                background: 'linear-gradient(180deg, hsl(220 85% 50% / 0.045) 0%, hsl(var(--bg-card)) 45%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.95rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.73rem',
                    fontWeight: 900,
                    color: 'hsl(var(--secondary))',
                    background: 'hsl(220 85% 50% / 0.1)',
                    padding: '0.24rem 0.72rem',
                    borderRadius: '999px',
                    letterSpacing: '0.04em',
                    marginBottom: '0.65rem',
                  }}
                >
                  FOR BUYERS &amp; PROCUREMENT
                </div>
                <h2 style={{ fontSize: '1.16rem', fontWeight: 900, color: 'hsl(var(--text-primary))', margin: '0 0 0.4rem', lineHeight: 1.3 }}>
                  Get Bids or Negotiate Directly for Lowest Price &amp; Better Quality
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.58 }}>
                  Post your requirements to get competitive bids or directly negotiate with sellers — buy products and services from trusted sellers at the lowest price and better quality.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                <Link
                  href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                  className="btn btn-secondary btn-sm"
                  style={{
                    borderRadius: '999px',
                    fontWeight: 800,
                    padding: '0.52rem 1.05rem',
                    background: 'hsl(var(--secondary))',
                    color: '#ffffff',
                    borderColor: 'hsl(var(--secondary))',
                  }}
                >
                  + Post Your Requirement &rarr;
                </Link>
                <Link
                  href="/businesses"
                  className="btn btn-secondary btn-sm"
                  style={{ borderRadius: '999px', fontWeight: 750, padding: '0.52rem 0.95rem' }}
                >
                  Browse Trusted Sellers
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 1B. Verified Seller Storefronts Panel (12 Storefronts = 3 Lines of 4 Cards on Laptop) ── */}
      <section className={styles.storefrontsSection}>
        <div className="container">
          <div className={styles.storefrontsPanelShell}>
            <div className={styles.sectionHeader} style={{ marginBottom: '1.15rem' }}>
              <div>
                <span className={styles.sectionEyebrow}>TRUSTED SELLER STOREFRONTS · GST VERIFIED</span>
                <h2 className={styles.sectionTitle}>Verified Manufacturers, Exporters &amp; Service Agencies</h2>
                <p className={styles.sectionSub}>
                  Explore trusted seller storefronts, browse their product catalogs, or start a direct price negotiation
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <Link
                  href="/dashboard/user/post?type=SELLER_BUSINESS"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: '999px', fontWeight: 800 }}
                >
                  + List Your Business
                </Link>
                <Link href="/businesses?view=sellers" className={styles.sectionActionLink}>
                  All Seller Storefronts &rarr;
                </Link>
              </div>
            </div>

            <div className={styles.fourColPanelGrid}>
              {displayedStorefronts.map(seller => (
                <SellerStorefrontCard key={seller.sellerId} seller={seller} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Featured Seller Products & Services Catalog ── */}
      <section className={styles.featuredSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>SELLER PRODUCTS &amp; SERVICES CATALOG</span>
              <h2 className={styles.sectionTitle}>Featured Products &amp; B2B Services for Direct Negotiation</h2>
              <p className={styles.sectionSub}>
                Compare factory-direct products and commercial services, request trial samples, or send live counter-offers
              </p>
            </div>
            <Link href="/businesses" className={styles.sectionActionLink}>
              All Products &amp; Services &rarr;
            </Link>
          </div>

          <HomeFeaturedListings
            ads={sellerProducts}
            categories={sortedCategories}
            totalAds={totalAds}
          />

          <div className={styles.viewAllWrap}>
            <Link href="/businesses" className="btn btn-secondary btn-lg" style={{ borderRadius: '999px', fontWeight: 800 }}>
              Explore All Seller Products &amp; Services &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* ── 3. Dedicated Posted Buyer Requirements Panel (12 Requirements = 3 Lines of 4 Cards on Laptop) ── */}
      <section className={styles.rfqBoardSection}>
        <div className="container">
          <div className={styles.rfqPanelShell}>
            <div className={styles.sectionHeader} style={{ marginBottom: '1.15rem' }}>
              <div>
                <span className={styles.sectionEyebrow} style={{ color: 'hsl(var(--secondary))' }}>
                  BUYERS&apos; POSTED REQUIREMENTS · OPEN FOR SELLER BIDS
                </span>
                <h2 className={styles.sectionTitle}>Posted Buyer Requirements Accepting Competitive Bids</h2>
                <p className={styles.sectionSub}>
                  Live procurement RFQs with target budget, quantity, and timeline — sellers submit structured quotes to win orders
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <Link
                  href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                  className="btn btn-secondary btn-sm"
                  style={{
                    borderRadius: '999px',
                    fontWeight: 800,
                    background: 'hsl(var(--secondary))',
                    color: '#ffffff',
                    borderColor: 'hsl(var(--secondary))',
                  }}
                >
                  + Post Your Requirement
                </Link>
                <Link href="/requirements" className={styles.sectionActionLink}>
                  View All Posted Requirements &rarr;
                </Link>
              </div>
            </div>

            <div className={styles.fourColPanelGrid}>
              {displayedBuyerRfqs.map((rfq, idx) => (
                <AdCard key={rfq.id} ad={rfq} index={idx} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Focused Category Discovery Dock (Primary Intent + High-Authority SEO Hubs) ── */}
      <section id="categories" className={styles.section}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>COMMERCIAL SECTORS</span>
              <h2 className={styles.sectionTitle}>Browse Suppliers &amp; RFQs by Industry</h2>
              <p className={styles.sectionSub}>
                Direct factory, wholesale, and agency sourcing across {sortedCategories.length} core commercial &amp; industrial verticals
              </p>
            </div>
            <Link href="/businesses" className={styles.sectionActionLink}>
              Supplier Directory &rarr;
            </Link>
          </div>

          <CategoryGrid
            categories={sortedCategories}
            showCounts={totalAds >= PUBLIC_AD_COUNT_THRESHOLD}
          />
        </div>
      </section>

      {/* ── 4. Unified Regional SEO & Discovery Hub (36 States/UTs + 50 Major Cities) ── */}
      <section id="states" className={styles.statesSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>REGIONAL TRADE CORRIDORS</span>
              <h2 className={styles.sectionTitle}>Source by Industrial State &amp; Commercial City</h2>
              <p className={styles.sectionSub}>
                Filter manufacturers, distributors, and procurement RFQs across all 36 States &amp; UTs and {sortedMajorCities.length} major industrial hubs
              </p>
            </div>
            <Link href="/businesses" className={styles.sectionActionLink}>
              Pan-India Directory &rarr;
            </Link>
          </div>

          <IndiaLocationHub
            states={sortedStates}
            cities={sortedMajorCities}
            showCounts={totalAds >= PUBLIC_AD_COUNT_THRESHOLD}
          />
        </div>
      </section>

      {/* ── Recently Viewed (1-Line Scrollable up to 10 Ads) ── */}
      <div className="container">
        <RecentlyViewedSection />
      </div>

      {/* Google AdSense / Sponsored Leaderboard Placement */}
      <div className="container" style={{ margin: '0.25rem auto' }}>
        <AdPlacement type="horizontal" label="Featured Partner Advertisement" hasContent={featuredAds.length > 0} />
      </div>

      {/* ── 5. 4-Box Architectural "How NegoBid Works" Two-Way Deal Showcase ── */}
      <section className={styles.howSection}>
        <div className="container">
          <div className={styles.howShowcaseShell}>
            <div className={styles.howTopRow}>
              <div className={styles.howHeaderCopy}>
                <span className={styles.sectionEyebrow}>HOW NEGOBID HELPS SELLERS &amp; BUYERS WIN</span>
                <h2 className={styles.sectionTitle}>Higher Revenue for Sellers. Lowest Price &amp; Better Quality for Buyers.</h2>
                <p className={styles.sectionSub}>
                  Whether you want to showcase your business &amp; bid on live buyer requirements, or source quality products at the lowest negotiated price
                </p>
              </div>
              <div className={styles.howHeaderActions}>
                <span className={styles.howGuaranteePill}>0% Commission · Trusted Deals</span>
                <Link href="/post-free-ad" className={styles.howPostBtn}>
                  <span>Get Started Free</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            <div className={styles.howGrid}>
              {/* Box 01 */}
              <div className={styles.howCard} data-accent="green">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbGreen}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 21h18" />
                      <path d="M5 21V7l8-4v18" />
                      <path d="M19 21V11l-6-4" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>FOR SELLERS</span>
                </div>
                <h3 className={styles.howTitle}>List Business &amp; Display Products/Services</h3>
                <p className={styles.howDesc}>
                  Create your verified business storefront with GSTIN, MOQ, and full product or service catalog so serious buyers discover you directly.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Verified Business Storefront</span>
                </div>
              </div>

              {/* Box 02 */}
              <div className={styles.howCard} data-accent="orange">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbOrange}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m14 13-8.5 8.5a2.12 2.12 0 1 1-3-3L11 10" />
                      <path d="m16 16 6-6" />
                      <path d="m8 8 6-6" />
                      <path d="m9 7 8 8" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>FOR SELLERS</span>
                </div>
                <h3 className={styles.howTitle}>Bid on Requirements &amp; Grow Profit</h3>
                <p className={styles.howDesc}>
                  Bid directly on buyers&apos; posted requirements, close recurring bulk orders with 0% commission, and grow your revenue and profit.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Grow Revenue &amp; Profit</span>
                </div>
              </div>

              {/* Box 03 */}
              <div className={styles.howCard} data-accent="blue">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbBlue}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>FOR BUYERS</span>
                </div>
                <h3 className={styles.howTitle}>Post Requirements &amp; Get Competitive Bids</h3>
                <p className={styles.howDesc}>
                  Post your requirement once with masked phone privacy and compare structured quotes from multiple sellers competing for your order.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Multiple Bids · Zero Spam Calls</span>
                </div>
              </div>

              {/* Box 04 */}
              <div className={styles.howCard} data-accent="purple">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbPurple}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      <path d="m9 11 2 2 4-4" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>FOR BUYERS</span>
                </div>
                <h3 className={styles.howTitle}>Negotiate for Lowest Price &amp; Better Quality</h3>
                <p className={styles.howDesc}>
                  Directly negotiate counter-offers and request samples so you buy from trusted sellers at the lowest price with assured quality.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Lowest Price &amp; Better Quality</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Two-Way B2B CTA Banner ── */}
      <section className={styles.ctaBanner}>
        <div className="container">
          <div className={styles.ctaCard}>
            <div className={styles.ctaInner}>
              <div className={styles.ctaText}>
                <span className={styles.ctaBadge}>Grow Seller Profit · Save on Every Purchase</span>
                <h2 className={styles.ctaTitle}>Grow your business revenue or buy from trusted sellers at the lowest price</h2>
                <p className={styles.ctaSub}>
                  Sellers list their business, display products/services, and bid on buyer requirements. Buyers post requirements for bids or negotiate directly for better quality and savings.
                </p>
              </div>
              <div className={styles.ctaActions}>
                <Link href="/dashboard/user/post?type=SELLER_BUSINESS" className={`btn btn-xl ${styles.ctaBtn}`}>
                  List Business &amp; Products
                </Link>
                <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" className={`btn btn-lg ${styles.ctaSecondaryBtn}`}>
                  Post Buyer Requirement
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. Pan-India Industrial Hubs & Two-Way Sourcing Matrix (Above Footer) ── */}
      <section className={styles.seoShowcaseSection}>
        <div className="container">
          <div className={styles.seoShowcaseShell}>
            {/* Balanced Editorial Header + Coverage Metrics */}
            <div className={styles.seoShowcaseTop}>
              <div className={styles.seoHeaderCopy}>
                <span className={styles.seoBadge}>
                  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" aria-hidden="true" className={styles.seoFlagSvg}>
                    <rect width="16" height="4" rx="1" fill="#FF9933" />
                    <rect y="4" width="16" height="4" fill="#FFFFFF" />
                    <rect y="8" width="16" height="4" rx="1" fill="#138808" />
                    <circle cx="8" cy="6" r="1.35" stroke="#1E3A8A" strokeWidth="0.9" />
                  </svg>
                  <span>India-First · Global Sourcing Network</span>
                </span>
                <h2 className={styles.seoTitle}>
                  Two-Way Buyer Requirement Bidding (RFQ) &amp; Verified Seller Business Marketplace
                </h2>
                <p className={styles.seoDesc}>
                  Welcome to <strong>NegoBid</strong> (<strong>negobid.com</strong>) — where <strong>business owners and sellers</strong> publish verified company details, GSTIN badges, and negotiable product catalogs while bidding on live procurement requirements, and where <strong>buyers</strong> search verified suppliers, request samples, send structured counter-offers, or post <strong>Buyer Requirements (RFQs)</strong> across Mumbai, Delhi NCR, Bengaluru, Surat, Ahmedabad, Pune, Hyderabad, Chennai, Kolkata &amp; Bhubaneswar.
                </p>
              </div>

              <div className={styles.seoMetricsCluster}>
                <div className={styles.seoMetricBox}>
                  <span className={styles.seoMetricValue}>36</span>
                  <span className={styles.seoMetricLabel}>States &amp; UTs</span>
                </div>
                <div className={styles.seoMetricBox}>
                  <span className={styles.seoMetricValue}>5</span>
                  <span className={styles.seoMetricLabel}>Currencies</span>
                </div>
                <div className={styles.seoMetricBox}>
                  <span className={styles.seoMetricValue}>0%</span>
                  <span className={styles.seoMetricLabel}>Spam Calls</span>
                </div>
                <Link href="/businesses" className={styles.seoExploreBtn}>
                  <span>Find Sellers</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>

            {/* Structured Two-Lane Quick-Jump Band (Industrial Hubs + Popular Sourcing) */}
            <div className={styles.seoQuickBand}>
              <div className={styles.seoQuickRow}>
                <span className={styles.seoLaneLabel}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>Industrial Hubs</span>
                </span>
                <div className={styles.seoQuickPills}>
                  {[
                    { label: 'Mumbai', href: '/ads/state/maharashtra/city/mumbai' },
                    { label: 'Surat', href: '/ads/state/gujarat/city/surat' },
                    { label: 'Ahmedabad', href: '/ads/state/gujarat/city/ahmedabad' },
                    { label: 'New Delhi', href: '/ads/state/delhi/city/new-delhi' },
                    { label: 'Bengaluru', href: '/ads/state/karnataka/city/bengaluru' },
                    { label: 'Pune', href: '/ads/state/maharashtra/city/pune' },
                    { label: 'Hyderabad', href: '/ads/state/telangana/city/hyderabad' },
                    { label: 'Chennai', href: '/ads/state/tamil-nadu/city/chennai' },
                    { label: 'Coimbatore', href: '/ads/state/tamil-nadu/city/coimbatore' },
                    { label: 'Ludhiana', href: '/ads/state/punjab/city/ludhiana' },
                    { label: 'Kolkata', href: '/ads/state/west-bengal/city/kolkata' },
                    { label: 'Bhubaneswar', href: '/ads/state/odisha/city/bhubaneswar' },
                  ].map(city => (
                    <Link key={city.label} href={city.href} className={styles.seoCityPill}>
                      <span className={styles.seoCityDot} aria-hidden="true" />
                      <span>{city.label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className={styles.seoQuickDivider} />

              <div className={styles.seoQuickRow}>
                <span className={styles.seoLaneLabel}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                    <polyline points="16 7 22 7 22 13" />
                  </svg>
                  <span>Quick Actions</span>
                </span>
                <div className={styles.seoQuickPills}>
                  <Link href="/businesses" className={styles.seoFeaturedPill}>
                    <span>Search All Sellers &amp; Products</span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                  {[
                    { label: 'Live Buyer RFQs Open for Bids', href: '/requirements' },
                    { label: 'Verified Seller Companies', href: '/businesses?view=sellers' },
                    { label: 'List Business & Product Catalog', href: '/dashboard/user/post?type=SELLER_BUSINESS' },
                    { label: 'Post Buyer Requirement (RFQ)', href: '/dashboard/user/post?type=BUYER_REQUIREMENT' },
                    { label: 'Corrugated Box & Pouch Suppliers', href: '/ads/category/packaging-printing-branding' },
                    { label: 'Industrial Machinery & Metals', href: '/ads/category/industrial-machinery-raw-materials' },
                    { label: 'Bulk Garments & FMCG Wholesalers', href: '/ads/category/wholesale-apparel-fmcg' },
                    { label: 'Web, App & B2B Agencies', href: '/ads/category/b2b-services-it-agencies' },
                  ].map(tag => (
                    <Link key={tag.label} href={tag.href} className={styles.seoSearchPill}>
                      {tag.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Structured B2B Industry Directory Cards */}
            <div className={styles.bottomKeywordsGrid}>
              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>📦</span>
                  <h3 className={styles.seoDirectoryTitle}>Packaging, Printing &amp; Branding</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/packaging-printing-branding?sub=Corrugated+Boxes+%26+Cartons" className={styles.seoDirectoryLink}>
                      <span>Corrugated Boxes &amp; Custom Cartons</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/packaging-printing-branding?sub=Stand-Up+Pouches+%26+Flexible+Packaging" className={styles.seoDirectoryLink}>
                      <span>Stand-Up Pouches &amp; Flexible Packaging</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/packaging-printing-branding?sub=Product+Labels%2C+Stickers+%26+Barcodes" className={styles.seoDirectoryLink}>
                      <span>Product Labels, Stickers &amp; Barcodes</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/requirements?category=Packaging%2C+Printing+%26+Branding" className={styles.seoDirectoryLink}>
                      <span>Bid on Packaging Buyer RFQs</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>🏭</span>
                  <h3 className={styles.seoDirectoryTitle}>Industrial &amp; Raw Materials</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/industrial-machinery-raw-materials?sub=Industrial+Machinery+%26+Spare+Parts" className={styles.seoDirectoryLink}>
                      <span>Industrial Machinery &amp; Spare Parts</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/industrial-machinery-raw-materials?sub=Metals%2C+Steel%2C+Pipes+%26+Fabrication" className={styles.seoDirectoryLink}>
                      <span>Metals, Steel, Pipes &amp; Fabrication</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/industrial-machinery-raw-materials?sub=Plastics%2C+Polymers+%26+Packaging+Raw+Material" className={styles.seoDirectoryLink}>
                      <span>Polymers, Resins &amp; Raw Materials</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/requirements?category=Industrial%2C+Machinery+%26+Raw+Materials" className={styles.seoDirectoryLink}>
                      <span>Bid on Industrial Buyer RFQs</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>🧥</span>
                  <h3 className={styles.seoDirectoryTitle}>Wholesale, Apparel &amp; FMCG</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/wholesale-apparel-fmcg?sub=Bulk+T-Shirts%2C+Uniforms+%26+Garments" className={styles.seoDirectoryLink}>
                      <span>Bulk T-Shirts, Uniforms &amp; Garments</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/wholesale-apparel-fmcg?sub=Fabrics%2C+Yarn+%26+Textile+Mills" className={styles.seoDirectoryLink}>
                      <span>Fabrics, Yarn &amp; Textile Manufacturers</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/wholesale-apparel-fmcg?sub=Corporate+Gifting+%26+Promotional+Items" className={styles.seoDirectoryLink}>
                      <span>Corporate Gifting &amp; Merchandise</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/wholesale-apparel-fmcg?sub=FMCG%2C+Spices%2C+Dry+Fruits+%26+Agro+Bulk" className={styles.seoDirectoryLink}>
                      <span>FMCG, Spices &amp; Agro Wholesale</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>💻</span>
                  <h3 className={styles.seoDirectoryTitle}>B2B Services, IT &amp; Agencies</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/b2b-services-it-agencies?sub=Web%2C+Ecommerce+%26+Mobile+App+Development" className={styles.seoDirectoryLink}>
                      <span>Web, Ecommerce &amp; App Development</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/b2b-services-it-agencies?sub=Digital+Marketing%2C+SEO+%26+Branding+Agencies" className={styles.seoDirectoryLink}>
                      <span>Digital Marketing &amp; SEO Agencies</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/b2b-services-it-agencies?sub=CA%2C+GST%2C+Trademark+%26+Legal+Compliance" className={styles.seoDirectoryLink}>
                      <span>CA, GST, Trademark &amp; Compliance</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/b2b-services-it-agencies?sub=B2B+Cargo%2C+Freight+%26+Warehousing" className={styles.seoDirectoryLink}>
                      <span>B2B Cargo, Freight &amp; Warehousing</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Procurement & Seller Verification Guides Strip */}
            <div
              style={{
                marginTop: '1.25rem',
                paddingTop: '1.15rem',
                borderTop: '1px solid hsl(var(--border) / 0.8)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginBottom: '0.75rem',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                  📘 Procurement Verification &amp; Deal Safety Checklists
                </h3>
                <Link
                  href="/guides"
                  style={{ fontSize: '0.78rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}
                >
                  View All Guides &rarr;
                </Link>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                  gap: '0.65rem',
                }}
              >
                {BUYER_GUIDES.slice(0, 4).map(guide => (
                  <Link
                    key={guide.slug}
                    href={`/guides/${guide.slug}`}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: '12px',
                      background: 'hsl(var(--bg-surface) / 0.75)',
                      border: '1px solid hsl(var(--border))',
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--primary))' }}>
                      {guide.icon} {guide.category} · {guide.readTimeMinutes} min read
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'hsl(var(--text-primary))', lineHeight: 1.35 }}>
                      {guide.shortTitle}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Compact Visible Homepage FAQ Grid (Matches FAQPage Schema for Rich Snippets) */}
            <div
              style={{
                marginTop: '1.25rem',
                paddingTop: '1.15rem',
                borderTop: '1px solid hsl(var(--border) / 0.8)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '0.75rem',
              }}
            >
              {homeFaqs.map(faq => (
                <div
                  key={faq.q}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '14px',
                    background: 'hsl(var(--bg-surface) / 0.7)',
                    border: '1px solid hsl(var(--border))',
                  }}
                >
                  <h3 style={{ margin: '0 0 0.3rem', fontSize: '0.86rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                    {faq.q}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.77rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
