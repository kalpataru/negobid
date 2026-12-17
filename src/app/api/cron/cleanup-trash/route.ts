import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * Scheduled maintenance cron endpoint to permanently purge soft-deleted (TRASHED) listings
 * that have been sitting in the trash for longer than 30 days.
 * Can be triggered by Vercel Cron, external webhook, or manual admin trigger.
 */
export async function GET(request: Request) {
    try {
        const authHeader = request.headers.get('authorization')
        const cronSecret = process.env.CRON_SECRET

        // Optional authorization check if secret is configured
        if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 })
        }

        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

        // Find listings to delete
        const expiredAds = await prisma.ad.findMany({
            where: {
                status: 'TRASHED',
                deletedAt: {
                    lte: thirtyDaysAgo
                }
            },
            select: { id: true, title: true }
        })

        if (expiredAds.length === 0) {
            return NextResponse.json({
                success: true,
                message: 'No expired trashed listings to purge',
                purgedCount: 0
            })
        }

        const adIds = expiredAds.map(a => a.id)

        // Clean up child relations
        await prisma.report.deleteMany({ where: { adId: { in: adIds } } })
        await prisma.favorite.deleteMany({ where: { adId: { in: adIds } } })

        // Permanently delete ads
        const deleteResult = await prisma.ad.deleteMany({
            where: {
                id: { in: adIds }
            }
        })

        return NextResponse.json({
            success: true,
            purgedCount: deleteResult.count,
            purgedAds: expiredAds.map(a => a.title),
            purgedAt: new Date().toISOString()
        })
    } catch (err) {
        console.error('Error during 30-day trash cleanup cron:', err)
        return NextResponse.json({ error: 'Failed to purge expired trash' }, { status: 500 })
    }
}
