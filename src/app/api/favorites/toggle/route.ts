import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'

export async function POST(request: Request) {
    const session = await getSession()
    if (!session) {
        return NextResponse.json({ error: 'unauthorized', message: 'Please log in to save listings.' }, { status: 401 })
    }

    try {
        const body = await request.json()
        const { adId } = body

        if (!adId) {
            return NextResponse.json({ error: 'Ad ID required' }, { status: 400 })
        }

        const existing = await prisma.favorite.findUnique({
            where: {
                userId_adId: {
                    userId: session.userId,
                    adId
                }
            }
        })

        let isFavorited = false

        if (existing) {
            await prisma.favorite.delete({
                where: { id: existing.id }
            })
            isFavorited = false
        } else {
            await prisma.favorite.create({
                data: {
                    userId: session.userId,
                    adId
                }
            })
            isFavorited = true
        }

        const count = await prisma.favorite.count({
            where: { adId }
        })

        return NextResponse.json({
            success: true,
            isFavorited,
            count
        })
    } catch (err) {
        console.error('Favorite toggle error:', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
