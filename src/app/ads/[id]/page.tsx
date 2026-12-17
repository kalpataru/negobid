import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { getOrSetCache } from '@/lib/redis'
import Link from 'next/link'
import { headers } from 'next/headers'
import { notFound, permanentRedirect } from 'next/navigation'
import { parseImages } from '@/lib/image-helper'
import { getSession } from '@/lib/session'
import ReportForm from '@/components/report-form'
import ReportSellerForm from '@/components/report-seller-form'
import {
    evaluateListingSafety,
    hidePublicContactAndLinksForFreeUser,
    isParasiteSeoOrFakeAdSpam,
} from '@/lib/scam-filter'
import { slugify, getClassifiedAdSchema, getBreadcrumbSchema, BASE_URL } from '@/lib/seo'
import { getCategoryMeta } from '@/lib/categories-data'
import AdPlacement from '@/components/ad-placement'
import ImageGallery from '@/components/image-gallery'
import ShareWidget from '@/components/share-widget'
import { formatPrice } from '@/lib/formatters'
import { parseCategorySpecs, cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'
import { getAdExpiryDate, isAdExpired, getActiveAdWhere } from '@/lib/ad-quality'
import { attachSellerIdentitiesToAds, getUserSellerTier } from '@/lib/seller-identity'
import { SELLER_BADGE_MAP } from '@/lib/seller-badge-meta'
import {
    getAdPrivacySettings,
    getUserPrivacySettings,
    resolveEffectiveAdPrivacy,
} from '@/lib/privacy-origin'
import { renewAd } from '@/app/actions/ad'
import RecentlyViewedTracker from '@/components/recently-viewed-tracker'
import RecentlyViewedSection from '@/components/recently-viewed-section'
import RelatedAdsCarousel from '@/components/related-ads-carousel'
import LikeSaveButton from '@/components/like-save-btn'
import MakeOfferModal from '@/components/make-offer-modal'
import MobileStickyAdBar from '@/components/mobile-sticky-ad-bar'
import AdInteractionTracker from '@/components/ad-interaction-tracker'
import AdCard from '@/components/ad-card'
import RfqBiddingWorkspace from '@/components/rfq-bidding-workspace'
import BusinessStorefrontPanel from '@/components/business-storefront-panel'
import { formatBudgetRange, formatDealMoney } from '@/lib/negobid-meta'
import { ensureMarketplaceDemoSeed } from '@/lib/demo-marketplace-seed'
import { cache } from 'react'

const AUTOMATED_CRAWLER_UA_REGEX =
    /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex|applebot|ahrefsbot|semrushbot|mj12bot|dotbot|gptbot|oai-searchbot|claudebot|perplexitybot|bytespider|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|curl|wget|headless|bot|crawler|spider/i

export const dynamic = 'force-dynamic'

const getAd = cache(async (id: string) => {
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            let ad = await prisma.ad.findFirst({
                where: {
                    OR: [{ id }, { slug: id }],
                },
                include: { user: true },
            })
            if (!ad) {
                await ensureMarketplaceDemoSeed()
                ad = await prisma.ad.findFirst({
                    where: {
                        OR: [{ id }, { slug: id }],
                    },
                    include: { user: true },
                })
            }
            return { ad, isDbError: false }
        } catch (e) {
            console.error(`Error in getAd (attempt ${attempt + 1}):`, e)
            if (attempt === 0) {
                await new Promise(r => setTimeout(r, 400))
            }
        }
    }
    return { ad: null, isDbError: true }
})

function extractSubcategoryFromAd(ad: any, specs: Record<string, string>): string | null {
    if (ad.customCategory && ad.customCategory.trim().length > 0) {
        return ad.customCategory.trim()
    }
    const candidateKeys = [
        'Property Type',
        'Listing Purpose',
        'Designation / Job Role',
        'Service Category / Specialization',
        'IT & Software Specialization',
        'Course / Tuition Category',
        'Tuition / Coaching Type',
        'Device Category',
        'Vehicle Type / Fuel',
        'Fuel Type',
        'Seeking Partner (Bride / Groom)',
    ]
    for (const k of candidateKeys) {
        if (specs[k]) return specs[k]
    }
    const catMeta = getCategoryMeta(ad.category)
    if (catMeta.subcategories.length > 0) {
        const text = `${ad.title} ${ad.description}`.toLowerCase()
        for (const sub of catMeta.subcategories) {
            const tokens = sub
                .toLowerCase()
                .split(/[\s,&/()-]+/)
                .filter(t => t.length >= 4)
            if (tokens.some(t => text.includes(t.endsWith('s') ? t.slice(0, -1) : t))) {
                return sub
            }
        }
    }
    return null
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ id: string }>
}): Promise<Metadata> {
    try {
        const { id } = await params
        const { ad, isDbError } = await getAd(id)

        if (isDbError) {
            return {
                title: 'Classified Advertisement | NegoBid',
                description: 'Browse classified advertisements across India on NegoBid.',
            }
        }

        if (!ad) {
            return {
                title: 'Advertisement Not Found | NegoBid',
                robots: { index: false, follow: false },
            }
        }

        const baseUrl = BASE_URL
        const cleanSlug = ad.slug || ad.id
        const images = parseImages(ad.images)
        const firstImg = images[0]
            ? images[0].startsWith('http')
                ? images[0]
                : `${baseUrl}${images[0]}`
            : null

        const expired = isAdExpired(ad)
        const isSold = ad.status === 'SOLD'
        const isNonPublicStatus =
            Boolean(ad.deletedAt) ||
            ad.status === 'REJECTED' ||
            ad.status === 'UNPUBLISHED' ||
            ad.status === 'PENDING'
        const isInactive = ad.status !== 'ACTIVE' || Boolean(ad.deletedAt) || expired

        if (isNonPublicStatus) {
            return {
                title: 'Advertisement Not Available | NegoBid',
                robots: {
                    index: false,
                    follow: false,
                    googleBot: { index: false, follow: false },
                },
            }
        }

        const metaSellerTier = await getUserSellerTier(ad.userId, ad.user.role)
        const isPaidOrBoostedMeta = metaSellerTier !== 'FREE' || Boolean(ad.isFeatured)
        const safeAdTitle = isPaidOrBoostedMeta
            ? ad.title
            : hidePublicContactAndLinksForFreeUser(ad.title)

        const loc = [ad.city, ad.state].filter(Boolean).join(', ')
        const locStr = loc ? ` in ${loc}` : ''

        if (isInactive) {
            const statusLabel = isSold ? 'Sold' : expired ? 'Expired' : 'Closed'
            return {
                title: {
                    absolute: `${safeAdTitle}${locStr} (${statusLabel}) – ${ad.category} | NegoBid`,
                },
                description: `This ${ad.category.toLowerCase()} listing (${safeAdTitle}${locStr}) is currently ${statusLabel.toLowerCase()} on NegoBid. Explore similar active classified advertisements near you.`,
                robots: {
                    index: false,
                    follow: true,
                    googleBot: {
                        index: false,
                        follow: true,
                    },
                },
                alternates: {
                    canonical: `${baseUrl}/ads/${cleanSlug}`,
                },
            }
        }

        const cleanTitle =
            loc && !safeAdTitle.toLowerCase().includes((ad.city || '').toLowerCase())
                ? `${safeAdTitle} in ${ad.city || ad.state} – ${ad.category} | NegoBid`
                : `${safeAdTitle} – ${ad.category} | NegoBid`

        const rawCleanDesc = cleanDescriptionWithoutSpecs(ad.description).replace(/\s+/g, ' ').trim()
        const safeCleanDesc = isPaidOrBoostedMeta
            ? rawCleanDesc
            : hidePublicContactAndLinksForFreeUser(rawCleanDesc)
        const descWordCount = safeCleanDesc.split(/\s+/).filter(Boolean).length
        const isAutoFallbackDesc = /located in .+\. Contact seller for more information and price inquiry\.?$/i.test(
            rawCleanDesc
        )
        const safetyMetaCheck = evaluateListingSafety(ad.title, ad.description)
        const isParasiteSpamMeta = isParasiteSeoOrFakeAdSpam(ad.title, rawCleanDesc)
        const shouldIndexAd =
            descWordCount >= 12 &&
            !isAutoFallbackDesc &&
            !safetyMetaCheck.isSuspicious &&
            !isParasiteSpamMeta

        const priceSegment = ad.price > 0 ? ` listed at ${formatPrice(ad.price)}` : ''
        const rawAdDesc = `${safeAdTitle}${locStr}${priceSegment} in ${ad.category} on NegoBid. ${safeCleanDesc}`
        const metaDesc = rawAdDesc.length > 158 ? rawAdDesc.slice(0, 155) + '...' : rawAdDesc

        return {
            title: {
                absolute: cleanTitle,
            },
            description: metaDesc,
            robots: {
                index: shouldIndexAd,
                follow: true,
                googleBot: {
                    index: shouldIndexAd,
                    follow: true,
                    'max-video-preview': -1,
                    'max-image-preview': 'large',
                    'max-snippet': -1,
                },
            },
            keywords: [
                safeAdTitle.toLowerCase(),
                ad.category.toLowerCase(),
                ad.city ? `${ad.category.toLowerCase()} in ${ad.city.toLowerCase()}` : '',
                ad.state ? `${ad.category.toLowerCase()} in ${ad.state.toLowerCase()}` : '',
                'negobid',
            ].filter(Boolean),
            alternates: {
                canonical: `${baseUrl}/ads/${cleanSlug}`,
            },
            openGraph: {
                title: cleanTitle,
                description: metaDesc,
                url: `${baseUrl}/ads/${cleanSlug}`,
                type: 'article',
                siteName: 'NegoBid',
                images: firstImg
                    ? [
                          {
                              url: firstImg,
                              width: 1200,
                              height: 630,
                              alt: safeAdTitle,
                          },
                      ]
                    : [],
            },
            twitter: {
                card: 'summary_large_image',
                title: cleanTitle,
                description: metaDesc,
                images: firstImg ? [firstImg] : [],
            },
        }
    } catch {
        return {
            title: 'Classified Advertisement | NegoBid',
            description: 'Browse local classified ads across India on NegoBid.',
        }
    }
}

export default async function AdDetailsPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const { ad, isDbError } = await getAd(id)

    if (isDbError) {
        throw new Error('Database temporarily unavailable. Please refresh in a moment.')
    }

    if (!ad) notFound()

    if (ad.slug && id !== ad.slug && id === ad.id) {
        permanentRedirect(`/ads/${ad.slug}`)
    }

    const expired = isAdExpired(ad)
    const expiryDate = getAdExpiryDate(ad)
    const isSold = ad.status === 'SOLD'
    const isUnavailable = ad.status !== 'ACTIVE' || Boolean(ad.deletedAt) || expired

    // Non-blocking human-only view count increment that does NOT mutate `updatedAt`
    // (Prevents Prisma @updatedAt from churning sitemap.xml <lastmod> on every visit or bot crawl)
    if (!isUnavailable) {
        headers()
            .then(h => {
                const ua = h.get('user-agent') || ''
                if (!ua || AUTOMATED_CRAWLER_UA_REGEX.test(ua)) return
                return prisma.$executeRaw`UPDATE "Ad" SET "views" = "views" + 1 WHERE "id" = ${ad.id}`
            })
            .catch(() => {})
    }

    const cleanSlug = ad.slug || ad.id

    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }
    const isOwner = session?.userId === ad.userId
    const isStaff = session?.role === 'ADMIN' || session?.role === 'MODERATOR'

    // Return true HTTP 404 for deleted, rejected, pending, or unpublished ads when visited by anonymous users/crawlers
    // so Google Search & AdSense immediately de-index removed spam listings instead of seeing HTTP 200 soft pages.
    const isHiddenNonPublicAd =
        Boolean(ad.deletedAt) ||
        ad.status === 'REJECTED' ||
        ad.status === 'UNPUBLISHED' ||
        ad.status === 'PENDING'
    if (isHiddenNonPublicAd && !isOwner && !isStaff) {
        notFound()
    }

    let isFavorited = false
    let favoritesCount = 0
    let similarAds: any[] = []
    let sellerTier = await getUserSellerTier(ad.userId, ad.user.role)
    const sellerBadgeMeta = sellerTier !== 'FREE' ? SELLER_BADGE_MAP[sellerTier] : null
    const isVerifiedSellerAccount = Boolean(
        ad.user.emailVerified || ad.user.role === 'ADMIN' || ad.user.role === 'MODERATOR'
    )

    try {
        const [favRow, favCount, cachedSimilar] = await Promise.all([
            session
                ? prisma.favorite
                      .findUnique({
                          where: { userId_adId: { userId: session.userId, adId: ad.id } },
                      })
                      .catch(() => null)
                : Promise.resolve(null),
            getOrSetCache<number>(`home:fav_count:${ad.id}`, 60, async () =>
                prisma.favorite.count({ where: { adId: ad.id } })
            ).catch(() => 0),
            getOrSetCache<any[]>(`home:similar_ads:${ad.category}`, 120, async () => {
                const sameCat = await prisma.ad.findMany({
                    where: getActiveAdWhere({ category: ad.category }),
                    take: 11,
                    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                    include: { user: { select: { id: true, name: true, role: true } } },
                })
                let combined = sameCat
                if (combined.length < 9) {
                    const extraAds = await prisma.ad.findMany({
                        where: getActiveAdWhere({
                            id: { notIn: combined.map(a => a.id) },
                        }),
                        take: 11 - combined.length,
                        orderBy: { createdAt: 'desc' },
                        include: { user: { select: { id: true, name: true, role: true } } },
                    })
                    combined = [...combined, ...extraAds]
                }
                return attachSellerIdentitiesToAds(combined)
            }).catch(() => []),
        ])

        isFavorited = Boolean(favRow)
        favoritesCount = favCount
        similarAds = (cachedSimilar || []).filter(a => a.id !== ad.id).slice(0, 10)
    } catch (e) {
        console.error('Error fetching secondary ad data in AdDetailsPage:', e)
    }

    const images = parseImages(ad.images)
    const imageUrl = images[0] || null
    const baseUrl = BASE_URL

    const specs = parseCategorySpecs(ad.description)
    const cleanDesc = cleanDescriptionWithoutSpecs(ad.description)
    const safetyCheck = evaluateListingSafety(ad.title, ad.description)
    const showSuspiciousCaution = safetyCheck.riskScore > 0
    const isPaidOrBoostedListing = sellerTier !== 'FREE' || Boolean(ad.isFeatured)
    const rawSpecEntries = Object.entries(specs)
    const specEntries: [string, string][] = isPaidOrBoostedListing
        ? rawSpecEntries
        : rawSpecEntries.map(([k, v]) => [k, hidePublicContactAndLinksForFreeUser(v)])
    const displayTitle = isPaidOrBoostedListing
        ? ad.title
        : hidePublicContactAndLinksForFreeUser(ad.title)
    const displayDescription = isPaidOrBoostedListing
        ? cleanDesc || ad.description
        : hidePublicContactAndLinksForFreeUser(cleanDesc || ad.description)
    const displayWordCount = (displayDescription || '').trim().split(/\s+/).filter(Boolean).length
    const isAutoFallbackBody = /located in .+\. Contact seller for more information and price inquiry\.?$/i.test(
        (cleanDesc || ad.description || '').trim()
    )
    const isParasiteSpamBody = isParasiteSeoOrFakeAdSpam(ad.title, cleanDesc || ad.description)
    const hasQualityAdContent =
        !isUnavailable &&
        !showSuspiciousCaution &&
        !isParasiteSpamBody &&
        displayWordCount >= 12 &&
        !isAutoFallbackBody
    const subcategory = extractSubcategoryFromAd(ad, specs)
    const brandSpec = specs['Brand / Make'] || specs['Brand / Model'] || null
    const conditionSpec = specs['Device Condition'] || specs['Item Condition'] || null
    const isNegotiable = specs['Price Negotiable'] === 'Yes'
    const salaryOrRateSpec =
        specs['Salary Range (Min - Max)'] ||
        specs['Estimated Rate / Price Range'] ||
        specs['Estimated Budget / Project Range'] ||
        specs['Course Fee / Tuition Range'] ||
        specs['Fee Range (₹ INR)'] ||
        null

    const [adPrivacy, userPrivacy, rfqBids, currentUserMeta, buyerActiveRfqs] = await Promise.all([
        getAdPrivacySettings(ad.id),
        getUserPrivacySettings(ad.userId, ad.user.showPhonePublicly),
        ad.listingType === 'BUYER_REQUIREMENT'
            ? prisma.bid
                  .findMany({
                      where: { adId: ad.id },
                      orderBy: { createdAt: 'desc' },
                      include: {
                          seller: {
                              select: {
                                  id: true,
                                  name: true,
                                  companyName: true,
                                  gstin: true,
                                  gstVerified: true,
                                  phone: true,
                              },
                          },
                      },
                  })
                  .catch(() => [])
            : Promise.resolve([]),
        session?.userId
            ? prisma.user
                  .findUnique({
                      where: { id: session.userId },
                      select: { gstin: true },
                  })
                  .catch(() => null)
            : Promise.resolve(null),
        session?.userId && ad.listingType !== 'BUYER_REQUIREMENT' && !isOwner
            ? prisma.ad
                  .findMany({
                      where: {
                          userId: session.userId,
                          listingType: 'BUYER_REQUIREMENT',
                          status: 'ACTIVE',
                          awardedBidId: null,
                          deletedAt: null,
                      },
                      select: { id: true, title: true, quantity: true, unit: true },
                      take: 20,
                      orderBy: { createdAt: 'desc' },
                  })
                  .catch(() => [])
            : Promise.resolve([]),
    ])

    const effectivePrivacy = resolveEffectiveAdPrivacy({
        userPrivacy,
        adPrivacy,
        userRealName: ad.user.name,
        userShowPhonePublicly: ad.user.showPhonePublicly,
    })

    const isBuyerRequirement = ad.listingType === 'BUYER_REQUIREMENT'
    const viewerUnlockedBid = Boolean(
        session?.userId &&
            rfqBids.some(b => b.sellerId === session.userId && b.contactUnlocked)
    )

    // Enforce Masked Phone Privacy on Buyer Requirements until buyer shortlists/unlocks the bidding seller
    const canShowPhonePublicly = isBuyerRequirement
        ? ad.rfqPrivacyMode === 'OPEN'
            ? Boolean(effectivePrivacy.canShowPhone)
            : Boolean(isOwner || viewerUnlockedBid)
        : Boolean(effectivePrivacy.canShowPhone)

    const isAllIndiaAd =
        ad.state?.trim().toLowerCase() === 'all india' ||
        ad.city?.trim().toLowerCase() === 'all india' ||
        ad.location?.trim().toLowerCase() === 'all over india'

    const rawFullLocationLabel = effectivePrivacy.hideAddress
        ? `Exact Address Hidden by Seller (${ad.state && !isAllIndiaAd ? ad.state : 'India'})`
        : isAllIndiaAd
          ? effectivePrivacy.baseLocationLabel
              ? `All Over India (Based in ${effectivePrivacy.baseLocationLabel})`
              : 'All Over India'
          : [ad.locality, ad.city, ad.district && ad.district !== ad.city ? ad.district : null, ad.state]
                .filter(Boolean)
                .join(', ') ||
            ad.location ||
            'India'
    const fullLocationLabel = isPaidOrBoostedListing
        ? rawFullLocationLabel
        : hidePublicContactAndLinksForFreeUser(rawFullLocationLabel)

    // Breadcrumbs Schema
    const breadcrumbItems = [
        { name: 'Home', item: `${baseUrl}/` },
        { name: 'All Ads', item: `${baseUrl}/ads` },
        { name: ad.category, item: `${baseUrl}/ads/category/${slugify(ad.category)}` },
    ]
    if (ad.state) {
        breadcrumbItems.push({
            name: ad.state,
            item: `${baseUrl}/ads/category/${slugify(ad.category)}/state/${slugify(ad.state)}`,
        })
    }
    breadcrumbItems.push({
        name: ad.title,
        item: `${baseUrl}/ads/${encodeURIComponent(cleanSlug)}`,
    })

    const breadcrumbSchema = getBreadcrumbSchema(breadcrumbItems)

    // Accurate Schema.org Structured Data (only emitted when genuinely applicable)
    const adSchema = getClassifiedAdSchema({
        title: displayTitle,
        description: displayDescription,
        price: ad.price,
        category: ad.category,
        subcategory,
        brand: brandSpec,
        condition: conditionSpec,
        status: ad.status,
        isExpired: expired,
        expiresAt: expiryDate,
        location: effectivePrivacy.hideAddress ? ad.state : ad.location,
        city: effectivePrivacy.hideAddress ? null : ad.city,
        state: ad.state,
        imageUrl: imageUrl,
        images: images,
        createdAt: ad.createdAt,
        updatedAt: ad.updatedAt,
        url: `${baseUrl}/ads/${cleanSlug}`,
        sellerName: effectivePrivacy.publicSellerName,
    })

    return (
        <div className="container ad-detail-container">
            <RecentlyViewedTracker
                ad={{
                    id: ad.id,
                    slug: ad.slug,
                    title: ad.title,
                    price: ad.price,
                    image: imageUrl,
                    category: ad.category,
                    location: ad.city || ad.state || ad.location,
                }}
            />

            {/* Schema Script Tags */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            {adSchema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(adSchema) }}
                />
            )}

            {/* Breadcrumb Navigation UI */}
            <nav
                aria-label="Breadcrumb"
                className="ad-detail-breadcrumb"
                style={{
                    marginBottom: '0.65rem',
                    fontSize: '0.78rem',
                    color: 'var(--muted)',
                    display: 'flex',
                    alignItems: 'center',
                    overflowX: 'auto',
                    whiteSpace: 'nowrap',
                    scrollbarWidth: 'none',
                    paddingBottom: '0.15rem',
                }}
            >
                <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                    Home
                </Link>
                <span style={{ margin: '0 0.35rem' }}>&gt;</span>
                <Link href="/ads" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                    All Ads
                </Link>
                <span style={{ margin: '0 0.35rem' }}>&gt;</span>
                <Link
                    href={`/ads/category/${slugify(ad.category)}`}
                    style={{ color: 'var(--muted)', textDecoration: 'none' }}
                >
                    {ad.category}
                </Link>
                {subcategory && (
                    <>
                        <span style={{ margin: '0 0.35rem' }}>&gt;</span>
                        <Link
                            href={`/ads/category/${slugify(ad.category)}?sub=${encodeURIComponent(subcategory)}`}
                            style={{ color: 'var(--muted)', textDecoration: 'none' }}
                        >
                            {subcategory}
                        </Link>
                    </>
                )}
                {ad.state && (
                    <>
                        <span style={{ margin: '0 0.35rem' }}>&gt;</span>
                        <Link
                            href={`/ads/category/${slugify(ad.category)}/state/${slugify(ad.state)}`}
                            style={{ color: 'var(--muted)', textDecoration: 'none' }}
                        >
                            {ad.state}
                        </Link>
                    </>
                )}
                <span style={{ margin: '0 0.35rem' }}>&gt;</span>
                <span style={{ color: 'var(--foreground)', fontWeight: 600 }}>{displayTitle}</span>
            </nav>

            {/* Expired / Sold / Inactive Notice Banner */}
            {isUnavailable && (
                <div
                    style={{
                        padding: '1.15rem 1.35rem',
                        marginBottom: '1.5rem',
                        borderRadius: '14px',
                        background: 'hsl(38 92% 50% / 0.12)',
                        border: '1.5px solid hsl(38 92% 50% / 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '1rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', maxWidth: '720px' }}>
                        <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>
                            {isSold ? '🤝' : expired ? '⏰' : '⚠️'}
                        </span>
                        <div>
                            <h2 style={{ margin: '0 0 0.2rem 0', fontSize: '1rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                                {isSold
                                    ? 'This Item Has Been Sold'
                                    : expired
                                      ? `This Advertisement Expired on ${expiryDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                                      : 'This Advertisement Is Currently Inactive'}
                            </h2>
                            <p style={{ margin: 0, fontSize: '0.84rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                                {isOwner
                                    ? 'You can renew this advertisement below to make it active again in search results for another 90 days.'
                                    : `This listing is no longer accepting inquiries. Browse active ${ad.category.toLowerCase()} alternatives below or explore all current listings in ${ad.state || 'India'}.`}
                            </p>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        {(isOwner || isStaff) && (
                            <form action={renewAd.bind(null, ad.id)}>
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm"
                                    style={{ fontWeight: 800, padding: '0.5rem 1.1rem' }}
                                >
                                    🔄 Renew Advertisement
                                </button>
                            </form>
                        )}
                        <Link
                            href={`/ads/category/${slugify(ad.category)}`}
                            className="btn btn-secondary btn-sm"
                            style={{ fontWeight: 750, padding: '0.5rem 1.1rem' }}
                        >
                            Browse Active {ad.category} &rarr;
                        </Link>
                    </div>
                </div>
            )}

            <div className="detail-page-layout-grid">
                <div className="card ad-detail-main-card" style={{ padding: 0, overflow: 'hidden', width: '100%', maxWidth: '100%', minWidth: 0 }}>
                    <ImageGallery images={images} title={displayTitle} />
                    <div className="ad-detail-body">
                        {/* Category, Subcategory, Status, and Date Meta Row */}
                        <div className="ad-detail-badges-row" style={{ display: 'flex', gap: '0.45rem 0.55rem', marginBottom: '0.7rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <Link
                                href={`/ads/category/${slugify(ad.category)}`}
                                className="badge badge-primary"
                                style={{ textDecoration: 'none' }}
                            >
                                {ad.category}
                            </Link>
                            {subcategory && (
                                <Link
                                    href={`/ads/category/${slugify(ad.category)}?sub=${encodeURIComponent(subcategory)}`}
                                    className="badge"
                                    style={{
                                        background: 'hsl(var(--bg-surface))',
                                        border: '1px solid hsl(var(--border))',
                                        color: 'hsl(var(--text-secondary))',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        textDecoration: 'none',
                                    }}
                                >
                                    {subcategory}
                                </Link>
                            )}
                            {ad.isFeatured && !isUnavailable && (
                                <span className="badge badge-featured" style={{ fontSize: '0.7rem' }}>
                                    ⚡ Featured
                                </span>
                            )}
                            {isSold && (
                                <span
                                    className="badge"
                                    style={{
                                        background: 'hsl(var(--danger) / 0.12)',
                                        color: 'hsl(var(--danger))',
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                    }}
                                >
                                    SOLD
                                </span>
                            )}
                            {expired && !isSold && (
                                <span
                                    className="badge"
                                    style={{
                                        background: 'hsl(38 92% 50% / 0.15)',
                                        color: 'hsl(35 90% 35%)',
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                    }}
                                >
                                    EXPIRED
                                </span>
                            )}
                        </div>

                        <h1 className="ad-detail-title">{displayTitle}</h1>

                        {/* Prominent Location & Posting Date Bar */}
                        <div
                            className="ad-detail-meta-bar"
                            style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '0.45rem 1.1rem',
                                alignItems: 'center',
                                fontSize: '0.8rem',
                                color: 'hsl(var(--text-secondary))',
                                paddingBottom: '0.85rem',
                                marginBottom: '1rem',
                                borderBottom: '1px solid hsl(var(--border))',
                            }}
                        >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem', fontWeight: 650 }}>
                                <span>📍</span>
                                <span>{fullLocationLabel}</span>
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
                                <span>📅</span>
                                <span>
                                    {ad.createdAt.toLocaleDateString('en-IN', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                    })}
                                </span>
                            </span>
                        </div>

                        {/* Suspicious Listing Warning Banner (Only when actual scam risk patterns match) */}
                        {showSuspiciousCaution && !isUnavailable && (
                            <div
                                style={{
                                    padding: '0.65rem 0.9rem',
                                    marginBottom: '1rem',
                                    borderRadius: '10px',
                                    background: 'hsl(38 92% 50% / 0.1)',
                                    border: '1.5px solid hsl(38 92% 50% / 0.38)',
                                    fontSize: '0.78rem',
                                    color: 'hsl(var(--text-primary))',
                                    lineHeight: 1.45,
                                    textAlign: 'center',
                                }}
                            >
                                <strong style={{ color: 'hsl(35 90% 34%)' }}>⚠️ Safety Caution:</strong>{' '}
                                Never pay any advance fee or scan QR codes to receive money. Always inspect the item in person first.
                            </div>
                        )}

                        {/* Structured Category Specifications */}
                        {specEntries.length > 0 && (
                            <div
                                style={{
                                    marginBottom: '1rem',
                                    paddingBottom: '0.9rem',
                                    borderBottom: '1px solid hsl(var(--border))',
                                }}
                            >
                                <h2 className="ad-detail-section-heading" style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)', marginBottom: '0.65rem' }}>
                                    Specifications &amp; Details
                                </h2>
                                <div className="responsive-specs-grid">
                                    {specEntries.map(([label, value]) => (
                                        <div key={label} className="responsive-specs-item">
                                            <span className="responsive-specs-label">{label}</span>
                                            <span className="responsive-specs-value">{value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Advertisement Description */}
                        <div style={{ marginBottom: '1rem' }}>
                            <h2 className="ad-detail-section-heading" style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.4rem', color: 'hsl(var(--text-primary))' }}>
                                {isBuyerRequirement ? 'Requirement Specifications & Scope' : 'Business & Product Overview'}
                            </h2>
                            <div className="ad-detail-desc">{displayDescription}</div>
                        </div>

                        {/* NegoBid Two-Way Interactive Engine Workspace */}
                        {!isUnavailable &&
                            (isBuyerRequirement ? (
                                <RfqBiddingWorkspace
                                    adId={ad.id}
                                    adSlug={ad.slug}
                                    adTitle={displayTitle}
                                    currencyCode={ad.currencyCode || 'INR'}
                                    quantity={ad.quantity}
                                    unit={ad.unit}
                                    budgetMin={ad.budgetMin}
                                    budgetMax={ad.budgetMax}
                                    fallbackPrice={ad.price}
                                    deliveryTimeline={ad.deliveryTimeline}
                                    deadline={ad.deadline}
                                    rfqPrivacyMode={ad.rfqPrivacyMode}
                                    requireGstSeller={Boolean(ad.requireGstSeller)}
                                    awardedBidId={ad.awardedBidId}
                                    isOwner={isOwner}
                                    isLoggedIn={Boolean(session)}
                                    currentUserId={session?.userId || null}
                                    currentUserGstin={currentUserMeta?.gstin || null}
                                    bids={rfqBids}
                                />
                            ) : (
                                <BusinessStorefrontPanel
                                    adId={ad.id}
                                    sellerId={ad.userId}
                                    adTitle={displayTitle}
                                    companyName={ad.companyName || ad.user.companyName}
                                    businessType={ad.businessType || ad.user.businessType}
                                    gstin={ad.gstin || ad.user.gstin}
                                    gstVerified={Boolean(ad.user.gstVerified)}
                                    currencyCode={ad.currencyCode || 'INR'}
                                    listingPrice={ad.price}
                                    moq={ad.moq}
                                    moqUnit={ad.moqUnit}
                                    leadTimeDays={ad.leadTimeDays}
                                    supplyCapacity={ad.supplyCapacity}
                                    serviceCoverage={ad.serviceCoverage}
                                    allowSampleRequest={Boolean(ad.allowSampleRequest)}
                                    isOwner={isOwner}
                                    isLoggedIn={Boolean(session)}
                                    buyerActiveRfqs={buyerActiveRfqs}
                                />
                            ))}

                        <div style={{ marginTop: '1.1rem' }}>
                            <ShareWidget title={displayTitle} />
                        </div>
                    </div>
                </div>

                {/* Right Sidebar: Compact Price, Contact Seller, Seller Info, Condensed Trust & Report */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {/* Price & Contact Card */}
                    <div className="card ad-detail-sidebar-card" style={{ padding: 'clamp(0.95rem, 2.5vw, 1.35rem)' }}>
                        <div className="ad-detail-price-header" style={{ marginBottom: '0.95rem' }}>
                            <div className="ad-detail-price-label-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.2rem' }}>
                                <h3 style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', margin: 0, fontWeight: 700 }}>
                                    {isBuyerRequirement
                                        ? 'Target Budget'
                                        : ad.category === 'Jobs'
                                          ? 'Compensation / Salary'
                                          : ad.category === 'Services' || ad.category === 'Tutorial & Classes' || ad.category === 'Education'
                                            ? 'Service Rate / Fee'
                                            : 'Indicative Rate'}
                                </h3>
                                {isNegotiable && ad.price > 0 && (
                                    <span
                                        className="badge"
                                        style={{
                                            fontSize: '0.68rem',
                                            background: 'hsl(142 70% 45% / 0.12)',
                                            color: 'hsl(142 72% 28%)',
                                            fontWeight: 750,
                                        }}
                                    >
                                        Negotiable
                                    </span>
                                )}
                            </div>

                            {isBuyerRequirement ? (
                                <p className="ad-detail-price" style={{ fontSize: '1.35rem', color: '#1d4ed8' }}>
                                    {formatBudgetRange(ad.budgetMin, ad.budgetMax, ad.price, ad.currencyCode || 'INR')}
                                </p>
                            ) : ad.price > 0 ? (
                                <p className="ad-detail-price">{formatDealMoney(ad.price, ad.currencyCode || 'INR')}</p>
                            ) : salaryOrRateSpec ? (
                                <p className="ad-detail-price" style={{ fontSize: '1.3rem' }}>
                                    {salaryOrRateSpec}
                                </p>
                            ) : ad.category === 'Matrimony' ? (
                                <p style={{ fontSize: '1.02rem', fontWeight: 800, color: 'hsl(var(--text-primary))', margin: '0.2rem 0 0 0' }}>
                                    Matrimonial Profile
                                </p>
                            ) : (
                                <p className="ad-detail-price" style={{ fontSize: '1.3rem' }}>
                                    {ad.category === 'Jobs' || ad.category === 'Services' ? 'Contact for Details' : formatPrice(0)}
                                </p>
                            )}
                        </div>

                        {isUnavailable ? (
                            <div
                                style={{
                                    padding: '0.8rem 0.9rem',
                                    borderRadius: '10px',
                                    background: 'hsl(var(--bg-surface))',
                                    border: '1px solid hsl(var(--border))',
                                    fontSize: '0.82rem',
                                    color: 'hsl(var(--text-secondary))',
                                    lineHeight: 1.5,
                                    textAlign: 'center',
                                }}
                            >
                                <strong>Contact Unavailable:</strong> This advertisement is {isSold ? 'sold' : 'expired'} and no longer accepts buyer messages.
                                {(isOwner || isStaff) && (
                                    <form action={renewAd.bind(null, ad.id)} style={{ marginTop: '0.65rem' }}>
                                        <button type="submit" className="btn btn-primary btn-sm" style={{ width: '100%', fontWeight: 800 }}>
                                            🔄 Renew Listing Now
                                        </button>
                                    </form>
                                )}
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                {/* WhatsApp Direct Link (Only for Paid/Boosted Sellers with Public Phone Allowed) */}
                                {ad.user.phone && canShowPhonePublicly ? (
                                    <a
                                        href={`https://wa.me/${ad.user.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello, I'm interested in your listing "${displayTitle}" on NegoBid: ${baseUrl}/ads/${ad.slug || ad.id}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn"
                                        style={{
                                            background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                                            color: 'white',
                                            fontWeight: 800,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.5rem',
                                            boxShadow: '0 4px 14px rgba(37, 211, 102, 0.32)',
                                            padding: '0.7rem 1rem',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <span>💬</span>
                                        <span>Chat on WhatsApp</span>
                                    </a>
                                ) : null}

                                {/* Direct Phone Call (Only for Paid/Boosted Sellers with Public Phone Allowed) */}
                                {ad.user.phone && canShowPhonePublicly ? (
                                    <a
                                        href={`tel:${ad.user.phone}`}
                                        className="btn btn-secondary"
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.5rem',
                                            fontWeight: 750,
                                            padding: '0.65rem 1rem',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <span>📞</span>
                                        <span>Call Seller ({ad.user.phone})</span>
                                    </a>
                                ) : null}

                                {/* Compact Chat-Only / Masked Privacy Indicator */}
                                {!canShowPhonePublicly && (
                                    <div
                                        style={{
                                            padding: '0.55rem 0.75rem',
                                            borderRadius: '10px',
                                            background: isBuyerRequirement ? 'rgba(37, 99, 235, 0.08)' : 'hsl(var(--bg-surface))',
                                            border: isBuyerRequirement ? '1px solid rgba(37, 99, 235, 0.25)' : '1px solid hsl(var(--border))',
                                            fontSize: '0.74rem',
                                            color: isBuyerRequirement ? '#1e40af' : 'hsl(var(--text-secondary))',
                                            textAlign: 'center',
                                            lineHeight: 1.45,
                                            fontWeight: isBuyerRequirement ? 750 : 500,
                                        }}
                                    >
                                        {isBuyerRequirement ? (
                                            <span>🔒 Buyer phone is masked to prevent spam calls. Submit a structured bid on the left to get shortlisted!</span>
                                        ) : (
                                            <span>💬 Connect &amp; negotiate via NegoBid Deal Chat below.</span>
                                        )}
                                    </div>
                                )}

                                {/* Make an Offer Button for Business Storefronts */}
                                {!isOwner && !isBuyerRequirement && ad.price > 0 && (
                                    <MakeOfferModal
                                        adId={ad.id}
                                        sellerId={ad.userId}
                                        listingPrice={ad.price}
                                        adTitle={displayTitle}
                                        isLoggedIn={!!session}
                                        sellerPhone={canShowPhonePublicly ? ad.user.phone : null}
                                        sellerShowPhone={canShowPhonePublicly}
                                        adSlug={ad.slug || ad.id}
                                        imageUrl={imageUrl}
                                        location={ad.city}
                                        variant="sidebar"
                                    />
                                )}

                                {!isOwner && session && (!isBuyerRequirement || canShowPhonePublicly) ? (
                                    <Link
                                        href={`/dashboard/messages?create=${ad.userId}&adId=${ad.id}`}
                                        className="btn btn-primary"
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.5rem',
                                            fontWeight: 750,
                                            padding: '0.68rem 1rem',
                                        }}
                                    >
                                        <span>✉️</span>
                                        <span>{isBuyerRequirement ? 'Open Unlocked Buyer Chat' : 'Direct Business Chat'}</span>
                                    </Link>
                                ) : null}

                                {!session && (
                                    <Link href="/auth/login" className="btn btn-primary" style={{ width: '100%', textAlign: 'center', fontWeight: 750 }}>
                                        Sign In to Chat with Seller
                                    </Link>
                                )}

                                {!isOwner && (
                                    <LikeSaveButton
                                        adId={ad.id}
                                        initialFavorited={isFavorited}
                                        initialCount={favoritesCount}
                                        variant="button"
                                        style={{ width: '100%', justifyContent: 'center' }}
                                    />
                                )}
                            </div>
                        )}
                    </div>

                    {/* Streamlined Seller Info + 1-Line Collapsible Safety & Inline Report Pills */}
                    <div
                        className="card ad-detail-sidebar-card"
                        style={{
                            padding: 'clamp(0.9rem, 2.5vw, 1.25rem)',
                            overflow: 'hidden',
                            minWidth: 0,
                            border: sellerBadgeMeta ? `1.5px solid ${sellerBadgeMeta.pillBorder}` : undefined,
                        }}
                    >
                        <div className="ad-seller-card-top" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.7rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                            <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800 }}>Seller Details</h3>
                            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                                {sellerBadgeMeta ? (
                                    <span
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.28rem',
                                            fontSize: '0.66rem',
                                            fontWeight: 850,
                                            padding: '0.18rem 0.55rem',
                                            borderRadius: '9999px',
                                            background: sellerBadgeMeta.pillBg,
                                            border: `1px solid ${sellerBadgeMeta.pillBorder}`,
                                            color: sellerBadgeMeta.pillColor,
                                        }}
                                    >
                                        <span>{sellerBadgeMeta.icon}</span>
                                        <span>{sellerBadgeMeta.fullLabel}</span>
                                    </span>
                                ) : (
                                    <span className="badge" style={{ fontSize: '0.65rem', fontWeight: 700, background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--text-secondary))' }}>
                                        👤 Member
                                    </span>
                                )}
                                {isVerifiedSellerAccount && (
                                    <span className="badge badge-primary" style={{ fontSize: '0.65rem', fontWeight: 750 }}>
                                        ✅ Verified
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="ad-seller-identity-row" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.7rem', minWidth: 0 }}>
                            <div
                                style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '50%',
                                    background: sellerBadgeMeta
                                        ? sellerBadgeMeta.avatarGradient
                                        : 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 900,
                                    color: 'white',
                                    fontSize: '1rem',
                                    flexShrink: 0,
                                    boxShadow: 'var(--shadow-xs)',
                                }}
                            >
                                {sellerTier === 'ADMIN'
                                    ? '👑'
                                    : effectivePrivacy.hideRealName
                                      ? '🔒'
                                      : effectivePrivacy.publicSellerName.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                                <p style={{ fontWeight: 850, margin: 0, fontSize: '0.92rem', color: 'var(--text-primary)', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                                    {effectivePrivacy.publicSellerName}
                                </p>
                                <p style={{ fontSize: '0.73rem', color: sellerBadgeMeta ? sellerBadgeMeta.pillColor : 'var(--muted)', fontWeight: sellerBadgeMeta ? 750 : 500, margin: '0.1rem 0 0 0' }}>
                                    {effectivePrivacy.hideRealName
                                        ? '🔒 Privacy-Protected Seller'
                                        : sellerBadgeMeta
                                          ? sellerBadgeMeta.tagline
                                          : `Member since ${ad.user.createdAt.getFullYear()}`}
                                </p>
                            </div>
                        </div>

                        {!effectivePrivacy.hideProfileLink && (
                            <Link
                                href={`/seller/${ad.user.username ? slugify(ad.user.username) : ad.userId}`}
                                className="btn btn-secondary btn-sm"
                                style={{
                                    width: '100%',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    padding: '0.45rem 0.85rem',
                                    textAlign: 'center',
                                    marginBottom: '0.65rem',
                                }}
                            >
                                View Seller&apos;s Other Ads &rarr;
                            </Link>
                        )}

                        {/* Compact 1-Line Collapsible Independent Listing & Safety Tips Accordion */}
                        <details className="ad-compact-trust-details">
                            <summary className="ad-compact-trust-summary">
                                <span>🛡️ {sellerTier === 'ADMIN' ? 'Official Listing' : 'Independent Seller'} · Buyer Safety Tips</span>
                                <span style={{ fontSize: '0.68rem', opacity: 0.7 }}>▾</span>
                            </summary>
                            <div className="ad-compact-trust-body">
                                <p style={{ margin: '0 0 0.35rem 0' }}>
                                    {sellerTier === 'ADMIN'
                                        ? 'Published by an official NegoBid administrator account.'
                                        : 'Posted by an independent seller. Inspect the item and verify documents in person before paying.'}
                                </p>
                                <ul style={{ margin: 0, paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                                    <li><strong>Never pay in advance</strong> or scan QR codes to receive money.</li>
                                    <li>Meet in a <strong>safe public place</strong> and check the item first.</li>
                                </ul>
                            </div>
                        </details>

                        {/* Compact Inline Report Pills (Side-by-Side, Zero Clutter) */}
                        {!isOwner && (
                            <div
                                className="ad-compact-report-row"
                                style={{
                                    marginTop: '0.6rem',
                                    paddingTop: '0.6rem',
                                    borderTop: '1px solid hsl(var(--border) / 0.7)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '0.4rem',
                                }}
                            >
                                <ReportForm adId={ad.id} isLoggedIn={!!session} compact />
                                <ReportSellerForm
                                    sellerId={ad.userId}
                                    sellerName={effectivePrivacy.publicSellerName}
                                    isLoggedIn={!!session}
                                    compact
                                />
                            </div>
                        )}
                    </div>

                    <AdPlacement type="square" label="Advertisement" hasContent={hasQualityAdContent} />
                </div>
            </div>

            {/* Related Advertisements — 1-Line Horizontal Scrollable Carousel */}
            {similarAds.length > 0 && (
                <RelatedAdsCarousel
                    ads={similarAds}
                    category={ad.category}
                    categoryHref={`/ads/category/${slugify(ad.category)}`}
                    heading={
                        isUnavailable
                            ? `Active ${ad.category} Alternatives You Can Browse Now`
                            : `Related ${ad.category} Advertisements`
                    }
                />
            )}

            {/* Recently Viewed History */}
            <RecentlyViewedSection currentAdId={ad.id} />

            {/* Phase 10 Analytics Interaction Tracker (WhatsApp & Contact Seller clicks) */}
            <AdInteractionTracker
                mode="ad_detail"
                categoryName={ad.category}
                locationName={ad.city || ad.state || 'India'}
            />

            {/* Mobile Fixed Bottom Action Bar (Only for active listings) */}
            {!isUnavailable && (
                <MobileStickyAdBar
                    adId={ad.id}
                    sellerId={ad.userId}
                    price={ad.price}
                    title={displayTitle}
                    phone={canShowPhonePublicly ? ad.user.phone : null}
                    showPhonePublicly={canShowPhonePublicly}
                    isOwner={isOwner}
                    isLoggedIn={!!session}
                    imageUrl={imageUrl}
                    location={ad.city}
                />
            )}
        </div>
    )
}
