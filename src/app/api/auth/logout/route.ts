import { NextRequest, NextResponse } from 'next/server'
import { deleteSession } from '@/lib/session'

function clearAuthCookiesOnResponse(response: NextResponse, request: NextRequest) {
    const isSecure =
        request.headers.get('x-forwarded-proto') === 'https' ||
        request.nextUrl.protocol === 'https:' ||
        process.env.NODE_ENV === 'production'

    response.cookies.set('session', '', {
        httpOnly: true,
        secure: isSecure,
        expires: new Date(0),
        maxAge: 0,
        sameSite: 'lax',
        path: '/',
    })
    response.cookies.set('client_user', '', {
        httpOnly: false,
        secure: isSecure,
        expires: new Date(0),
        maxAge: 0,
        sameSite: 'lax',
        path: '/',
    })
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
}

export async function POST(request: NextRequest) {
    try {
        await deleteSession()
    } catch {
        // Ignore cookie store errors and clear directly on response
    }
    const response = NextResponse.json({ success: true, message: 'Logged out successfully' })
    clearAuthCookiesOnResponse(response, request)
    return response
}

export async function GET(request: NextRequest) {
    try {
        await deleteSession()
    } catch {
        // Ignore cookie store errors and clear directly on response
    }

    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host
    const proto = request.headers.get('x-forwarded-proto') || (process.env.NODE_ENV === 'production' ? 'https' : 'http')
    const redirectUrl = `${proto}://${host}/auth/login`

    const response = NextResponse.redirect(redirectUrl)
    clearAuthCookiesOnResponse(response, request)
    return response
}
