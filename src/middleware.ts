import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { decrypt } from '@/lib/session'

export async function middleware(request: NextRequest) {
    // Canonical Host Redirect: 301 redirect www.domain -> domain
    const host = request.headers.get('host')
    if (host && host.startsWith('www.')) {
        const canonicalHost = host.replace(/^www\./, '')
        const redirectUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${canonicalHost}`)
        return NextResponse.redirect(redirectUrl, 301)
    }

    const path = request.nextUrl.pathname

    // Define protected routes and auth routes
    const isProtectedRoute = path.startsWith('/dashboard')
    const isAuthRoute = path === '/auth/login' || path === '/auth/signup'

    const cookie = request.cookies.get('session')?.value

    // Fast-path 1: Protected route without cookie -> redirect to login while preserving target path (e.g. /dashboard/user/post)
    if (isProtectedRoute && !cookie) {
        const loginUrl = new URL('/auth/login', request.nextUrl)
        loginUrl.searchParams.set('redirect', path)
        return NextResponse.redirect(loginUrl)
    }

    // Fast-path 2: Any public browsing route without session cookie -> proceed immediately
    if (!cookie) {
        return NextResponse.next()
    }

    // Only decrypt session if visiting protected route or auth pages
    if (isProtectedRoute || isAuthRoute) {
        const session = await decrypt(cookie)

        // Redirect to /login if user has invalid/expired session on protected route
        if (isProtectedRoute && !session?.userId) {
            const loginUrl = new URL('/auth/login', request.nextUrl)
            loginUrl.searchParams.set('expired', 'true')
            loginUrl.searchParams.set('redirect', path)
            const response = NextResponse.redirect(loginUrl)
            response.cookies.delete('session')
            response.cookies.delete('client_user')
            return response
        }

        // Redirect to requested destination or dashboard if logged-in user visits /auth/login or /auth/signup
        if (isAuthRoute && session?.userId) {
            const requestedRedirect = request.nextUrl.searchParams.get('redirect')
            if (requestedRedirect && requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//')) {
                return NextResponse.redirect(new URL(requestedRedirect, request.nextUrl))
            }
            if (session.role === 'ADMIN') return NextResponse.redirect(new URL('/dashboard/admin', request.nextUrl))
            if (session.role === 'MODERATOR') return NextResponse.redirect(new URL('/dashboard/moderator?tab=pending', request.nextUrl))
            return NextResponse.redirect(new URL('/dashboard/user', request.nextUrl))
        }

        // Role-based access control
        if (path.startsWith('/dashboard/admin') && session?.role !== 'ADMIN') {
            return NextResponse.redirect(new URL('/dashboard/user', request.nextUrl))
        }

        if (path.startsWith('/dashboard/moderator') && session?.role !== 'MODERATOR' && session?.role !== 'ADMIN') {
            return NextResponse.redirect(new URL('/dashboard/user', request.nextUrl))
        }
    }

    return NextResponse.next()
}

// Routes Middleware should not run on
export const config = {
    matcher: ['/((?!api|_next/static|_next/image|sitemap\\.xml|sitemap-index\\.xml|sitemaps/|robots\\.txt|ads\\.txt|rss\\.xml|manifest\\.json|favicon.*|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|txt)$).*)'],
}
