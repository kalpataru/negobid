import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { maybeTriggerDueAdminPendingDigest } from '@/lib/admin-notifications'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { pageViewId, seconds } = body

        if (!pageViewId || seconds === undefined) {
            return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
        }

        // Updating timeSpent will automatically trigger Prisma to update the updatedAt field to current time
        const updated = await prisma.pageView.update({
            where: { id: pageViewId },
            data: {
                timeSpent: parseInt(seconds)
            }
        })

        maybeTriggerDueAdminPendingDigest()

        return NextResponse.json({ success: true, updatedId: updated.id })
    } catch (err) {
        console.error('Failed to log analytics heartbeat:', err)
        return NextResponse.json({ error: 'Failed to update heartbeat' }, { status: 500 })
    }
}
