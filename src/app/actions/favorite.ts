'use server'

import prisma from '@/lib/prisma'
// ...
import { getSession } from '@/lib/session'
import { revalidatePath } from 'next/cache'

export async function toggleFavorite(adId: string, formData: FormData) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    try {
        const existing = await prisma.favorite.findUnique({
            where: {
                userId_adId: {
                    userId: session.userId,
                    adId
                }
            }
        })

        if (existing) {
            await prisma.favorite.delete({
                where: { id: existing.id }
            })
        } else {
            await prisma.favorite.create({
                data: {
                    userId: session.userId,
                    adId
                }
            })
        }

        revalidatePath(`/ads/${adId}`)
        revalidatePath('/dashboard/user/favorites') // Future proofing
    } catch (err) {
        console.error('Failed to toggle favorite', err)
    }
}
