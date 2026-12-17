import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { parseImages } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import { BASE_URL } from '@/lib/seo'
import { getActiveAdWhere } from '@/lib/ad-quality'

export const dynamic = 'force-dynamic'
export const revalidate = 0

let cachedRssXml: string | null = null

function escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, (c) => {
        switch (c) {
            case '<': return '&lt;'
            case '>': return '&gt;'
            case '&': return '&amp;'
            case '\'': return '&apos;'
            case '"': return '&quot;'
            default: return c
        }
    })
}

export async function GET() {
    const baseUrl = BASE_URL
    const buildDate = new Date().toUTCString()

    try {
        const ads = await prisma.ad.findMany({
            where: getActiveAdWhere(),
            orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
            take: 50,
            select: {
                id: true,
                slug: true,
                title: true,
                description: true,
                price: true,
                category: true,
                city: true,
                state: true,
                images: true,
                createdAt: true,
                updatedAt: true,
            }
        })

        const itemsXml = ads.map(ad => {
            const adUrl = `${baseUrl}/ads/${ad.slug || ad.id}`
            const images = parseImages(ad.images)
            const firstImg = images[0] ? (images[0].startsWith('http') ? images[0] : `${baseUrl}${images[0]}`) : null
            const locationStr = [ad.city, ad.state].filter(Boolean).join(', ')
            const desc = `${ad.description.slice(0, 280)}... | Category: ${ad.category} | Price: ${formatPrice(ad.price)}${locationStr ? ` | Location: ${locationStr}` : ''}`

            return `
    <item>
      <title>${escapeXml(ad.title)}</title>
      <link>${escapeXml(adUrl)}</link>
      <guid isPermaLink="true">${escapeXml(adUrl)}</guid>
      <description>${escapeXml(desc)}</description>
      <category>${escapeXml(ad.category)}</category>
      <pubDate>${new Date(ad.createdAt).toUTCString()}</pubDate>
      ${firstImg ? `<enclosure url="${escapeXml(firstImg)}" length="0" type="image/jpeg" />` : ''}
    </item>`
        }).join('')

        const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>MyAdsIndia - Latest Free Classified Ads</title>
    <link>${baseUrl}</link>
    <description>Latest verified classified listings for cars, bikes, real estate, jobs, mobiles, and electronics across India.</description>
    <language>en-in</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub"/>
    ${itemsXml}
  </channel>
</rss>`.trim()

        cachedRssXml = rss

        return new NextResponse(rss, {
            headers: {
                'Content-Type': 'application/rss+xml; charset=utf-8',
                'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400',
            }
        })
    } catch (err) {
        console.error('Error generating RSS feed:', err)
        if (cachedRssXml) {
            return new NextResponse(cachedRssXml, {
                headers: {
                    'Content-Type': 'application/rss+xml; charset=utf-8',
                    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
                }
            })
        }
        const fallbackRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>MyAdsIndia - Latest Free Classified Ads</title>
    <link>${baseUrl}</link>
    <description>Latest verified classified listings for cars, bikes, real estate, jobs, mobiles, and electronics across India.</description>
    <language>en-in</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml"/>
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub"/>
  </channel>
</rss>`
        return new NextResponse(fallbackRss, {
            headers: {
                'Content-Type': 'application/rss+xml; charset=utf-8',
                'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
            }
        })
    }
}
