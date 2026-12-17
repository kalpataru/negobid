import { NextRequest, NextResponse } from 'next/server'
import { getCategoryImageLibrary } from '@/lib/category-images'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session || session.role !== 'ADMIN') {
            return NextResponse.json(
                { ok: false, images: [], error: 'Unauthorized: Category image selection is restricted to Admins.' },
                { status: 403 }
            )
        }

        const { searchParams } = new URL(req.url)
        const category = searchParams.get('category') || undefined
        const includeInactive = searchParams.get('includeInactive') === 'true'

        const images = await getCategoryImageLibrary({
            category,
            includeInactive,
        })

        return NextResponse.json(
            { ok: true, images },
            {
                headers: {
                    'Cache-Control': 'no-store, max-age=0',
                },
            }
        )
    } catch (error) {
        console.error('[Category Images API] Error:', error)
        return NextResponse.json(
            { ok: false, images: [], error: 'Failed to load category images' },
            { status: 500 }
        )
    }
}
