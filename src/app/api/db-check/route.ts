import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getCloudinaryClient } from '@/lib/cloudinary'
import { checkRedisStatus } from '@/lib/redis'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

/**
 * Secured Health & Diagnostics Endpoint
 * - Never exposes database connection strings, hostnames, API keys, credentials, or internal stack traces.
 * - Detailed table/service status requires an authenticated ADMIN session.
 */
export async function GET() {
    const startTime = Date.now()
    const session = await getSession()
    const isAdmin = session?.role === 'ADMIN'

    let dbConnected = false
    let latencyMs = 0

    try {
        await prisma.$queryRaw`SELECT 1 as ping;`
        dbConnected = true
        latencyMs = Date.now() - startTime
    } catch (dbErr) {
        console.error('[Health Check] Database ping failed:', dbErr)
        dbConnected = false
    }

    // For public / non-admin requests, return only a minimal health status without internal details
    if (!isAdmin) {
        return NextResponse.json(
            {
                status: dbConnected ? 'healthy' : 'unavailable',
                timestamp: new Date().toISOString(),
            },
            { status: dbConnected ? 200 : 503 }
        )
    }

    // Authenticated Admin summary (sanitized: no connection strings, no secrets, no admin emails)
    const { client: cloudClient } = getCloudinaryClient()
    const redisStatus = await checkRedisStatus().catch(() => ({
        configured: false,
        connected: false,
        latencyMs: null,
    }))

    return NextResponse.json(
        {
            timestamp: new Date().toISOString(),
            status: dbConnected ? 'healthy' : 'error',
            latencyMs,
            services: {
                database: { connected: dbConnected },
                storage: { configured: Boolean(cloudClient) },
                cache: {
                    configured: redisStatus.configured,
                    connected: redisStatus.connected,
                    latencyMs: redisStatus.latencyMs,
                },
            },
        },
        { status: dbConnected ? 200 : 503 }
    )
}
