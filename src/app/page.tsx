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
  PUBLIC_AD_COUNT_THRESHOLD,
  rankCategoriesByAdsAndDemand,
} from '@/lib/categories-data'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { BUYER_GUIDES } from '@/lib/buyer-guides-data'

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
        url: `${baseUrl}/logo-icon.png`,
        width: 1024,
        height: 1024,
        alt: 'NegoBid Official Marketplace Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NegoBid - Requirement Bidding & Business Negotiation Platform',
    description:
      'Post buyer RFQs to invite competitive bids or list your verified business across India & globally.',
    images: [`${baseUrl}/logo-icon.png`],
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
    const cachedData = await getOrSetCache<HomeFeedCachePayload>(
      'home:feed-v11',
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

  const countMap = new Map<string, number>()
  for (const item of categoryCounts) {
    if (item.category) {
      countMap.set(item.category.trim().toLowerCase(), item.count)
    }
  }

  // Order categories by active ad counts first + flagship Indian categories (Real Estate, Cars/Vehicles, Jobs) at top
  const sortedCategories = rankCategoriesByAdsAndDemand(
    CATEGORIES_DATA.map(c => c.name),
    countMap
  )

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

      {/* ── 1. Two-Way NegoBid Hero & Live Search ── */}
      <section className={styles.hero}>
        <div className={styles.heroBg} aria-hidden />
        <div className="container">
          <div className={styles.heroInner}>
            <div className={`${styles.heroPill} animate-slide-up`}>
              <span className={styles.heroLiveDot} aria-hidden />
              <span>🇮🇳 India-First · 🌍 Global-Ready Two-Way Deal &amp; RFQ Marketplace</span>
            </div>
            <h1 className={`${styles.heroTitle} animate-slide-up`}>
              Buyers Post Requirements.{' '}
              <span className="text-gradient">Sellers Bid &amp; Negotiate.</span>
            </h1>
            <p className={`${styles.heroSub} animate-slide-up`}>
              Zero spam calls. Post structured procurement RFQs to compare seller bids side-by-side—or list your verified business for inquiries, samples &amp; live counter-offers.
            </p>

            {/* Dual Engine Quick Launchpad */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(275px, 1fr))',
                gap: '0.9rem',
                width: '100%',
                maxWidth: '820px',
                margin: '0.5rem auto 1.15rem',
                textAlign: 'left',
              }}
            >
              <Link
                href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                style={{
                  padding: '1rem 1.2rem',
                  borderRadius: '16px',
                  background: 'hsl(var(--bg-card))',
                  border: '1.5px solid rgba(37, 99, 235, 0.35)',
                  boxShadow: '0 8px 24px rgba(29, 78, 216, 0.1)',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#1d4ed8', letterSpacing: '0.03em' }}>
                    🎯 FOR BUYERS · REVERSE BIDDING
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1d4ed8' }}>Post Free &rarr;</span>
                </div>
                <div style={{ fontSize: '1.02rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                  Post Requirement &amp; Invite Bids
                </div>
                <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
                  Phone stays masked until you shortlist a seller bid. Compare price, MOQ &amp; delivery days.
                </div>
              </Link>

              <Link
                href="/dashboard/user/post?type=SELLER_BUSINESS"
                style={{
                  padding: '1rem 1.2rem',
                  borderRadius: '16px',
                  background: 'hsl(var(--bg-card))',
                  border: '1.5px solid rgba(5, 150, 105, 0.38)',
                  boxShadow: '0 8px 24px rgba(5, 150, 105, 0.1)',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#047857', letterSpacing: '0.03em' }}>
                    🏢 FOR SELLERS &amp; AGENCIES
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#047857' }}>List Free &rarr;</span>
                </div>
                <div style={{ fontSize: '1.02rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                  List Your Business &amp; Catalog
                </div>
                <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
                  Receive buyer inquiries, sample requests &amp; counter-offers—and bid on live RFQs.
                </div>
              </Link>
            </div>

            {/* Live Search Bar */}
            <div className={styles.filterFormContainer}>
              <div className={styles.searchGlassHalo}>
                <LiveSearchBar />
              </div>

              <div className={styles.quickChipsBar}>
                <Link href="/requirements" className={styles.quickChip}>
                  🎯 Live Buyer RFQs
                </Link>
                <Link href="/businesses" className={styles.quickChip}>
                  🏢 Verified Businesses
                </Link>
                <Link href="/ads/category/packaging-printing-branding" className={styles.quickChip}>
                  📦 Packaging &amp; Printing
                </Link>
                <Link href="/ads/category/industrial-machinery-raw-materials" className={styles.quickChip}>
                  🏭 Industrial &amp; Manufacturing
                </Link>
                <Link href="/ads/category/b2b-services-it-agencies" className={styles.quickChip}>
                  💻 IT &amp; B2B Agencies
                </Link>
              </div>
            </div>

            <div className={styles.trustStrip}>
              <span className={styles.trustItem}>
                <strong>🔒 Masked Privacy</strong> RFQ Bidding
              </span>
              <span className={styles.trustDot} />
              <span className={styles.trustItem}>
                <strong>✅ GST &amp; Role</strong> Business Badges
              </span>
              <span className={styles.trustDot} />
              <span className={styles.trustItem}>
                <strong>📄 Instant PO</strong> Deal Memo
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 1B. Live Buyer Requirements (RFQ) Board Preview ── */}
      <section className={styles.section} style={{ paddingBottom: '0.5rem' }}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow} style={{ color: '#1d4ed8' }}>🎯 Engine 01 · Reverse Bidding</span>
              <h2 className={styles.sectionTitle}>Live Buyer Requirements Open for Bids</h2>
              <p className={styles.sectionSub}>
                Verified procurement requirements where sellers compete with structured price, MOQ &amp; delivery quotes
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" className="btn btn-primary btn-sm" style={{ borderRadius: '999px', fontWeight: 800 }}>
                + Post Requirement
              </Link>
              <Link href="/requirements" className={styles.sectionActionLink}>
                All Buyer RFQs &rarr;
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
              <span className={styles.sectionEyebrow}>✦ Marketplace Categories</span>
              <h2 className={styles.sectionTitle}>Browse by Category</h2>
              <p className={styles.sectionSub}>
                Explore verified listings across {CATEGORIES_DATA.length} popular Indian classified categories
              </p>
            </div>
            <Link href="/ads" className={styles.sectionActionLink}>
              All Categories &rarr;
            </Link>
          </div>

          <CategoryGrid
            categories={sortedCategories}
            showCounts={totalAds >= PUBLIC_AD_COUNT_THRESHOLD}
          />
        </div>
      </section>

      {/* ── 3. Latest & Featured Listings (Promoted Directly Below Categories for Immediate Buyer Engagement) ── */}
      <section className={styles.featuredSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>🏢 Engine 02 · Interactive Storefronts &amp; Active Deals</span>
              <h2 className={styles.sectionTitle}>Verified Businesses &amp; Active Listings</h2>
              <p className={styles.sectionSub}>Explore manufacturers, wholesalers, exporters, agencies &amp; buyer RFQs across India</p>
            </div>
            <Link href="/businesses" className={styles.sectionActionLink}>
              Business Directory &rarr;
            </Link>
          </div>

          <HomeFeaturedListings
            ads={featuredAds}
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
              <span className={styles.sectionEyebrow}>🗺️ Regional &amp; Metro Directory</span>
              <h2 className={styles.sectionTitle}>Explore Classifieds by State &amp; City</h2>
              <p className={styles.sectionSub}>
                Find hyper-local deals across all 36 Indian States &amp; UTs and {sortedMajorCities.length} commercial city hubs
              </p>
            </div>
            <Link href="/ads" className={styles.sectionActionLink}>
              All India Ads &rarr;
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

      {/* ── 5. Beautified 4-Box Architectural "How MyAdsIndia Works" Showcase ── */}
      <section className={styles.howSection}>
        <div className="container">
          <div className={styles.howShowcaseShell}>
            <div className={styles.howTopRow}>
              <div className={styles.howHeaderCopy}>
                <span className={styles.sectionEyebrow}>⚡ Transparent, Privacy-First &amp; Structured</span>
                <h2 className={styles.sectionTitle}>How NegoBid Works</h2>
                <p className={styles.sectionSub}>
                  Built by business owners to eliminate spam buy-leads and bring structured bidding + negotiation into one network
                </p>
              </div>
              <div className={styles.howHeaderActions}>
                <span className={styles.howGuaranteePill}>🔒 Masked Phone Privacy</span>
                <Link href="/post-free-ad" className={styles.howPostBtn}>
                  <span>+ Post RFQ or Business</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            <div className={styles.howGrid}>
              {/* Box 01 */}
              <div className={styles.howCard} data-accent="orange">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbOrange}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>STEP 01</span>
                </div>
                <h3 className={styles.howTitle}>Snap &amp; Post Free</h3>
                <p className={styles.howDesc}>
                  Upload clear product photos, set your ₹ price &amp; city, and publish your ad live in under 60 seconds.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Free Ads · 90-Day Validity</span>
                </div>
              </div>

              {/* Box 02 */}
              <div className={styles.howCard} data-accent="blue">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbBlue}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                      <path d="M2 12h20" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>STEP 02</span>
                </div>
                <h3 className={styles.howTitle}>Get Instant Local Reach</h3>
                <p className={styles.howDesc}>
                  Reach buyers searching in your city &amp; state—or pin your listing to the top with a ₹99 Spotlight Boost.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ 36 States · 200+ Cities</span>
                </div>
              </div>

              {/* Box 03 */}
              <div className={styles.howCard} data-accent="purple">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbPurple}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      <path d="M8 10h.01" />
                      <path d="M12 10h.01" />
                      <path d="M16 10h.01" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>STEP 03</span>
                </div>
                <h3 className={styles.howTitle}>Chat &amp; Negotiate Live</h3>
                <p className={styles.howDesc}>
                  Signed-in members send counter-offers, chat securely in real time, or connect on WhatsApp &amp; phone.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ Spam-Free Member Chat</span>
                </div>
              </div>

              {/* Box 04 */}
              <div className={styles.howCard} data-accent="green">
                <div className={styles.howCardTop}>
                  <span className={`${styles.howIconOrb} ${styles.howOrbGreen}`}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </span>
                  <span className={styles.howStepPill}>STEP 04</span>
                </div>
                <h3 className={styles.howTitle}>Inspect &amp; Close at 0% Fee</h3>
                <p className={styles.howDesc}>
                  Meet locally in a safe public spot, verify the item in person, and keep 100% of your sale proceeds.
                </p>
                <div className={styles.howCardFooter}>
                  <span className={styles.howCheckBadge}>✓ 0% Sales Commission</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Contained Luxury CTA Card ── */}
      <section className={styles.ctaBanner}>
        <div className="container">
          <div className={styles.ctaCard}>
            <div className={styles.ctaInner}>
              <div className={styles.ctaText}>
                <span className={styles.ctaBadge}>🚀 Instant Free Ads Posting Site</span>
                <h2 className={styles.ctaTitle}>Ready to post free ads &amp; sell locally today?</h2>
                <p className={styles.ctaSub}>List house rent, vehicles, gadgets, or jobs in 60 seconds and reach buyers in your city with 0% brokerage.</p>
              </div>
              <div className={styles.ctaActions}>
                <Link href="/post-free-ad" className={`btn btn-xl ${styles.ctaBtn}`}>
                  Post Free Ad Now 🚀
                </Link>
                <Link href="/ads" className={`btn btn-lg ${styles.ctaSecondaryBtn}`}>
                  Browse Free Ads
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. Pan-India Popular Local Searches & Category × State SEO Matrix (Above Footer) ── */}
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
                  <span>Pan-India Marketplace Directory</span>
                </span>
                <h2 className={styles.seoTitle}>
                  Free Ads, Ads Posting Site &amp; Local Classifieds in Your City
                </h2>
                <p className={styles.seoDesc}>
                  Welcome to <strong>MyAdsIndia</strong> (<strong>My Ads</strong>) — India&apos;s trusted <strong>free classified site</strong> and <strong>ads posting site</strong> across all 36 States &amp; UTs. Browse <strong>ads in my city</strong> across Mumbai, New Delhi, Bengaluru, Hyderabad, Chennai, Pune, Kolkata &amp; Bhubaneswar, post <strong>free ads for house rent</strong> &amp; flats with zero brokerage, trade used cars, bikes &amp; smartphones, or <strong>post ads</strong> for local jobs &amp; services across 200+ Indian cities.
                </p>
              </div>

              <div className={styles.seoMetricsCluster}>
                <div className={styles.seoMetricBox}>
                  <span className={styles.seoMetricValue}>36</span>
                  <span className={styles.seoMetricLabel}>States &amp; UTs</span>
                </div>
                <div className={styles.seoMetricBox}>
                  <span className={styles.seoMetricValue}>200+</span>
                  <span className={styles.seoMetricLabel}>Cities Live</span>
                </div>
                <div className={styles.seoMetricBox}>
                  <span className={styles.seoMetricValue}>0%</span>
                  <span className={styles.seoMetricLabel}>Brokerage</span>
                </div>
                <Link href="/ads" className={styles.seoExploreBtn}>
                  <span>Explore All</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>

            {/* Structured Two-Lane Quick-Jump Band (Metro Hubs + Trending Categories) */}
            <div className={styles.seoQuickBand}>
              <div className={styles.seoQuickRow}>
                <span className={styles.seoLaneLabel}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>Metro Hubs</span>
                </span>
                <div className={styles.seoQuickPills}>
                  {[
                    { label: 'Mumbai', href: '/ads/state/maharashtra/city/mumbai' },
                    { label: 'Bengaluru', href: '/ads/state/karnataka/city/bengaluru' },
                    { label: 'New Delhi', href: '/ads/state/delhi/city/new-delhi' },
                    { label: 'Hyderabad', href: '/ads/state/telangana/city/hyderabad' },
                    { label: 'Chennai', href: '/ads/state/tamil-nadu/city/chennai' },
                    { label: 'Pune', href: '/ads/state/maharashtra/city/pune' },
                    { label: 'Kolkata', href: '/ads/state/west-bengal/city/kolkata' },
                    { label: 'Ahmedabad', href: '/ads/state/gujarat/city/ahmedabad' },
                    { label: 'Jaipur', href: '/ads/state/rajasthan/city/jaipur' },
                    { label: 'Lucknow', href: '/ads/state/uttar-pradesh/city/lucknow' },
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
                  <span>Top Searches</span>
                </span>
                <div className={styles.seoQuickPills}>
                  <Link href="/ads" className={styles.seoFeaturedPill}>
                    <span>All Free Ads</span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                  {[
                    { label: 'Post Free Ads', href: '/post-free-ad' },
                    { label: 'Free Ads for House Rent', href: '/ads/category/real-estate/topic/house-rent' },
                    { label: 'Ads in My City', href: '/ads' },
                    { label: 'House for Rent in Mumbai', href: '/ads/category/real-estate/topic/house-rent/state/maharashtra/city/mumbai' },
                    { label: 'Buy Used Car in Bangalore', href: '/ads/category/vehicles/topic/used-cars/state/karnataka/city/bengaluru' },
                    { label: 'Used Cars & SUVs for Sale', href: '/ads/category/vehicles/topic/used-cars' },
                    { label: 'Plots & Land for Sale', href: '/ads/category/real-estate/topic/plots-land' },
                    { label: 'Flats & Apartments for Rent', href: '/ads/category/real-estate/topic/flats-apartments' },
                    { label: 'Office & Shop Space Rent', href: '/ads/category/real-estate/topic/office-rent-buy' },
                    { label: 'Restaurants, Cafes & Shops', href: '/ads/category/business/topic/restaurants-cafes' },
                    { label: 'Work From Home & Local Jobs', href: '/ads/category/jobs' },
                  ].map(tag => (
                    <Link key={tag.label} href={tag.href} className={styles.seoSearchPill}>
                      {tag.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Structured Category Directory Cards */}
            <div className={styles.bottomKeywordsGrid}>
              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </span>
                  <h3 className={styles.seoDirectoryTitle}>Real Estate &amp; Homes</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/real-estate/state/maharashtra" className={styles.seoDirectoryLink}>
                      <span>Mumbai &amp; Pune Flats for Rent</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/real-estate/state/karnataka" className={styles.seoDirectoryLink}>
                      <span>Bangalore Apartments &amp; Plots</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/real-estate/state/delhi" className={styles.seoDirectoryLink}>
                      <span>Delhi NCR PG, Flats &amp; Offices</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/post-free-ad" className={styles.seoDirectoryLink}>
                      <span>Post Property &amp; House Rent Ad Free</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                      <circle cx="7" cy="17" r="2" />
                      <path d="M9 17h6" />
                      <circle cx="17" cy="17" r="2" />
                    </svg>
                  </span>
                  <h3 className={styles.seoDirectoryTitle}>Cars, Bikes &amp; Scooters</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/vehicles/state/delhi" className={styles.seoDirectoryLink}>
                      <span>Used Cars for Sale in Delhi NCR</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/bikes-scooters" className={styles.seoDirectoryLink}>
                      <span>Second Hand Bikes &amp; Scooters</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/vehicles/state/tamil-nadu" className={styles.seoDirectoryLink}>
                      <span>Pre-Owned SUVs &amp; Cars in Chennai</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/post-free-ad" className={styles.seoDirectoryLink}>
                      <span>Sell Your Car or Bike Free</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                      <path d="M12 18h.01" />
                    </svg>
                  </span>
                  <h3 className={styles.seoDirectoryTitle}>Mobiles, Laptops &amp; Tech</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/mobiles" className={styles.seoDirectoryLink}>
                      <span>Used iPhones &amp; 5G Smartphones</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/electronics/state/maharashtra" className={styles.seoDirectoryLink}>
                      <span>Pre-Owned Laptops &amp; MacBooks</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/electronics" className={styles.seoDirectoryLink}>
                      <span>Smart TVs, ACs &amp; Appliances</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/furniture" className={styles.seoDirectoryLink}>
                      <span>Home &amp; Office Furniture Deals</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>

              <div className={styles.seoDirectoryCard}>
                <div className={styles.seoDirectoryHeader}>
                  <span className={styles.seoDirectoryIcon}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                    </svg>
                  </span>
                  <h3 className={styles.seoDirectoryTitle}>Jobs &amp; Local Services</h3>
                </div>
                <ul className={styles.seoDirectoryList}>
                  <li>
                    <Link href="/ads/category/jobs/state/karnataka" className={styles.seoDirectoryLink}>
                      <span>IT, Sales &amp; Office Jobs</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/jobs" className={styles.seoDirectoryLink}>
                      <span>Work From Home &amp; Part-Time</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/ads/category/services" className={styles.seoDirectoryLink}>
                      <span>Home Repair, Packers &amp; Tutors</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/post-free-ad" className={styles.seoDirectoryLink}>
                      <span>Post Job Vacancy for Free</span>
                      <span className={styles.seoDirectoryArrow} aria-hidden="true">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Editorial Consumer Education & Buyer Inspection Guides Strip */}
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
                  📘 Indian Buyer Safety &amp; Pre-Owned Inspection Checklists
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
                {BUYER_GUIDES.map(guide => (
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
