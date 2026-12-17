import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import { getOrSetCache } from '@/lib/redis'
import Link from 'next/link'
import { permanentRedirect } from 'next/navigation'
import styles from '../ads.module.css'
import AdPlacement from '@/components/ad-placement'
import {
  slugify,
  getCategoryFromSlug,
  getStateFromSlug,
  getCityFromSlug,
  getStateForCity,
  generateKeywords,
  getBreadcrumbSchema,
  getItemListSchema,
  getFaqSchema,
  BASE_URL,
} from '@/lib/seo'
import {
  getCategoryMeta,
  CATEGORIES_DATA,
  getCuratedTopicBySlug,
  PUBLIC_AD_COUNT_THRESHOLD,
} from '@/lib/categories-data'
import { CURATED_HIGH_INTENT_HUB_PATHS } from '@/lib/sitemap-data'
import { getSidebarCategoriesWithCounts } from '@/lib/category-helper'
import { indianStates } from '@/lib/india-data'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import AdInteractionTracker from '@/components/ad-interaction-tracker'
import DynamicAdsCatalog from '@/components/dynamic-ads-catalog'
import AdsSidebarFilters from '@/components/ads-sidebar-filters'
import { cache } from 'react'

const INDIAN_STATES = indianStates.map(s => s.name)

const AD_CARD_SELECT = {
  id: true,
  slug: true,
  listingType: true,
  title: true,
  description: true,
  price: true,
  currencyCode: true,
  countryCode: true,
  quantity: true,
  unit: true,
  budgetMin: true,
  budgetMax: true,
  deliveryTimeline: true,
  rfqPrivacyMode: true,
  requireGstSeller: true,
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
  city: true,
  state: true,
  locality: true,
  location: true,
  isFeatured: true,
  createdAt: true,
  userId: true,
  user: {
    select: {
      id: true,
      name: true,
      role: true,
      companyName: true,
      gstVerified: true,
    },
  },
}

const getCachedAdCount = cache(async (whereJson: string) => {
  return getOrSetCache<number>(`home:ads_count:${whereJson}`, 90, async () => {
    const where = JSON.parse(whereJson)
    return prisma.ad.count({ where })
  })
})

const getCachedFallbackAds = async () => {
  return getOrSetCache<any[]>('home:ads_fallback:latest8', 120, async () => {
    const rawFallback = await prisma.ad.findMany({
      where: getActiveAdWhere(),
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 8,
      select: AD_CARD_SELECT,
    })
    return attachSellerIdentitiesToAds(rawFallback)
  })
}

export const revalidate = 120

function parseSlugTaxonomy(slugArray: string[]) {
  let categoryName: string | undefined = undefined
  let rawCategorySlug: string | undefined = undefined
  let topicSlug: string | undefined = undefined
  let stateName: string | undefined = undefined
  let cityName: string | undefined = undefined

  for (let i = 0; i < slugArray.length; i++) {
    if (slugArray[i] === 'category' && i + 1 < slugArray.length) {
      rawCategorySlug = slugArray[i + 1].toLowerCase()
      categoryName = getCategoryFromSlug(slugArray[i + 1]) || 'INVALID_CATEGORY_FILTER'
      i++
    } else if (slugArray[i] === 'topic' && i + 1 < slugArray.length) {
      const matchedTopic = getCuratedTopicBySlug(slugArray[i + 1])
      topicSlug = matchedTopic ? matchedTopic.slug : 'INVALID_TOPIC_FILTER'
      if (matchedTopic && !categoryName) {
        categoryName = matchedTopic.category
      }
      i++
    } else if (slugArray[i] === 'state' && i + 1 < slugArray.length) {
      stateName = getStateFromSlug(slugArray[i + 1]) || 'INVALID_STATE_FILTER'
      i++
    } else if (slugArray[i] === 'city' && i + 1 < slugArray.length) {
      const validSt = stateName && stateName !== 'INVALID_STATE_FILTER' ? stateName : undefined
      cityName = getCityFromSlug(slugArray[i + 1], validSt) || 'INVALID_CITY_FILTER'
      if (!stateName && cityName !== 'INVALID_CITY_FILTER') {
        const inferredState = getStateForCity(cityName)
        if (inferredState) stateName = inferredState
      }
      i++
    }
  }

  return { categoryName, rawCategorySlug, topicSlug, stateName, cityName }
}

function buildActiveWhereClause(params: {
  categoryName?: string
  topicSlug?: string
  stateName?: string
  city?: string
  area?: string
  search?: string
  sub?: string
  minPrice?: string
  maxPrice?: string
  listingType?: string
}) {
  const { categoryName, topicSlug, stateName, city, area, search, sub, minPrice, maxPrice, listingType } = params
  const where: any = getActiveAdWhere()
  if (listingType === 'SELLER_BUSINESS' || listingType === 'BUYER_REQUIREMENT') {
    where.listingType = listingType
  }
  const matchedTopic = topicSlug ? getCuratedTopicBySlug(topicSlug) : undefined

  if (matchedTopic?.slug === 'restaurants-cafes') {
    where.category = {
      in: ['Business', 'Real Estate', 'Commercial Equipment', 'Food, Catering & Produce'],
    }
  } else if (categoryName) {
    where.category = categoryName
  }

  const andConditions: any[] = []

  if (matchedTopic && matchedTopic.searchTerms.length > 0) {
    const topicOr: any[] = []
    for (const term of matchedTopic.searchTerms) {
      topicOr.push(
        { title: { contains: term, mode: 'insensitive' as const } },
        { description: { contains: term, mode: 'insensitive' as const } },
        { customCategory: { contains: term, mode: 'insensitive' as const } }
      )
    }
    andConditions.push({ OR: topicOr })
  }

  if (stateName) {
    andConditions.push({
      OR: [
        { state: stateName },
        { state: 'All India' },
      ],
    })
  }

  if (search) {
    andConditions.push({
      OR: [
        { title: { contains: search, mode: 'insensitive' as const } },
        { companyName: { contains: search, mode: 'insensitive' as const } },
        { description: { contains: search, mode: 'insensitive' as const } },
        { category: { contains: search, mode: 'insensitive' as const } },
        { customCategory: { contains: search, mode: 'insensitive' as const } },
        { location: { contains: search, mode: 'insensitive' as const } },
        { district: { contains: search, mode: 'insensitive' as const } },
        { locality: { contains: search, mode: 'insensitive' as const } },
        { user: { companyName: { contains: search, mode: 'insensitive' as const } } },
        { user: { name: { contains: search, mode: 'insensitive' as const } } },
      ],
    })
  }

  if (sub) {
    const tokens = sub
      .split(/[\s,&/()-]+/)
      .map(t => t.trim())
      .filter(t => t.length >= 3 && !['and', 'for', 'the', 'with'].includes(t.toLowerCase()))
    const subOr: any[] = [
      { title: { contains: sub, mode: 'insensitive' as const } },
      { description: { contains: sub, mode: 'insensitive' as const } },
      { customCategory: { contains: sub, mode: 'insensitive' as const } },
    ]
    for (const token of tokens) {
      const singular = token.endsWith('s') && token.length > 4 ? token.slice(0, -1) : token
      subOr.push(
        { title: { contains: singular, mode: 'insensitive' as const } },
        { description: { contains: singular, mode: 'insensitive' as const } }
      )
    }
    andConditions.push({ OR: subOr })
  }

  if (city) {
    const lowerCity = city.trim().toLowerCase()
    const cityVariants = new Set<string>([city.trim()])
    if (lowerCity === 'bengaluru' || lowerCity === 'bangalore') {
      cityVariants.add('Bengaluru')
      cityVariants.add('Bangalore')
    } else if (lowerCity === 'new delhi' || lowerCity === 'delhi') {
      cityVariants.add('New Delhi')
      cityVariants.add('Delhi')
    } else if (lowerCity === 'gurugram' || lowerCity === 'gurgaon') {
      cityVariants.add('Gurugram')
      cityVariants.add('Gurgaon')
    } else if (lowerCity === 'prayagraj' || lowerCity === 'allahabad') {
      cityVariants.add('Prayagraj')
      cityVariants.add('Allahabad')
    } else if (lowerCity === 'visakhapatnam' || lowerCity === 'vizag') {
      cityVariants.add('Visakhapatnam')
      cityVariants.add('Vizag')
    } else if (lowerCity === 'kochi' || lowerCity === 'cochin') {
      cityVariants.add('Kochi')
      cityVariants.add('Cochin')
    } else if (lowerCity === 'thiruvananthapuram' || lowerCity === 'trivandrum') {
      cityVariants.add('Thiruvananthapuram')
      cityVariants.add('Trivandrum')
    }

    const cityOr: any[] = [{ state: 'All India' }]
    for (const variant of cityVariants) {
      cityOr.push(
        { city: { contains: variant, mode: 'insensitive' as const } },
        { location: { contains: variant, mode: 'insensitive' as const } },
        { district: { contains: variant, mode: 'insensitive' as const } }
      )
    }
    andConditions.push({ OR: cityOr })
  }

  if (area) {
    andConditions.push({
      OR: [
        { locality: { contains: area, mode: 'insensitive' as const } },
        { city: { contains: area, mode: 'insensitive' as const } },
        { district: { contains: area, mode: 'insensitive' as const } },
        { location: { contains: area, mode: 'insensitive' as const } },
      ],
    })
  }

  if (andConditions.length > 0) {
    where.AND = andConditions
  }

  if (minPrice || maxPrice) {
    where.price = {}
    if (minPrice) where.price.gte = parseFloat(minPrice)
    if (maxPrice) where.price.lte = parseFloat(maxPrice)
  }

  return where
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>
  searchParams: Promise<{
    search?: string
    category?: string
    state?: string
    city?: string
    area?: string
    sub?: string
    minPrice?: string
    maxPrice?: string
    sort?: string
    page?: string
  }>
}): Promise<Metadata> {
  try {
    const resolvedParams = await params
    const resolvedSearchParams = await searchParams
    const { search, minPrice, maxPrice, sort, city: queryCity, area, sub, page } = resolvedSearchParams
    const slugArray = resolvedParams.slug || []

    const { categoryName, topicSlug, stateName, cityName: slugCity } = parseSlugTaxonomy(slugArray)
    const effectiveCityRaw = slugCity || queryCity

    const isInvalidSlug =
      categoryName === 'INVALID_CATEGORY_FILTER' ||
      topicSlug === 'INVALID_TOPIC_FILTER' ||
      stateName === 'INVALID_STATE_FILTER' ||
      effectiveCityRaw === 'INVALID_CITY_FILTER'

    const validCategory = !isInvalidSlug ? categoryName : undefined
    const validTopic = !isInvalidSlug && topicSlug ? getCuratedTopicBySlug(topicSlug) : undefined
    const validState = !isInvalidSlug ? stateName : undefined
    const validCity = !isInvalidSlug ? effectiveCityRaw : undefined

    const keywords = generateKeywords(validCategory, validState, search, validCity)
    const baseUrl = BASE_URL

    let title = 'Verified Sellers, Products & Buyer Requirements (RFQs) | NegoBid'
    let description =
      'Search verified sellers, manufacturers, wholesale products, and live buyer requirements (RFQs) on NegoBid. Compare structured bids, request samples, and negotiate directly.'

    const locDisplay =
      area && validCity
        ? `${area}, ${validCity}`
        : validCity && validState && validCity.toLowerCase() !== validState.toLowerCase()
          ? `${validCity}, ${validState}`
          : validCity || validState

    if (validTopic && locDisplay) {
      title = `${validTopic.h1Title} in ${locDisplay} – Sellers & RFQs | NegoBid`
      description = `Find verified ${validTopic.h1Title.toLowerCase()} suppliers and buyer requirements in ${locDisplay} on NegoBid. Send counter-offers or submit competitive bids.`
    } else if (validTopic) {
      title = validTopic.seoTitle
      description = validTopic.seoDescription
    } else if (validCategory && locDisplay) {
      const catMeta = getCategoryMeta(validCategory)
      title = `${validCategory} Sellers, Products & RFQs in ${locDisplay} | NegoBid`
      const desc = `Explore verified ${validCategory.toLowerCase()} businesses, products, and buyer requirements in ${locDisplay} on NegoBid. ${catMeta.description}.`
      description = desc.length > 160 ? desc.slice(0, 157) + '...' : desc
    } else if (validCategory) {
      const catMeta = getCategoryMeta(validCategory)
      if (sub) {
        title = `${sub} – ${validCategory} Sellers & RFQs | NegoBid`
        description = `Source ${sub} under ${validCategory} on NegoBid. Compare seller pricing, MOQ, and lead time or post a buyer requirement to invite bids.`
      } else {
        title = catMeta.seoTitle
        description = catMeta.seoDescription
      }
    } else if (locDisplay) {
      title = `Sellers, Products & Buyer RFQs in ${locDisplay} | NegoBid`
      description = `Discover verified businesses, manufacturers, products, and live buyer requirements in ${locDisplay} on NegoBid. Post RFQs or negotiate directly with sellers.`
    } else if (search) {
      const s = search.length > 45 ? search.slice(0, 42) + '...' : search
      title = `${s} – Sellers, Products & RFQs | NegoBid`
      description = `Explore verified sellers, products, and buyer requirements matching "${s}" on NegoBid. Compare quotes and negotiate live.`
    }

    const pageNumber = page ? parseInt(page, 10) : 1
    const isPaginated = pageNumber > 1

    if (isPaginated) {
      title = `${title} – Page ${pageNumber}`
    }

    let canonicalPath = '/ads'
    if (validCategory) {
      canonicalPath += `/category/${slugify(validCategory)}`
    }
    if (validTopic) {
      canonicalPath += `/topic/${validTopic.slug}`
    }
    if (validState) {
      canonicalPath += `/state/${slugify(validState)}`
    }
    if (validCity) {
      canonicalPath += `/city/${slugify(validCity)}`
    }

    const canonicalUrl = isPaginated
      ? `${baseUrl}${canonicalPath}?page=${pageNumber}`
      : `${baseUrl}${canonicalPath}`

    // Avoid indexing empty or thin category/location/filter pages
    let activeListingCount = 0
    if (!isInvalidSlug) {
      try {
        const where = buildActiveWhereClause({
          categoryName: validCategory,
          topicSlug: validTopic?.slug,
          stateName: validState,
          city: validCity,
          area,
          search,
          sub,
          minPrice,
          maxPrice,
        })
        activeListingCount = await getCachedAdCount(JSON.stringify(where))
      } catch {
        activeListingCount = 0
      }
    }

    const hasFacetedQueryFilters = Boolean(
      search || sub || area || minPrice || maxPrice || (sort && sort !== 'newest')
    )
    // Only index the main /ads catalog or taxonomy hubs that currently contain >= 1 real active listing.
    // Empty 0-listing category/topic/state/city pages stay crawlable (follow: true) for internal link equity
    // without polluting Google Search or AdSense reviews with empty/templated doorway pages.
    const isRootAdsBrowse = Boolean(!validCategory && !validTopic && !validState && !validCity)
    const shouldIndex =
      !isInvalidSlug &&
      !hasFacetedQueryFilters &&
      (activeListingCount > 0 || (!isPaginated && isRootAdsBrowse))

    return {
      title: {
        absolute: title,
      },
      description,
      keywords,
      robots: {
        index: shouldIndex,
        follow: true,
        googleBot: {
          index: shouldIndex,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        type: 'website',
        siteName: 'NegoBid',
        locale: 'en_IN',
        images: [
          {
            url: `${baseUrl}/negobid-mark-v2.png`,
            width: 512,
            height: 512,
            alt: title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [`${baseUrl}/negobid-mark-v2.png`],
      },
    }
  } catch {
    return {
      title: 'Explore Sellers, Products & Buyer RFQs | NegoBid',
      description:
        'Search verified sellers, products, and live buyer requirements across India & globally on NegoBid.',
    }
  }
}

export default async function AdsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>
  searchParams: Promise<{
    category?: string
    state?: string
    search?: string
    city?: string
    area?: string
    sub?: string
    minPrice?: string
    maxPrice?: string
    sort?: string
    page?: string
    type?: string
  }>
}) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const {
    category,
    state,
    search,
    minPrice,
    maxPrice,
    sort = 'newest',
    city: queryCity,
    area,
    sub,
    page: pageParam,
    type: typeParam,
  } = resolvedSearchParams
  const activeType =
    typeParam === 'SELLER_BUSINESS' || typeParam === 'BUYER_REQUIREMENT' ? typeParam : undefined
  const slugArray = resolvedParams.slug || []

  const {
    categoryName,
    rawCategorySlug,
    topicSlug,
    stateName,
    cityName: slugCity,
  } = parseSlugTaxonomy(slugArray)

  const hasLegacyCategoryAlias = Boolean(
    rawCategorySlug &&
      categoryName &&
      categoryName !== 'INVALID_CATEGORY_FILTER' &&
      slugify(categoryName) !== rawCategorySlug
  )

  // Permanent redirect (308) if legacy query params or legacy category slug aliases are passed
  if (category || state || queryCity || hasLegacyCategoryAlias) {
    const targetCategory = category || (categoryName !== 'INVALID_CATEGORY_FILTER' ? categoryName : undefined)
    const targetTopic = topicSlug && topicSlug !== 'INVALID_TOPIC_FILTER' ? topicSlug : undefined
    const targetCity = queryCity || (slugCity !== 'INVALID_CITY_FILTER' ? slugCity : undefined)
    const targetState =
      state ||
      (stateName !== 'INVALID_STATE_FILTER' ? stateName : undefined) ||
      (targetCity ? getStateForCity(targetCity) : undefined)

    let redirectPath = '/ads'
    if (targetCategory) redirectPath += `/category/${slugify(targetCategory)}`
    if (targetTopic) redirectPath += `/topic/${targetTopic}`
    if (targetState) redirectPath += `/state/${slugify(targetState)}`
    if (targetCity) redirectPath += `/city/${slugify(targetCity)}`

    const p = new URLSearchParams()
    if (search) p.set('search', search)
    if (area) p.set('area', area)
    if (sub) p.set('sub', sub)
    if (minPrice) p.set('minPrice', minPrice)
    if (maxPrice) p.set('maxPrice', maxPrice)
    if (sort && sort !== 'newest') p.set('sort', sort)

    const queryString = p.toString()
    permanentRedirect(redirectPath + (queryString ? `?${queryString}` : ''))
  }

  const activeCategory = categoryName === 'INVALID_CATEGORY_FILTER' ? undefined : categoryName
  const activeTopic =
    topicSlug && topicSlug !== 'INVALID_TOPIC_FILTER'
      ? getCuratedTopicBySlug(topicSlug)
      : undefined
  const activeState = stateName === 'INVALID_STATE_FILTER' ? undefined : stateName
  const activeCity = slugCity === 'INVALID_CITY_FILTER' ? undefined : slugCity

  let pvPath = '/ads'
  if (activeCategory) pvPath += `/category/${slugify(activeCategory)}`
  if (activeTopic) pvPath += `/topic/${activeTopic.slug}`
  if (activeState) pvPath += `/state/${slugify(activeState)}`
  if (activeCity) pvPath += `/city/${slugify(activeCity)}`

  const where = buildActiveWhereClause({
    categoryName,
    topicSlug: activeTopic?.slug,
    stateName,
    city: slugCity,
    area,
    search,
    sub,
    minPrice,
    maxPrice,
    listingType: activeType,
  })

  const PAGE_SIZE = 24
  const page = Math.max(1, parseInt(pageParam || '1', 10) || 1)

  const orderBy: any =
    sort === 'oldest' ? { createdAt: 'asc' } :
      sort === 'price_asc' ? { price: 'asc' } :
        sort === 'price_desc' ? { price: 'desc' } :
          [{ isFeatured: 'desc' }, { createdAt: 'desc' }]

  let sidebarCategories: Awaited<ReturnType<typeof getSidebarCategoriesWithCounts>>['categories'] = []
  let totalMarketplaceAds = 0
  let ads: any[] = []
  let totalCount = 0
  let fallbackAds: any[] = []
  let activeLocalitiesInCity: string[] = []

  const isCacheableBrowseQuery =
    !search && !area && !sub && !minPrice && !maxPrice && !activeType && sort === 'newest' && page <= 3
  const browseCacheKey = `home:ads_browse:v3:${pvPath}:p${page}`

  try {
    const [sidebarData, adsResult] = await Promise.all([
      getSidebarCategoriesWithCounts().catch(e => {
        console.error('Error getting categories in AdsPage:', e)
        return { categories: [], totalActiveAds: 0 }
      }),
      isCacheableBrowseQuery
        ? getOrSetCache<{ ads: any[]; totalCount: number }>(browseCacheKey, 60, async () => {
            const [fetchedAds, count] = await Promise.all([
              prisma.ad.findMany({
                where,
                orderBy,
                take: PAGE_SIZE,
                skip: (page - 1) * PAGE_SIZE,
                select: AD_CARD_SELECT,
              }),
              getCachedAdCount(JSON.stringify(where)),
            ])
            const enriched = await attachSellerIdentitiesToAds(fetchedAds)
            return { ads: enriched, totalCount: count }
          })
        : (async () => {
            const [fetchedAds, count] = await Promise.all([
              prisma.ad.findMany({
                where,
                orderBy,
                take: PAGE_SIZE,
                skip: (page - 1) * PAGE_SIZE,
                select: AD_CARD_SELECT,
              }),
              getCachedAdCount(JSON.stringify(where)),
            ])
            const enriched = await attachSellerIdentitiesToAds(fetchedAds)
            return { ads: enriched, totalCount: count }
          })(),
    ])

    sidebarCategories = sidebarData.categories
    totalMarketplaceAds = sidebarData.totalActiveAds
    ads = adsResult.ads
    totalCount = adsResult.totalCount

    // Extract active local areas / localities in the selected city where real listings exist
    if (activeCity) {
      const locSet = new Set<string>()
      for (const a of ads) {
        if (a.locality && typeof a.locality === 'string' && a.locality.trim().length >= 3) {
          const cleanLoc = a.locality.split(',')[0].trim()
          if (cleanLoc.length >= 3 && cleanLoc.length <= 35) {
            locSet.add(cleanLoc)
          }
        }
      }
      activeLocalitiesInCity = Array.from(locSet).slice(0, 10)
    }

    if (ads.length === 0) {
      fallbackAds = await getCachedFallbackAds()
    }
  } catch (err) {
    console.error('Error fetching ads in AdsPage:', err)
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1
  const baseUrl = BASE_URL

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const finalCategory = overrides.hasOwnProperty('category') ? overrides.category : activeCategory
    const finalTopic = overrides.hasOwnProperty('topic') ? overrides.topic : activeTopic?.slug
    const finalCity = overrides.hasOwnProperty('city') ? overrides.city : activeCity
    const finalState = overrides.hasOwnProperty('state')
      ? overrides.state
      : activeState || (finalCity ? getStateForCity(finalCity) : undefined)

    let path = '/ads'
    if (finalCategory) path += `/category/${slugify(finalCategory)}`
    if (finalTopic) path += `/topic/${finalTopic}`
    if (finalState) path += `/state/${slugify(finalState)}`
    if (finalCity) path += `/city/${slugify(finalCity)}`

    const p = new URLSearchParams()
    const currentSearch = overrides.hasOwnProperty('search') ? overrides.search : search
    const currentArea = overrides.hasOwnProperty('area') ? overrides.area : area
    const currentSub = overrides.hasOwnProperty('sub') ? overrides.sub : sub
    const currentMin = overrides.hasOwnProperty('minPrice') ? overrides.minPrice : minPrice
    const currentMax = overrides.hasOwnProperty('maxPrice') ? overrides.maxPrice : maxPrice
    const currentSort = overrides.hasOwnProperty('sort') ? overrides.sort : sort
    const currentType = overrides.hasOwnProperty('type') ? overrides.type : activeType
    const currentPage = overrides.hasOwnProperty('page') ? overrides.page : undefined

    if (currentSearch) p.set('search', currentSearch)
    if (currentArea) p.set('area', currentArea)
    if (currentSub) p.set('sub', currentSub)
    if (currentMin) p.set('minPrice', currentMin)
    if (currentMax) p.set('maxPrice', currentMax)
    if (currentType) p.set('type', currentType)
    if (currentSort && currentSort !== 'newest') p.set('sort', currentSort)
    if (currentPage && currentPage !== '1') p.set('page', currentPage)

    const queryString = p.toString()
    return path + (queryString ? `?${queryString}` : '')
  }

  const activeCategoryMeta = activeCategory ? getCategoryMeta(activeCategory) : undefined

  const relatedCategoryMetas = activeCategoryMeta
    ? activeCategoryMeta.relatedCategories
      .map(name => getCategoryMeta(name))
      .filter(c => c.name !== activeCategory)
    : CATEGORIES_DATA.slice(0, 6)

  const matchedStateObj = activeState ? indianStates.find(s => s.name === activeState) : undefined
  const stateMajorCities = matchedStateObj
    ? Array.from(
      new Set([
        ...(matchedStateObj.cities || []),
        ...matchedStateObj.districts.flatMap(d => [d.name, ...(d.cities || [])]),
      ])
    ).slice(0, 14)
    : [
      'Mumbai',
      'New Delhi',
      'Bengaluru',
      'Hyderabad',
      'Chennai',
      'Pune',
      'Kolkata',
      'Ahmedabad',
      'Jaipur',
      'Bhubaneswar',
      'Lucknow',
      'Kochi',
    ]

  const adsListItems = ads.map(ad => ({
    name: ad.title,
    url: `${baseUrl}/ads/${ad.slug || ad.id}`,
  }))
  const itemListSchema = ads.length > 0 ? getItemListSchema(adsListItems) : null

  // Schema Markup (Breadcrumbs)
  const breadcrumbItems = [
    { name: 'Home', item: `${baseUrl}/` },
    { name: 'All Ads', item: `${baseUrl}/ads` },
  ]
  if (activeCategory) {
    breadcrumbItems.push({
      name: activeCategory,
      item: `${baseUrl}/ads/category/${slugify(activeCategory)}`,
    })
  }
  if (activeTopic && activeCategory) {
    breadcrumbItems.push({
      name: activeTopic.label,
      item: `${baseUrl}/ads/category/${slugify(activeCategory)}/topic/${activeTopic.slug}`,
    })
  }
  if (activeState) {
    breadcrumbItems.push({
      name: activeState,
      item: activeCategory
        ? `${baseUrl}/ads/category/${slugify(activeCategory)}/state/${slugify(activeState)}`
        : `${baseUrl}/ads/state/${slugify(activeState)}`,
    })
  }
  if (activeCity) {
    breadcrumbItems.push({
      name: activeCity,
      item: `${baseUrl}${pvPath}`,
    })
  }
  const breadcrumbSchema = getBreadcrumbSchema(breadcrumbItems)

  const locationDisplay =
    area && activeCity
      ? `${area}, ${activeCity}`
      : activeCity && activeState && activeCity.toLowerCase() !== activeState.toLowerCase()
        ? `${activeCity}, ${activeState}`
        : activeCity || activeState

  const targetSubject =
    activeCategory && locationDisplay
      ? `${activeCategory} in ${locationDisplay}`
      : activeCategory
        ? `${activeCategory} in India`
        : locationDisplay
          ? `Sellers, Products & RFQs in ${locationDisplay}`
          : 'Verified Sellers, Products & Buyer Requirements'

  const dynamicFaqs = [
    {
      q: `How do I source or post a requirement for ${activeCategory || 'products and B2B services'} ${locationDisplay ? `in ${locationDisplay}` : 'on NegoBid'}?`,
      a: `Click "+ Post RFQ / Business" on NegoBid, select Buyer Requirement (RFQ), specify your required quantity, specs, and target budget in ${activeCity || (activeState ? activeState : 'India')}, and compare structured seller bids with masked phone privacy.`,
    },
    {
      q: `How can I negotiate with sellers or list my products in ${targetSubject}?`,
      a: `Open any Seller Business or Product listing to send a structured Counter-Offer (target price, quantity, delivery days, payment terms), ask questions, or request a trial sample—or list your own business & products for free.`,
    },
    {
      q: `How does NegoBid protect buyers from spam calls and verify sellers?`,
      a: `Buyer phone numbers remain masked on RFQs until the buyer shortlists a seller's bid. Sellers can display 15-digit GSTIN verification badges and business roles (Manufacturer, Wholesaler, Exporter, Service Agency).`,
    },
  ]
  const pageFaqSchema = getFaqSchema(dynamicFaqs)

  const startIdx = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endIdx = Math.min(page * PAGE_SIZE, totalCount)

  return (
    <div className={styles.page}>
      {/* Schema Scripts */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {itemListSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageFaqSchema) }}
      />

      <div className={`${styles.pageInner} container`}>
        {/* ── Compact Left Sidebar Filters ── */}
        <aside className={styles.sidebar}>
          <label htmlFor="filter-toggle" className="mobile-filter-btn">
            🎛️ Filter by Category, City &amp; Price
          </label>
          <input type="checkbox" id="filter-toggle" className="filter-toggle-input" />

          <div className="filter-card-container">
            <AdsSidebarFilters
              activeCategory={activeCategory}
              activeTopicSlug={activeTopic?.slug}
              activeState={activeState}
              activeCity={activeCity}
              area={area}
              sub={sub}
              search={search}
              minPrice={minPrice}
              maxPrice={maxPrice}
              sort={sort}
              sidebarCategories={sidebarCategories}
              totalMarketplaceAds={totalMarketplaceAds}
              subcategories={activeCategoryMeta?.subcategories || []}
              stateMajorCities={stateMajorCities}
              pvPath={pvPath}
            />
          </div>

          <div className="hide-on-mobile" style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'center' }}>
            <AdPlacement type="vertical" label="Advertisement" hasContent={ads.length > 0} />
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main className={styles.main}>
          {/* Breadcrumb Navigation */}
          <nav
            aria-label="Breadcrumb"
            style={{
              marginBottom: '0.15rem',
              fontSize: '0.78rem',
              color: 'var(--muted)',
              display: 'flex',
              alignItems: 'center',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
              scrollbarWidth: 'none',
            }}
          >
            <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
              Home
            </Link>
            <span style={{ margin: '0 0.4rem' }}>&gt;</span>
            {activeCategory || activeState || activeCity ? (
              <>
                <Link href="/ads" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                  All Ads
                </Link>
                {activeCategory && (
                  <>
                    <span style={{ margin: '0 0.4rem' }}>&gt;</span>
                    <Link
                      href={`/ads/category/${slugify(activeCategory)}`}
                      style={{
                        color: activeState || activeCity ? 'var(--muted)' : 'var(--foreground)',
                        fontWeight: activeState || activeCity ? 400 : 600,
                        textDecoration: 'none',
                      }}
                    >
                      {activeCategory}
                    </Link>
                  </>
                )}
                {activeState && (
                  <>
                    <span style={{ margin: '0 0.4rem' }}>&gt;</span>
                    <Link
                      href={
                        activeCategory
                          ? `/ads/category/${slugify(activeCategory)}/state/${slugify(activeState)}`
                          : `/ads/state/${slugify(activeState)}`
                      }
                      style={{
                        color: activeCity ? 'var(--muted)' : 'var(--foreground)',
                        fontWeight: activeCity ? 400 : 600,
                        textDecoration: 'none',
                      }}
                    >
                      {activeState}
                    </Link>
                  </>
                )}
                {activeCity && (
                  <>
                    <span style={{ margin: '0 0.4rem' }}>&gt;</span>
                    <Link
                      href={pvPath}
                      style={{ color: 'var(--foreground)', fontWeight: 600, textDecoration: 'none' }}
                    >
                      {activeCity}
                    </Link>
                  </>
                )}
              </>
            ) : (
              <span style={{ color: 'var(--foreground)', fontWeight: 600 }}>All Ads</span>
            )}
          </nav>

          {/* Two-Way Listing Type Filter Tabs (All | Sellers & Products | Buyer RFQs) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.75rem' }}>
            {[
              { val: undefined, label: '⚡ All Marketplace' },
              { val: 'SELLER_BUSINESS', label: '🏢 Sellers & Products' },
              { val: 'BUYER_REQUIREMENT', label: '🎯 Buyer Requirements (RFQs)' },
            ].map(tab => {
              const isTabActive = activeType === tab.val
              return (
                <Link
                  key={tab.label}
                  href={buildUrl({ type: tab.val, page: undefined })}
                  style={{
                    padding: '0.42rem 0.9rem',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 850,
                    textDecoration: 'none',
                    border: isTabActive
                      ? tab.val === 'BUYER_REQUIREMENT'
                        ? '1.5px solid hsl(var(--secondary))'
                        : '1.5px solid hsl(var(--primary))'
                      : '1px solid hsl(var(--border))',
                    background: isTabActive
                      ? tab.val === 'BUYER_REQUIREMENT'
                        ? 'hsl(220 85% 50% / 0.11)'
                        : 'hsl(25 95% 53% / 0.12)'
                      : 'hsl(var(--bg-card))',
                    color: isTabActive
                      ? tab.val === 'BUYER_REQUIREMENT'
                        ? 'hsl(var(--secondary))'
                        : '#c2410c'
                      : 'hsl(var(--text-secondary))',
                  }}
                >
                  {tab.label}
                </Link>
              )
            })}
          </div>

          {/* Main Header + Sorting Bar (Contains the page's primary H1 heading for strict H1 -> H2 -> H3 hierarchy) */}
          <div className={styles.mainHeader}>
            <div>
              <h1 className={styles.mainTitle} style={{ fontWeight: 800, margin: '0 0 0.35rem 0' }}>
                {activeTopic
                  ? `${activeTopic.h1Title}${locationDisplay ? ` in ${locationDisplay}` : ''}`
                  : sub && activeCategory
                    ? `${sub} – ${activeCategory}${locationDisplay ? ` in ${locationDisplay}` : ''}`
                    : activeCategory && locationDisplay
                      ? `${activeCategory} Sellers & RFQs in ${locationDisplay}`
                      : activeCategory
                        ? `${activeCategory} – Sellers, Products & Buyer RFQs`
                        : locationDisplay
                          ? `Sellers, Products & Buyer RFQs in ${locationDisplay}`
                          : search
                            ? `Search Results for "${search}"`
                            : activeType === 'BUYER_REQUIREMENT'
                              ? 'Live Buyer Requirements (RFQs) Open for Bids'
                              : activeType === 'SELLER_BUSINESS'
                                ? 'Verified Sellers, Businesses & Product Catalogs'
                                : 'All Sellers, Products & Buyer Requirements'}
              </h1>
              <p className={styles.mainCount}>
                {totalMarketplaceAds >= PUBLIC_AD_COUNT_THRESHOLD ? (
                  <>
                    <strong>{totalCount.toLocaleString('en-IN')}</strong> active{' '}
                    {totalCount === 1 ? 'listing' : 'listings'}
                    {sub ? ` in "${sub}"` : ''}
                    {locationDisplay ? ` in ${locationDisplay}` : ''}
                    {totalCount > 0 ? ` (Showing ${startIdx}–${endIdx})` : ''}
                  </>
                ) : (
                  <>
                    Two-way B2B &amp; commercial marketplace
                    {activeTopic ? ` for ${activeTopic.label}` : sub ? ` in "${sub}"` : ''}
                    {locationDisplay ? ` in ${locationDisplay}` : ' across India & global hubs'} · Live bidding &amp; negotiation
                  </>
                )}
              </p>
            </div>

            <div className={styles.sortBar}>
              <span className={styles.sortLabel}>Sort by:</span>
              {[
                { val: 'newest', label: 'Newest First' },
                { val: 'oldest', label: 'Oldest First' },
                { val: 'price_asc', label: 'Price: Low to High' },
                { val: 'price_desc', label: 'Price: High to Low' },
              ].map(opt => (
                <Link
                  key={opt.val}
                  href={buildUrl({ sort: opt.val, page: undefined })}
                  className={`${styles.sortBtn} ${sort === opt.val ? styles.sortActive : ''}`}
                >
                  {opt.label}
                </Link>
              ))}
            </div>
          </div>

          <AdPlacement type="horizontal" label="Advertisement" hasContent={ads.length > 0} />

          {/* ── Beautified Live Dynamic Search Bar + Ads Panel (Directly Below Header) ── */}
          <DynamicAdsCatalog
            initialAds={ads}
            fallbackAds={fallbackAds}
            initialTotalCount={totalCount}
            initialSearch={search}
            activeCategory={activeCategory}
            activeCategoryIcon={activeCategoryMeta?.icon}
            activeSubcategories={activeCategoryMeta?.subcategories || []}
            activeState={activeState}
            activeCity={activeCity}
            area={area}
            sub={sub}
            minPrice={minPrice}
            maxPrice={maxPrice}
            sort={sort}
            stateMajorCities={stateMajorCities}
            pvPath={pvPath}
            locationDisplay={locationDisplay}
            targetSubject={targetSubject}
            paginationNode={
              totalPages > 1 ? (
                <nav
                  aria-label="Pagination"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.65rem',
                    marginTop: '1.5rem',
                  }}
                >
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>
                    Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                    {totalMarketplaceAds >= PUBLIC_AD_COUNT_THRESHOLD
                      ? ` (${totalCount.toLocaleString('en-IN')} active listings)`
                      : ''}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {page > 1 && (
                      <Link
                        href={buildUrl({ page: String(page - 1) })}
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 800, borderRadius: 'var(--radius-md)', padding: '0.45rem 0.9rem' }}
                      >
                        &larr; Previous
                      </Link>
                    )}

                    <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                      {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                        .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                        .map((p, idx, arr) => {
                          const prev = arr[idx - 1]
                          const showEllipsis = prev && p - prev > 1
                          return (
                            <div key={p} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              {showEllipsis && <span style={{ color: 'var(--muted)', padding: '0 0.2rem' }}>…</span>}
                              <Link
                                href={buildUrl({ page: String(p) })}
                                className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-ghost'}`}
                                style={{
                                  minWidth: '36px',
                                  height: '36px',
                                  fontWeight: 800,
                                  borderRadius: 'var(--radius-md)',
                                  padding: 0,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {p}
                              </Link>
                            </div>
                          )
                        })}
                    </div>

                    {page < totalPages && (
                      <Link
                        href={buildUrl({ page: String(page + 1) })}
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 800, borderRadius: 'var(--radius-md)', padding: '0.45rem 0.9rem' }}
                      >
                        Next &rarr;
                      </Link>
                    )}
                  </div>
                </nav>
              ) : null
            }
          />

          {/* Related Categories Section */}
          {relatedCategoryMetas.length > 0 && (
            <section
              style={{
                marginTop: '2.5rem',
                padding: '1.5rem',
                borderRadius: 'var(--radius-lg)',
                background: 'hsl(var(--bg-card))',
                border: '1.5px solid hsl(var(--border))',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 850 }}>
                  {activeCategory ? `Related Categories to ${activeCategory}` : 'Explore Popular Categories'}
                </h2>
                <Link href="/#categories" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                  All Categories &rarr;
                </Link>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                  gap: '0.85rem',
                }}
              >
                {relatedCategoryMetas.map(relCat => (
                  <Link
                    key={relCat.name}
                    href={buildUrl({ category: relCat.name, sub: undefined, page: undefined })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'hsl(var(--bg-surface))',
                      border: '1px solid hsl(var(--border))',
                      textDecoration: 'none',
                      color: 'inherit',
                      transition: 'border-color 0.2s ease, transform 0.15s ease',
                    }}
                  >
                    <span
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        background: `${relCat.color}18`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.25rem',
                        flexShrink: 0,
                      }}
                    >
                      {relCat.icon}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'hsl(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {relCat.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {relCat.description}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* ── Category & Location Information + FAQ Section ── */}
      <div className="container" style={{ marginTop: '3rem' }}>
        <div
          style={{
            padding: '2rem 1.5rem',
            background: 'hsl(var(--bg-card))',
            borderRadius: 'var(--radius-lg)',
            border: '1.5px solid hsl(var(--border))',
            boxShadow: 'var(--shadow-xs)',
            marginBottom: '1.5rem',
          }}
        >
          <h2 style={{ fontSize: '1.2rem', fontWeight: 850, marginBottom: '0.75rem' }}>
            Sourcing, Bidding &amp; Negotiating {targetSubject} on NegoBid
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: '1.25rem' }}>
            {activeCategoryMeta ? `${activeCategoryMeta.longDescription} ` : ''}
            NegoBid connects verified buyers, manufacturers, wholesalers, exporters, and service agencies across <strong>{stateMajorCities.slice(0, 10).join(', ')}</strong>. Post buyer requirements for privacy-protected reverse bidding or negotiate directly on seller product listings.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            {dynamicFaqs.map((faq, idx) => (
              <div
                key={idx}
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'hsl(var(--bg-surface))',
                  border: '1px solid hsl(var(--border))',
                }}
              >
                <h3 style={{ fontSize: '0.9rem', fontWeight: 800, marginBottom: '0.4rem', color: 'hsl(var(--text-primary))' }}>
                  {faq.q}
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {activeCategory && (
        <AdInteractionTracker
          mode="category"
          categoryName={activeCategory}
          locationName={activeCity || activeState || 'India'}
        />
      )}
    </div>
  )
}
