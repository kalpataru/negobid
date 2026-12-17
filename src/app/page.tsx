import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { getOrSetCache, getCache, setCache } from '@/lib/redis'
import styles from './home.module.css'
import { BASE_URL, getItemListSchema, getFaqSchema, CORE_SEO_KEYWORDS } from '@/lib/seo'
import AdPlacement from '@/components/ad-placement'
import { indianStates } from '@/lib/india-data'
import CategoryGrid from '@/components/category-grid'
import IndiaLocationHub, { MajorCityItem } from '@/components/india-location-hub'
import LiveSearchBar from '@/components/live-search-bar'
import RecentlyViewedSection from '@/components/recently-viewed-section'
import AdCard from '@/components/ad-card'
import HomeFeaturedListings from '@/components/home-featured-listings'
import {
  CATEGORIES_DATA,
  B2B_PRIORITY_CATEGORIES,
  B2B_PRIORITY_SET,
  PUBLIC_AD_COUNT_THRESHOLD,
  rankCategoriesByAdsAndDemand,
} from '@/lib/categories-data'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { BUYER_GUIDES } from '@/lib/buyer-guides-data'
import { ensureMarketplaceDemoSeed, STATIC_FALLBACK_ADS } from '@/lib/demo-marketplace-seed'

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
    'NegoBid is India’s global-ready two-way deal marketplace. Buyers post requirements (RFQs) with masked phone privacy to receive competitive seller bids, and sellers list verified businesses for inquiries, sample requests & live counter-offers.',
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
    title: 'NegoBid – Post Buyer Requirements & Negotiate with Verified Businesses',
    description:
      'Two-way B2B & commercial deal marketplace. Buyers run reverse-bidding RFQs without spam calls; sellers list verified storefronts for inquiries and counter-offers.',
    url: `${baseUrl}/`,
    siteName: 'NegoBid',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${baseUrl}/negobid-mark-v2.png`,
        width: 512,
        height: 512,
        alt: 'NegoBid Official Marketplace Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NegoBid - Requirement Bidding & Business Negotiation Platform',
    description:
      'Post buyer RFQs to invite competitive bids or list your verified business across India & globally.',
    images: [`${baseUrl}/negobid-mark-v2.png`],
  },
}

// Revalidate home page feed in the background every 60 seconds (ISR)
export const revalidate = 60

interface HomeFeedCachePayload {
  featuredAds: any[]
  totalAds: number
  categoryCounts: { category: string; count: number }[]
  stateCounts: { state: string; count: number }[]
  cityCounts: { city: string; count: number }[]
}

// Persistent in-memory fallback snapshot so midnight Neon DB cold starts NEVER serve a "0 ads" empty page to Googlebot
let lastGoodHomeFeed: HomeFeedCachePayload | null = null

export default async function Home() {
  let featuredAds: any[] = []
  let totalAds = 0
  let categoryCounts: { category: string; count: number }[] = []
  let stateCounts: { state: string; count: number }[] = []
  let cityCounts: { city: string; count: number }[] = []

  try {
    await ensureMarketplaceDemoSeed()
    const cachedData = await getOrSetCache<HomeFeedCachePayload>(
      'home:feed-v15',
      60,
      async () => {
        let lastErr: unknown = null
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const [adsData, countData, catCountsData, stateCountsData, cityCountsData] = await Promise.all([
              prisma.ad.findMany({
                where: { status: 'ACTIVE', deletedAt: null },
                take: 25,
                orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                select: {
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
                  user: { select: { id: true, name: true, role: true, companyName: true, gstVerified: true } },
                },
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
            const enrichedAds = (await attachSellerIdentitiesToAds(adsData || [])).map(ad => ({
              ...ad,
              // Truncate long descriptions for homepage AdCard 2-line preview to keep SSR HTML lean & fast for Googlebot
              description:
                typeof ad.description === 'string' && ad.description.length > 260
                  ? ad.description.slice(0, 260)
                  : ad.description,
            }))
            const payload: HomeFeedCachePayload = {
              featuredAds: enrichedAds,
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
            if (payload.featuredAds.length > 0) {
              lastGoodHomeFeed = payload
              setCache('backup:home-feed-last-good', payload, 7 * 24 * 3600).catch(() => {})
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
    featuredAds = cachedData?.featuredAds || []
    totalAds = cachedData?.totalAds || 0
    categoryCounts = cachedData?.categoryCounts || []
    stateCounts = cachedData?.stateCounts || []
    cityCounts = cachedData?.cityCounts || []
  } catch (dbError) {
    console.error('Home page DB fetch error (serving last good snapshot):', dbError)
    const fallbackSnapshot =
      lastGoodHomeFeed || (await getCache<HomeFeedCachePayload>('backup:home-feed-last-good').catch(() => null))
    if (fallbackSnapshot) {
      featuredAds = fallbackSnapshot.featuredAds || []
      totalAds = fallbackSnapshot.totalAds || 0
      categoryCounts = fallbackSnapshot.categoryCounts || []
      stateCounts = fallbackSnapshot.stateCounts || []
      cityCounts = fallbackSnapshot.cityCounts || []
    }
  }

  if (featuredAds.length === 0) {
    featuredAds = STATIC_FALLBACK_ADS
    totalAds = STATIC_FALLBACK_ADS.length
  }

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

  const liveBuyerRfqs = featuredAds.filter(a => a.listingType === 'BUYER_REQUIREMENT').slice(0, 8)
  const liveBusinesses = featuredAds.filter(a => a.listingType !== 'BUYER_REQUIREMENT').slice(0, 8)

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
              Find Verified Suppliers.{' '}
              <span className="text-gradient">Invite Bids &amp; Close Deals.</span>
            </h1>
            <p className={`${styles.heroSub} animate-slide-up`}>
              Manufacturers, wholesalers, and agencies publish GST-verified product catalogs and bid on live procurement requirements—while buyers compare structured quotes without spam calls.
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
                <strong>Masked-Phone</strong> Buyer RFQs
              </span>
              <span className={styles.trustDot} />
              <span className={styles.trustItem}>
                <strong>GST-Verified</strong> Supplier Storefronts
              </span>
              <span className={styles.trustDot} />
              <span className={styles.trustItem}>
                <strong>0% Brokerage</strong> Direct Settlement
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 1A. Compact Two-Way Action Strip ── */}
      <section style={{ padding: '1.35rem 0 0.25rem' }}>
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1rem',
            }}
          >
            <Link
              href="/dashboard/user/post?type=SELLER_BUSINESS"
              className="card"
              style={{
                padding: '1.1rem 1.35rem',
                borderRadius: '16px',
                borderLeft: '4px solid hsl(var(--primary))',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 850, color: '#c2410c', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>
                  FOR MANUFACTURERS, WHOLESALERS &amp; AGENCIES
                </div>
                <div style={{ fontSize: '1.02rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                  Publish Your Product Catalog &amp; Quote Live RFQs
                </div>
                <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginTop: '0.18rem' }}>
                  Display your GSTIN, MOQ, and dispatch lead times; receive direct inquiries and counter-offers.
                </div>
              </div>
              <span
                style={{
                  flexShrink: 0,
                  padding: '0.45rem 0.92rem',
                  borderRadius: '999px',
                  background: 'hsl(var(--primary) / 0.11)',
                  color: '#c2410c',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                }}
              >
                List Free &rarr;
              </span>
            </Link>

            <Link
              href="/dashboard/user/post?type=BUYER_REQUIREMENT"
              className="card"
              style={{
                padding: '1.1rem 1.35rem',
                borderRadius: '16px',
                borderLeft: '4px solid hsl(var(--secondary))',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 850, color: 'hsl(var(--secondary))', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>
                  FOR PROCUREMENT &amp; BUSINESS BUYERS
                </div>
                <div style={{ fontSize: '1.02rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                  Post a Sourcing Requirement &amp; Compare Bids
                </div>
                <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginTop: '0.18rem' }}>
                  Your phone number stays hidden until you shortlist a supplier quote that meets your budget.
                </div>
              </div>
              <span
                style={{
                  flexShrink: 0,
                  padding: '0.45rem 0.92rem',
                  borderRadius: '999px',
                  background: 'hsl(220 85% 50% / 0.1)',
                  color: 'hsl(var(--secondary))',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                }}
              >
                Post RFQ &rarr;
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── 1B. Live Buyer Requirements (RFQ) Board Preview ── */}
      <section className={styles.section} style={{ paddingBottom: '0.5rem' }}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow} style={{ color: 'hsl(var(--secondary))' }}>LIVE PROCUREMENT BOARD</span>
              <h2 className={styles.sectionTitle}>Open Buyer Requirements Accepting Bids</h2>
              <p className={styles.sectionSub}>
                Active commercial purchase requirements where verified suppliers submit unit rates, MOQ, and delivery timelines
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" className="btn btn-primary btn-sm" style={{ borderRadius: '999px', fontWeight: 800 }}>
                + Post Requirement
              </Link>
              <Link href="/requirements" className={styles.sectionActionLink}>
                View All RFQs &rarr;
              </Link>
            </div>
          </div>

          {liveBuyerRfqs.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: '1rem' }}>
              {liveBuyerRfqs.map((rfq, idx) => (
                <AdCard key={rfq.id} ad={rfq} index={idx} />
              ))}
            </div>
          ) : (
            <div
              className="card"
              style={{
                padding: '1.65rem',
                borderRadius: '18px',
                border: '1.5px dashed rgba(37, 99, 235, 0.35)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 850, fontSize: '1.02rem', marginBottom: '0.2rem' }}>
                  🎯 Source faster without getting 20 spam calls
                </div>
                <div style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))' }}>
                  Post your first Buyer Requirement (packaging, bulk garments, raw materials, machinery, or agency project) and compare seller bids side-by-side.
                </div>
              </div>
              <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" className="btn btn-primary" style={{ fontWeight: 850, borderRadius: '12px' }}>
                Post First Requirement &rarr;
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── 2. Focused Category Discovery Dock (Primary Intent + High-Authority SEO Hubs) ── */}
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

      {/* ── 3. Latest & Featured Supplier Catalogs & Active Deals ── */}
      <section className={styles.featuredSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>VERIFIED SUPPLIER CATALOGS</span>
              <h2 className={styles.sectionTitle}>Featured Products, Manufacturers &amp; Active RFQs</h2>
              <p className={styles.sectionSub}>Compare verified business offerings, request trial samples, or negotiate bulk pricing directly</p>
            </div>
            <Link href="/businesses" className={styles.sectionActionLink}>
              All Suppliers &amp; Products &rarr;
            </Link>
          </div>

          <HomeFeaturedListings
            ads={[
              ...featuredAds.filter(a => a.listingType !== 'BUYER_REQUIREMENT'),
              ...featuredAds.filter(a => a.listingType === 'BUYER_REQUIREMENT'),
            ]}
            categories={sortedCategories}
            totalAds={totalAds}
          />

          <div className={styles.viewAllWrap}>
            <Link href="/ads" className="btn btn-secondary btn-lg" style={{ borderRadius: '999px', fontWeight: 800 }}>
              View All Marketplace Listings &rarr;
            </Link>
          </div>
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
                <span className={styles.sectionEyebrow}>TRANSPARENT B2B DEAL WORKFLOW</span>
                <h2 className={styles.sectionTitle}>How NegoBid Replaces Noisy Lead Portals</h2>
                <p className={styles.sectionSub}>
                  Instead of selling one buyer&apos;s phone number to ten cold-callers, NegoBid structures every inquiry, quote, and counter-offer around real commercial specs
                </p>
              </div>
              <div className={styles.howHeaderActions}>
                <span className={styles.howGuaranteePill}>Masked Phone Privacy</span>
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
                  <span className={styles.howStepPill}>SELLERS</span>
                </div>
                <h3 className={styles.howTitle}>List Business &amp; Product Details</h3>
                <p className={styles.howDesc}>
                  Manufacturers, wholesalers &amp; agencies list their company profile, 15-digit GSTIN badge, MOQ, lead time, and product catalog for free.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ GST Badge · Product Storefront</span>
                </div>
              </div>

              {/* Box 02 */}
              <div className={styles.howCard} data-accent="blue">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbBlue}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>BUYERS</span>
                </div>
                <h3 className={styles.howTitle}>Search Sellers or Post RFQs</h3>
                <p className={styles.howDesc}>
                  Buyers search verified sellers &amp; products directly—or post a Buyer Requirement (RFQ) with masked phone privacy so zero spam calls happen.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Search Products or Invite Bids</span>
                </div>
              </div>

              {/* Box 03 */}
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
                  <span className={styles.howStepPill}>BIDDING</span>
                </div>
                <h3 className={styles.howTitle}>Sellers Bid on Requirements</h3>
                <p className={styles.howDesc}>
                  Sellers submit structured bids (Unit Rate, Total Quote, MOQ, Delivery Days &amp; GST%) on live Buyer RFQs. Buyers compare quotes side-by-side.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Side-by-Side Bid Matrix</span>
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
                  <span className={styles.howStepPill}>NEGOTIATE</span>
                </div>
                <h3 className={styles.howTitle}>Negotiate &amp; Print Instant PO</h3>
                <p className={styles.howDesc}>
                  Exchange structured Counter-Offer Deal Cards in live chat, request trial samples, award the winning bid, and print an instant Proforma PO.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Live Counter-Offers · Instant PO</span>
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
                <span className={styles.ctaBadge}>Zero Brokerage · Direct B2B Settlement</span>
                <h2 className={styles.ctaTitle}>Grow your supplier catalog or source your next bulk order</h2>
                <p className={styles.ctaSub}>
                  Launch a free GST-badged storefront with 25 complimentary RFQ Bid Credits, or post a buyer requirement in under two minutes.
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
