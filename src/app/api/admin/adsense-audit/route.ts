import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { stripPhoneAndUrlsFromText } from '@/lib/scam-filter'
import { invalidateSitemapCache } from '@/lib/sitemap-data'
import { delCache } from '@/lib/redis'

export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 })
    }

    const body = await req.json()
    const action = String(body?.action || '')
    const adIds: string[] = Array.isArray(body?.adIds)
      ? body.adIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : []

    if (adIds.length === 0) {
      return NextResponse.json({ error: 'No listing IDs provided.' }, { status: 400 })
    }

    let affected = 0

    if (action === 'unpublish') {
      const res = await prisma.ad.updateMany({
        where: { id: { in: adIds } },
        data: { status: 'UNPUBLISHED' },
      })
      affected = res.count
    } else if (action === 'reject_delete') {
      const res = await prisma.ad.updateMany({
        where: { id: { in: adIds } },
        data: {
          status: 'REJECTED',
          deletedAt: new Date(),
        },
      })
      affected = res.count
    } else if (action === 'strip_links_phones') {
      const rows = await prisma.ad.findMany({
        where: { id: { in: adIds } },
        select: { id: true, title: true, description: true, locality: true },
      })

      for (const row of rows) {
        const nextTitle = stripPhoneAndUrlsFromText(row.title) || row.title
        const nextDesc = stripPhoneAndUrlsFromText(row.description) || row.description
        const nextLocality = row.locality ? stripPhoneAndUrlsFromText(row.locality) : row.locality

        await prisma.ad.update({
          where: { id: row.id },
          data: {
            title: nextTitle,
            description: nextDesc,
            locality: nextLocality,
          },
        })
        affected++
      }
    } else {
      return NextResponse.json({ error: 'Invalid audit cleanup action.' }, { status: 400 })
    }

    invalidateSitemapCache()
    await Promise.allSettled([
      delCache('home:feed-v11'),
      delCache('admin:today-pulse'),
    ])
    revalidatePath('/')
    revalidatePath('/ads')
    revalidatePath('/sitemap.xml')
    revalidatePath('/dashboard/admin/adsense-audit')

    return NextResponse.json({
      ok: true,
      affected,
      action,
    })
  } catch (err: any) {
    console.error('Admin AdSense audit cleanup error:', err)
    return NextResponse.json(
      { error: err?.message || 'Failed to apply cleanup action.' },
      { status: 500 }
    )
  }
}
