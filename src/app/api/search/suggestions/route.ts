import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { CATEGORIES, getCanonicalSellerHandle } from '@/lib/seo'
import { indianStates } from '@/lib/india-data'
import { getOrSetCache } from '@/lib/redis'
import { getActiveAdWhere } from '@/lib/ad-quality'

export async function GET(request: Request) {
  let rawQ = ''
  let rawCity = ''
  let rawType = ''
  try {
    const { searchParams } = new URL(request.url)
    rawQ = (searchParams.get('q') || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 100)
    rawCity = (searchParams.get('city') || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 60)
    rawType = (searchParams.get('type') || '').trim()
  } catch {
    return NextResponse.json({ categories: [], locations: [], sellers: [], ads: [] })
  }

  const q = rawQ
  const city = rawCity
  const listingType =
    rawType === 'SELLER_BUSINESS' || rawType === 'BUYER_REQUIREMENT' ? rawType : ''

  if (!q || q.length < 2) {
    return NextResponse.json({ categories: [], locations: [], sellers: [], ads: [] })
  }

  const queryLower = q.toLowerCase()
  const cacheKey = `suggestions:v2:${queryLower}:${city.toLowerCase()}:${listingType}`

  try {
    const data = await getOrSetCache(cacheKey, 60, async () => {
      // 1. Matching Categories
      const matchedCategories = CATEGORIES.filter(cat =>
        cat.toLowerCase().includes(queryLower)
      ).slice(0, 3)

      // 2. Matching States / Cities
      const matchedLocations: string[] = []
      for (const state of indianStates) {
        if (state.name.toLowerCase().includes(queryLower)) {
          matchedLocations.push(state.name)
        } else {
          const hasMatchingDistrictOrCity = state.districts?.some(
            d =>
              d.name.toLowerCase().includes(queryLower) ||
              d.cities?.some(c => c.toLowerCase().includes(queryLower))
          )
          if (hasMatchingDistrictOrCity && !matchedLocations.includes(state.name)) {
            matchedLocations.push(state.name)
          }
        }
        if (matchedLocations.length >= 3) break
      }

      // 3. Matching Active Sellers / Companies
      let matchedSellers: any[] = []
      if (listingType !== 'BUYER_REQUIREMENT') {
        try {
          const users = await prisma.user.findMany({
            where: {
              OR: [
                { companyName: { contains: q, mode: 'insensitive' } },
                { name: { contains: q, mode: 'insensitive' } },
                { username: { contains: q, mode: 'insensitive' } },
              ],
              ads: {
                some: {
                  status: 'ACTIVE',
                  deletedAt: null,
                  listingType: 'SELLER_BUSINESS',
                },
              },
            },
            take: 3,
            select: {
              id: true,
              name: true,
              username: true,
              companyName: true,
              businessType: true,
              gstin: true,
              gstVerified: true,
            },
          })
          matchedSellers = users.map(u => ({
            id: u.id,
            handle: getCanonicalSellerHandle(u),
            displayName: u.companyName || u.name || u.username || 'Verified Seller',
            businessType: u.businessType,
            hasGst: Boolean(u.gstin || u.gstVerified),
          }))
        } catch {
          matchedSellers = []
        }
      }

      // 4. Matching Active Products, Businesses, or Buyer RFQs
      const adWhere: any = getActiveAdWhere({
        ...(listingType ? { listingType } : {}),
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { companyName: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { category: { contains: q, mode: 'insensitive' } },
        ],
      })
      if (city) {
        adWhere.AND = [
          {
            OR: [
              { city: { contains: city, mode: 'insensitive' } },
              { location: { contains: city, mode: 'insensitive' } },
              { state: { contains: city, mode: 'insensitive' } },
            ],
          },
        ]
      }

      let matchedAds: any[] = []
      try {
        matchedAds = await prisma.ad.findMany({
          where: adWhere,
          take: 5,
          orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
          select: {
            id: true,
            listingType: true,
            title: true,
            companyName: true,
            price: true,
            currencyCode: true,
            budgetMin: true,
            budgetMax: true,
            slug: true,
            category: true,
            city: true,
            state: true,
          },
        })
      } catch (err) {
        console.error('Suggestions route DB error:', err)
      }

      return {
        categories: matchedCategories,
        locations: matchedLocations,
        sellers: matchedSellers,
        ads: matchedAds,
      }
    })

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=120',
      },
    })
  } catch {
    return NextResponse.json({ categories: [], locations: [], sellers: [], ads: [] })
  }
}
