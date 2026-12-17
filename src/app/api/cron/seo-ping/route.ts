import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { pingSearchEngines, CATEGORIES, slugify } from '@/lib/seo'
import { CURATED_SEO_TOPICS } from '@/lib/categories-data'
import { CURATED_HIGH_INTENT_HUB_PATHS } from '@/lib/sitemap-data'
import { indianStates } from '@/lib/india-data'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { dispatchDueAdminPendingDigest } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export async function runFullSiteSearchEnginePing() {
    const activeAds = await prisma.ad.findMany({
        where: getActiveAdWhere(),
        select: { slug: true, id: true },
        orderBy: { updatedAt: 'desc' },
        take: 1500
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
        '/auth/login',
        '/auth/signup',
        '/guidelines',
        '/safety',
        '/terms',
        '/privacy',
        '/cookie-policy',
        '/prohibited-items',
        '/moderation-policy',
        '/report-abuse',
        '/refund-policy',
        '/sitemap.xml',
        '/sitemap-index.xml'
    ]

    const urlsToSubmit = [
        ...staticUrls,
        ...categoryUrls,
        ...topicUrls,
        ...CURATED_HIGH_INTENT_HUB_PATHS,
        ...stateUrls,
        ...adUrls,
    ]
    const pingResult = await pingSearchEngines(urlsToSubmit, { forceProduction: true })

    // Persist last auto-ping timestamp in SystemSetting for admin visibility
    const nowIso = new Date().toISOString()
    await prisma.systemSetting.upsert({
        where: { key: 'seo_last_auto_ping' },
        update: { value: nowIso },
        create: { key: 'seo_last_auto_ping', value: nowIso }
    }).catch(() => {})

    // Also evaluate any due consolidated Admin Pending Ads Digest on cron runs
    await dispatchDueAdminPendingDigest({ reason: 'seo_cron' }).catch(() => {})

    return {
        ...pingResult,
        submittedUrlsCount: urlsToSubmit.length,
        pingedAt: nowIso
    }
}

export async function GET() {
    try {
        const result = await runFullSiteSearchEnginePing()
        return NextResponse.json({
            success: result.success,
            submittedUrlsCount: result.submittedUrlsCount,
            pingedAt: result.pingedAt,
            results: result.results
        })
    } catch (err: any) {
        return NextResponse.json({ error: err?.message || 'SEO ping cron failed' }, { status: 500 })
    }
}
