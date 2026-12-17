import { NextResponse } from 'next/server'
import { checkUserVerification } from '@/app/actions/user'

export const dynamic = 'force-dynamic'

/**
 * Dedicated GET Route Handler for PostAdPage verification, quota, and draft context.
 * Using standard `fetch('/api/user/post-context')` instead of invoking a Server Action
 * inside `useEffect` / `focus` avoids touching Next.js App Router's `globalActionQueue`,
 * ensuring `<Link>` navigations across the Navbar and Dashboard Sidebar never block or freeze.
 */
export async function GET() {
    try {
        const data = await checkUserVerification()
        return NextResponse.json(data, {
            headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate',
            },
        })
    } catch (err) {
        console.error('[GET /api/user/post-context] error:', err)
        return NextResponse.json(
            { authenticated: false, error: 'Failed to load posting context' },
            { status: 500 }
        )
    }
}
