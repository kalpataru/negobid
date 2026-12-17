import 'server-only'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const DEFAULT_SECRET_FALLBACK = 'myadsindia_secure_jwt_session_secret_key_2026_at_least_32_chars!'

const secretKey = (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16)
    ? process.env.SESSION_SECRET.trim()
    : DEFAULT_SECRET_FALLBACK

if (!process.env.SESSION_SECRET) {
    if (process.env.NODE_ENV === 'production') {
        console.warn('⚠️ WARNING: SESSION_SECRET is not defined in Coolify environment variables. Using fallback secret. Please set SESSION_SECRET in your Coolify dashboard.')
    }
}
const key = new TextEncoder().encode(secretKey)

export async function encrypt(payload: any) {
    return new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(key)
}

export async function decrypt(session: string | undefined = '') {
    try {
        const { payload } = await jwtVerify(session, key, {
            algorithms: ['HS256'],
        })
        return payload
    } catch (error) {
        return null
    }
}

export async function createSession(userId: string, role: string, name?: string) {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    const session = await encrypt({ userId, role, name: name || 'User', expiresAt })

    const cookieStore = await cookies()
    cookieStore.set('session', session, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        expires: expiresAt,
        sameSite: 'lax',
        path: '/',
    })

    // Non-sensitive client-readable cookie to allow instant navbar rendering without SSR deoptimization
    cookieStore.set('client_user', encodeURIComponent(name || 'User'), {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        expires: expiresAt,
        sameSite: 'lax',
        path: '/',
    })
}

export async function deleteSession() {
    const cookieStore = await cookies()
    cookieStore.set('session', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        expires: new Date(0),
        maxAge: 0,
        sameSite: 'lax',
        path: '/',
    })
    cookieStore.set('client_user', '', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        expires: new Date(0),
        maxAge: 0,
        sameSite: 'lax',
        path: '/',
    })
}

export interface SessionPayload {
    userId: string
    role: string
    name?: string
    expiresAt: Date
    [key: string]: any
}

export async function getSession(): Promise<SessionPayload | null> {
    const cookieStore = await cookies()
    const session = cookieStore.get('session')?.value
    if (!session) {
        return null
    }

    const payload = await decrypt(session)
    if (!payload) {
        return null
    }

    return payload as SessionPayload
}
