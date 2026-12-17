import os from 'os'
import fs from 'fs'
import prisma from '@/lib/prisma'
import { parseImages } from '@/lib/image-helper'
import { getOrSetCache, delCache } from '@/lib/redis'

export interface FailedLoginEvent {
    maskedEmail: string
    reason: string
    timestamp: string
}

export interface SystemMonitoringSnapshot {
    timestamp: string
    uptimeSeconds: number
    cpu: {
        cores: number
        model: string
        utilizationPercent: number
        loadAvg1m: number
        loadAvg5m: number
    }
    ram: {
        totalGb: number
        usedGb: number
        freeGb: number
        usagePercent: number
        processRssMb: number
        processHeapUsedMb: number
        processHeapTotalMb: number
    }
    disk: {
        totalGb: number
        usedGb: number
        freeGb: number
        usagePercent: number
    }
    database: {
        connected: boolean
        latencyMs: number
        sizeMb: number
        tables: {
            users: number
            ads: number
            messages: number
            pageViews: number
            reports: number
        }
    }
    trafficAndApi: {
        avgApiResponseMs: number
        estimatedBandwidth24hMb: number
        estimatedBandwidth30dMb: number
        requests24h: number
        serverErrorsCount: number
    }
    security: {
        failedLogins24h: number
        failedLoginsTotal: number
        recentFailedLogins: FailedLoginEvent[]
    }
    adVolume: {
        posted24h: number
        posted7d: number
        posted30d: number
        activeCount: number
        pendingCount: number
        expiredCount: number
        soldCount: number
        rejectedCount: number
    }
    imageStorage: {
        totalImagesCount: number
        avgImagesPerAd: number
        cloudinaryImagesCount: number
        inlineOrLocalImagesCount: number
        imagesAdded30d: number
        estimatedStorageMb: number
    }
}

// In-memory rolling telemetry counters
const telemetryState = {
    apiDurationsMs: [] as number[],
    serverErrors: 0,
}

export function recordApiLatency(ms: number) {
    telemetryState.apiDurationsMs.push(ms)
    if (telemetryState.apiDurationsMs.length > 200) {
        telemetryState.apiDurationsMs.shift()
    }
}

export function recordServerError() {
    telemetryState.serverErrors += 1
}

function maskEmail(email: string): string {
    const clean = (email || '').trim()
    const atIdx = clean.indexOf('@')
    if (atIdx <= 1) return '***'
    return `${clean.slice(0, 2)}***${clean.slice(atIdx)}`
}

export async function recordFailedLoginAttempt(
    email: string,
    reason: 'INVALID_CREDENTIALS' | 'USER_NOT_FOUND' | 'RATE_LIMITED' | 'IP_BLOCKED_24H' | 'BOT_BLOCKED'
) {
    try {
        const settingKey = 'monitoring_failed_logins'
        const existing = await prisma.systemSetting.findUnique({
            where: { key: settingKey },
        })

        let data: { total: number; events: FailedLoginEvent[] } = { total: 0, events: [] }
        if (existing?.value) {
            try {
                data = JSON.parse(existing.value)
            } catch {
                data = { total: 0, events: [] }
            }
        }

        const newEvent: FailedLoginEvent = {
            maskedEmail: maskEmail(email),
            reason,
            timestamp: new Date().toISOString(),
        }

        data.total = (data.total || 0) + 1
        data.events = [newEvent, ...(data.events || [])].slice(0, 50)

        await prisma.systemSetting.upsert({
            where: { key: settingKey },
            update: { value: JSON.stringify(data) },
            create: { key: settingKey, value: JSON.stringify(data) },
        })
    } catch {
        // Non-blocking telemetry write
    }
}

function getCpuMetrics() {
    const cpus = os.cpus() || []
    const cores = Math.max(1, cpus.length)
    const model = cpus[0]?.model?.trim() || 'Server CPU'
    let totalIdle = 0
    let totalTick = 0

    for (const cpu of cpus) {
        for (const type of Object.keys(cpu.times) as (keyof typeof cpu.times)[]) {
            totalTick += cpu.times[type]
        }
        totalIdle += cpu.times.idle
    }

    const utilizationPercent =
        totalTick > 0 ? Math.min(100, Math.max(1, Math.round(((totalTick - totalIdle) / totalTick) * 100))) : 5
    const loadAvg = os.loadavg()

    return {
        cores,
        model,
        utilizationPercent,
        loadAvg1m: Number((loadAvg[0] || 0).toFixed(2)),
        loadAvg5m: Number((loadAvg[1] || 0).toFixed(2)),
    }
}

function getRamMetrics() {
    const totalBytes = os.totalmem()
    const freeBytes = os.freemem()
    const usedBytes = Math.max(0, totalBytes - freeBytes)
    const totalGb = Number((totalBytes / (1024 ** 3)).toFixed(2))
    const usedGb = Number((usedBytes / (1024 ** 3)).toFixed(2))
    const freeGb = Number((freeBytes / (1024 ** 3)).toFixed(2))
    const usagePercent = totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 100) : 0

    const mem = process.memoryUsage()
    return {
        totalGb,
        usedGb,
        freeGb,
        usagePercent,
        processRssMb: Math.round(mem.rss / (1024 * 1024)),
        processHeapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        processHeapTotalMb: Math.round(mem.heapTotal / (1024 * 1024)),
    }
}

function getDiskMetrics() {
    try {
        if (typeof fs.statfsSync === 'function') {
            const stats = fs.statfsSync(process.cwd())
            const blockSize = Number(stats.bsize || 4096)
            const totalBlocks = Number(stats.blocks || 0)
            const freeBlocks = Number(stats.bavail || stats.bfree || 0)
            const totalBytes = totalBlocks * blockSize
            const freeBytes = freeBlocks * blockSize
            const usedBytes = Math.max(0, totalBytes - freeBytes)

            const totalGb = Number((totalBytes / (1024 ** 3)).toFixed(2))
            const usedGb = Number((usedBytes / (1024 ** 3)).toFixed(2))
            const freeGb = Number((freeBytes / (1024 ** 3)).toFixed(2))
            const usagePercent = totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 100) : 0

            return { totalGb, usedGb, freeGb, usagePercent }
        }
    } catch {
        // Fallback if statfsSync is restricted in container
    }
    return { totalGb: 0, usedGb: 0, freeGb: 0, usagePercent: 0 }
}

export async function collectSystemMonitoringSnapshot(forceRefresh = false): Promise<SystemMonitoringSnapshot> {
    const cacheKey = 'admin:system-monitoring:v2'
    if (forceRefresh) {
        await delCache(cacheKey)
    }
    return getOrSetCache<SystemMonitoringSnapshot>(cacheKey, 120, async () => {
        return collectSystemMonitoringSnapshotUncached()
    })
}

async function collectSystemMonitoringSnapshotUncached(): Promise<SystemMonitoringSnapshot> {
    const startMs = Date.now()
    const now = Date.now()
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000)

    const cpu = getCpuMetrics()
    const ram = getRamMetrics()
    const disk = getDiskMetrics()

    let dbConnected = true
    let dbLatencyMs = 0
    let dbSizeMb = 0

    try {
        const pingStart = Date.now()
        const sizeRows = await prisma.$queryRawUnsafe<{ size: bigint | number }[]>(
            'SELECT pg_database_size(current_database()) as size'
        )
        dbLatencyMs = Date.now() - pingStart
        if (sizeRows && sizeRows[0]?.size) {
            dbSizeMb = Number((Number(sizeRows[0].size) / (1024 * 1024)).toFixed(2))
        }
    } catch {
        try {
            const pingStart = Date.now()
            await prisma.systemSetting.count()
            dbLatencyMs = Date.now() - pingStart
        } catch {
            dbConnected = false
        }
    }

    const [
        usersCount,
        messagesCount,
        pageViewsCount,
        reportsCount,
        pv24hCount,
        pv30dCount,
        adStatusGroups,
        recent30dAds,
        sampledAdsForImages,
        failedLoginSetting,
    ] = await Promise.all([
        prisma.user.count().catch(() => 0),
        prisma.message.count().catch(() => 0),
        prisma.pageView.count().catch(() => 0),
        prisma.report.count().catch(() => 0),
        prisma.pageView.count({ where: { createdAt: { gte: oneDayAgo } } }).catch(() => 0),
        prisma.pageView.count({ where: { createdAt: { gte: thirtyDaysAgo } } }).catch(() => 0),
        prisma.ad
            .groupBy({
                by: ['status'],
                _count: { _all: true },
            })
            .catch(() => []),
        prisma.ad
            .findMany({
                where: { createdAt: { gte: thirtyDaysAgo } },
                select: { createdAt: true },
                take: 2500,
            })
            .catch(() => []),
        prisma.ad
            .findMany({
                select: { images: true, createdAt: true },
                orderBy: { createdAt: 'desc' },
                take: 200,
            })
            .catch(() => []),
        prisma.systemSetting
            .findUnique({ where: { key: 'monitoring_failed_logins' } })
            .catch(() => null),
    ])

    const statusMap = new Map(adStatusGroups.map(g => [g.status, g._count._all]))
    const adsCount = adStatusGroups.reduce((sum, g) => sum + g._count._all, 0)
    const activeCount = statusMap.get('ACTIVE') || 0
    const pendingCount = statusMap.get('PENDING') || 0
    const expiredCount = statusMap.get('EXPIRED') || 0
    const soldCount = statusMap.get('SOLD') || 0
    const rejectedCount = statusMap.get('REJECTED') || 0

    const adsPosted30d = recent30dAds.length
    const adsPosted7d = recent30dAds.filter(a => a.createdAt >= sevenDaysAgo).length
    const adsPosted24h = recent30dAds.filter(a => a.createdAt >= oneDayAgo).length

    let sampleImagesTotal = 0
    let sampleCloudinary = 0
    let sampleLocal = 0
    let sampleAdded30d = 0

    for (const ad of sampledAdsForImages) {
        const imgs = parseImages(ad.images).filter(i => !i.includes('placeholder.svg'))
        sampleImagesTotal += imgs.length
        if (new Date(ad.createdAt) >= thirtyDaysAgo) {
            sampleAdded30d += imgs.length
        }
        for (const img of imgs) {
            if (img.includes('res.cloudinary.com')) sampleCloudinary++
            else sampleLocal++
        }
    }

    const scaleFactor =
        sampledAdsForImages.length > 0 && adsCount > sampledAdsForImages.length
            ? adsCount / sampledAdsForImages.length
            : 1
    const totalImagesCount = Math.round(sampleImagesTotal * scaleFactor)
    const cloudinaryImagesCount = Math.round(sampleCloudinary * scaleFactor)
    const inlineOrLocalImagesCount = Math.round(sampleLocal * scaleFactor)
    const imagesAdded30d = sampleAdded30d

    const avgImagesPerAd =
        sampledAdsForImages.length > 0
            ? Number((sampleImagesTotal / sampledAdsForImages.length).toFixed(1))
            : 0
    // Average optimized WebP/AVIF classified image size ~180 KB
    const estimatedStorageMb = Number(((totalImagesCount * 180) / 1024).toFixed(2))

    let failedLoginsTotal = 0
    let recentFailedLogins: FailedLoginEvent[] = []
    if (failedLoginSetting?.value) {
        try {
            const parsed = JSON.parse(failedLoginSetting.value)
            failedLoginsTotal = parsed.total || 0
            recentFailedLogins = Array.isArray(parsed.events) ? parsed.events : []
        } catch {
            // ignore
        }
    }
    const failedLogins24h = recentFailedLogins.filter(
        e => new Date(e.timestamp).getTime() >= oneDayAgo.getTime()
    ).length

    const executionDuration = Date.now() - startMs
    recordApiLatency(executionDuration)

    const avgApiResponseMs =
        telemetryState.apiDurationsMs.length > 0
            ? Math.round(
                  telemetryState.apiDurationsMs.reduce((a, b) => a + b, 0) /
                      telemetryState.apiDurationsMs.length
              )
            : Math.max(12, dbLatencyMs)

    // Average pageview + asset transfer ~320 KB compressed with Brotli
    const estimatedBandwidth24hMb = Number(((pv24hCount * 320) / 1024).toFixed(2))
    const estimatedBandwidth30dMb = Number(((pv30dCount * 320) / 1024).toFixed(2))

    return {
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        cpu,
        ram,
        disk,
        database: {
            connected: dbConnected,
            latencyMs: dbLatencyMs,
            sizeMb: dbSizeMb,
            tables: {
                users: usersCount,
                ads: adsCount,
                messages: messagesCount,
                pageViews: pageViewsCount,
                reports: reportsCount,
            },
        },
        trafficAndApi: {
            avgApiResponseMs,
            estimatedBandwidth24hMb,
            estimatedBandwidth30dMb,
            requests24h: pv24hCount,
            serverErrorsCount: telemetryState.serverErrors,
        },
        security: {
            failedLogins24h,
            failedLoginsTotal,
            recentFailedLogins: recentFailedLogins.slice(0, 8),
        },
        adVolume: {
            posted24h: adsPosted24h,
            posted7d: adsPosted7d,
            posted30d: adsPosted30d,
            activeCount,
            pendingCount,
            expiredCount,
            soldCount,
            rejectedCount,
        },
        imageStorage: {
            totalImagesCount,
            avgImagesPerAd,
            cloudinaryImagesCount,
            inlineOrLocalImagesCount,
            imagesAdded30d,
            estimatedStorageMb,
        },
    }
}
