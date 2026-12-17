import { NextResponse } from 'next/server'
import { after } from 'next/server'
import { logPageView } from '@/lib/analytics'
import { shouldTriggerAutoSeoPing } from '@/lib/seo'
import { runFullSiteSearchEnginePing } from '@/app/api/cron/seo-ping/route'
import { maybeTriggerDueAdminPendingDigest } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => ({}))
        const url = typeof body?.url === 'string' ? body.url : '/'
        const pvId = await logPageView(url)

        // Run digest & periodic search engine ping strictly after HTTP response completes
        after(() => {
            maybeTriggerDueAdminPendingDigest()
            if (shouldTriggerAutoSeoPing()) {
                runFullSiteSearchEnginePing().catch(() => {})
            }
        })

        return NextResponse.json({ success: true, pageViewId: pvId })
    } catch (err) {
        return NextResponse.json({ success: false, pageViewId: null }, { status: 500 })
    }
}
