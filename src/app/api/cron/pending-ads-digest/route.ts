import { NextResponse } from 'next/server'
import { dispatchDueAdminPendingDigest } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    try {
        const authHeader = request.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET?.trim()

        // Allow optional force=true only when authenticated with CRON_SECRET
        const url = new URL(request.url)
        const wantForce = url.searchParams.get('force') === 'true'
        const isAuthorizedSecret = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`)

        const outcome = await dispatchDueAdminPendingDigest({
            force: wantForce && isAuthorizedSecret,
            reason: 'cron_endpoint',
        })

        return NextResponse.json({
            ok: true,
            ...outcome,
            checkedAt: new Date().toISOString(),
        })
    } catch (err: any) {
        return NextResponse.json(
            { ok: false, error: err?.message || 'Pending ads digest cron check failed' },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    return GET(request)
}
