import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { pingSearchEngines, INDEXNOW_KEY, PUBLIC_PRODUCTION_URL, CATEGORIES, slugify } from '@/lib/seo'
import { CURATED_SEO_TOPICS } from '@/lib/categories-data'
import { CURATED_HIGH_INTENT_HUB_PATHS } from '@/lib/sitemap-data'
import { indianStates } from '@/lib/india-data'

export const dynamic = 'force-dynamic'

export async function GET() {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const [activeAdsCount, totalAdsCount] = await Promise.all([
            prisma.ad.count({ where: { status: 'ACTIVE' } }),
            prisma.ad.count()
        ])

        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || PUBLIC_PRODUCTION_URL

        return NextResponse.json({
            status: 'ok',
            indexNowKey: INDEXNOW_KEY,
            keyLocation: `${baseUrl}/${INDEXNOW_KEY}.txt`,
            sitemapUrl: `${baseUrl}/sitemap.xml`,
            rssFeedUrl: `${baseUrl}/rss.xml`,
            robotsUrl: `${baseUrl}/robots.txt`,
            activeAdsCount,
            totalAdsCount,
            supportedEngines: ['Microsoft Bing', 'Yandex', 'Seznam.cz', 'Naver', 'IndexNow Network', 'Google (via Sitemap & RSS)']
        })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized: Admin access required.' }, { status: 401 })
    }

    try {
        const body = await req.json().catch(() => ({}))
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || PUBLIC_PRODUCTION_URL

        let urlsToSubmit: string[] = []

        if (Array.isArray(body.urls) && body.urls.length > 0) {
            urlsToSubmit = body.urls
        } else {
            // Fetch all active ad URLs + key site landing pages
            const activeAds = await prisma.ad.findMany({
                where: { status: 'ACTIVE' },
                select: { slug: true, id: true },
                orderBy: { updatedAt: 'desc' },
                take: 1000
            })

            const adUrls = activeAds.map(ad => `/ads/${ad.slug || ad.id}`)
            const categoryUrls = CATEGORIES.map(cat => `/ads/category/${slugify(cat)}`)
            const topicUrls = CURATED_SEO_TOPICS.map(
                t => `/ads/category/${slugify(t.category)}/topic/${t.slug}`
            )
            const stateUrls = indianStates.map(s => `/ads/state/${slugify(s.name)}`)
            const staticUrls = [
                '/',
                '/post-free-ad',
                '/ads',
                '/about',
                '/pricing',
                '/contact',
                '/faq',
                '/terms',
                '/privacy',
                '/auth/login',
                '/auth/signup',
            ]

            urlsToSubmit = [
                ...staticUrls,
                ...categoryUrls,
                ...topicUrls,
                ...CURATED_HIGH_INTENT_HUB_PATHS,
                ...stateUrls,
                ...adUrls,
            ]
        }

        const pingResult = await pingSearchEngines(urlsToSubmit, { forceProduction: true })

        return NextResponse.json({
            success: pingResult.success,
            submittedUrlsCount: urlsToSubmit.length,
            sampleUrls: urlsToSubmit.slice(0, 5),
            pingResults: pingResult.results,
            message: `Successfully dispatched IndexNow notification for ${urlsToSubmit.length} URLs.`
        })
    } catch (err: any) {
        console.error('Error during SEO search engine submission:', err)
        return NextResponse.json({ error: err.message || 'Submission failed' }, { status: 500 })
    }
}
