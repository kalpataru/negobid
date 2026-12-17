import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { collectSystemMonitoringSnapshot, recordServerError } from '@/lib/monitoring'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session || session.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 })
        }

        const forceRefresh = req.nextUrl.searchParams.get('refresh') === 'true'
        const snapshot = await collectSystemMonitoringSnapshot(forceRefresh)
        return NextResponse.json(snapshot, {
            headers: {
                'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
            },
        })
    } catch (err) {
        recordServerError()
        console.error('Monitoring API error:', err)
        return NextResponse.json({ error: 'Failed to collect system monitoring telemetry' }, { status: 500 })
    }
}
