import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { CATEGORIES_DATA } from '@/lib/categories-data'
import { indianStates } from '@/lib/india-data'
import { slugify } from '@/lib/seo'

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 100)
    const category = (searchParams.get('category') || '').trim()
    const state = (searchParams.get('state') || '').trim()
    const city = (searchParams.get('city') || '').trim()
    const area = (searchParams.get('area') || '').trim()
    const sub = (searchParams.get('sub') || '').trim()
    const minPrice = (searchParams.get('minPrice') || '').trim()
    const maxPrice = (searchParams.get('maxPrice') || '').trim()
    const sort = (searchParams.get('sort') || 'newest').trim()
    const listingType = (searchParams.get('type') || '').trim()

    const where: any = getActiveAdWhere()
    if (listingType === 'SELLER_BUSINESS' || listingType === 'BUYER_REQUIREMENT') {
      where.listingType = listingType
    }
    if (category) where.category = category
    if (state) where.state = state

    const andConditions: any[] = []

    if (q) {
      const tokens = q
        .split(/\s+/)
        .map(t => t.trim())
        .filter(t => t.length >= 2)

      const primaryOr: any[] = [
        { title: { contains: q, mode: 'insensitive' as const } },
        { companyName: { contains: q, mode: 'insensitive' as const } },
        { description: { contains: q, mode: 'insensitive' as const } },
        { category: { contains: q, mode: 'insensitive' as const } },
        { customCategory: { contains: q, mode: 'insensitive' as const } },
        { city: { contains: q, mode: 'insensitive' as const } },
        { state: { contains: q, mode: 'insensitive' as const } },
        { district: { contains: q, mode: 'insensitive' as const } },
        { locality: { contains: q, mode: 'insensitive' as const } },
        { location: { contains: q, mode: 'insensitive' as const } },
        { user: { companyName: { contains: q, mode: 'insensitive' as const } } },
        { user: { name: { contains: q, mode: 'insensitive' as const } } },
      ]

      if (tokens.length > 1) {
        primaryOr.push({
          AND: tokens.map(tok => ({
            OR: [
              { title: { contains: tok, mode: 'insensitive' as const } },
              { description: { contains: tok, mode: 'insensitive' as const } },
              { category: { contains: tok, mode: 'insensitive' as const } },
              { city: { contains: tok, mode: 'insensitive' as const } },
              { locality: { contains: tok, mode: 'insensitive' as const } },
            ],
          })),
        })
      }

      andConditions.push({ OR: primaryOr })
    }

    if (sub) {
      andConditions.push({
        OR: [
          { title: { contains: sub, mode: 'insensitive' as const } },
          { description: { contains: sub, mode: 'insensitive' as const } },
          { customCategory: { contains: sub, mode: 'insensitive' as const } },
        ],
      })
    }

    if (city) {
      andConditions.push({
        OR: [
          { city: { contains: city, mode: 'insensitive' as const } },
          { location: { contains: city, mode: 'insensitive' as const } },
          { district: { contains: city, mode: 'insensitive' as const } },
        ],
      })
    }

    if (area) {
      andConditions.push({
        OR: [
          { locality: { contains: area, mode: 'insensitive' as const } },
          { location: { contains: area, mode: 'insensitive' as const } },
        ],
      })
    }

    if (andConditions.length > 0) {
      where.AND = andConditions
    }

    if (minPrice || maxPrice) {
      where.price = {}
      if (minPrice && !isNaN(parseFloat(minPrice))) where.price.gte = parseFloat(minPrice)
      if (maxPrice && !isNaN(parseFloat(maxPrice))) where.price.lte = parseFloat(maxPrice)
    }

    const orderBy: any =
      sort === 'oldest'
        ? { createdAt: 'asc' }
        : sort === 'price_asc'
          ? { price: 'asc' }
          : sort === 'price_desc'
            ? { price: 'desc' }
            : [{ isFeatured: 'desc' }, { createdAt: 'desc' }]

    const [rawAds, totalCount] = await Promise.all([
      prisma.ad.findMany({
        where,
        orderBy,
        take: 24,
        select: AD_CARD_SELECT,
      }),
      prisma.ad.count({ where }),
    ])
    const ads = await attachSellerIdentitiesToAds(rawAds)

    // Build intelligent search suggestions based on q
    const qLower = q.toLowerCase()
    const matchedCategories: { name: string; icon: string; slug: string }[] = []
    const matchedSubcategories: { name: string; category: string; categorySlug: string }[] = []
    const matchedCities: { city: string; state: string; citySlug: string; stateSlug: string }[] = []
    const keywordSuggestions = new Set<string>()

    if (qLower.length >= 1) {
      for (const cat of CATEGORIES_DATA) {
        if (cat.name.toLowerCase().includes(qLower) && matchedCategories.length < 4) {
          matchedCategories.push({
            name: cat.name,
            icon: cat.icon,
            slug: slugify(cat.name),
          })
        }
        for (const subItem of cat.subcategories) {
          if (subItem.toLowerCase().includes(qLower)) {
            if (matchedSubcategories.length < 5) {
              matchedSubcategories.push({
                name: subItem,
                category: cat.name,
                categorySlug: slugify(cat.name),
              })
            }
            if (keywordSuggestions.size < 6) {
              keywordSuggestions.add(subItem)
            }
          }
        }
      }

      // Extract clean title phrases from matched ads
      for (const ad of ads) {
        if (ad.title && keywordSuggestions.size < 7) {
          const cleanTitle = ad.title.trim()
          if (cleanTitle.length <= 42) {
            keywordSuggestions.add(cleanTitle)
          } else {
            const shortPhrase = cleanTitle.split(/[-|•,()]/)[0]?.trim()
            if (shortPhrase && shortPhrase.length >= 4 && shortPhrase.length <= 38) {
              keywordSuggestions.add(shortPhrase)
            }
          }
        }
      }

      // Matching cities
      for (const st of indianStates) {
        if (matchedCities.length >= 4) break
        const allStCities = new Set<string>(st.cities || [])
        st.districts?.forEach(d => {
          allStCities.add(d.name.replace(/\s*\([^)]*\)/g, '').trim())
          d.cities?.forEach(c => allStCities.add(c))
        })
        for (const c of allStCities) {
          if (c.toLowerCase().includes(qLower)) {
            matchedCities.push({
              city: c,
              state: st.name,
              citySlug: slugify(c),
              stateSlug: slugify(st.name),
            })
            if (matchedCities.length >= 4) break
          }
        }
      }
    }

    return NextResponse.json(
      {
        ads,
        totalCount,
        suggestions: {
          keywords: Array.from(keywordSuggestions).slice(0, 6),
          categories: matchedCategories,
          subcategories: matchedSubcategories,
          cities: matchedCities,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=15, stale-while-revalidate=30',
        },
      }
    )
  } catch (err) {
    console.error('Live search error:', err)
    return NextResponse.json({
      ads: [],
      totalCount: 0,
      suggestions: { keywords: [], categories: [], subcategories: [], cities: [] },
    })
  }
}
