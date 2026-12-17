import Redis, { RedisOptions } from 'ioredis'

// In-memory fallback cache in case Redis is temporarily unreachable, during cold boot, or in dev
interface CacheEntry {
    value: string
    expiresAt: number
}
const memoryCache = new Map<string, CacheEntry>()

function getMemoryCache<T>(key: string): T | null {
    const entry = memoryCache.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
        memoryCache.delete(key)
        return null
    }
    try {
        return JSON.parse(entry.value) as T
    } catch {
        return null
    }
}

function setMemoryCache(key: string, value: any, ttlSeconds: number) {
    try {
        memoryCache.set(key, {
            value: JSON.stringify(value),
            expiresAt: Date.now() + ttlSeconds * 1000,
        })
    } catch {
        // Ignore serialization issues
    }
}

function delMemoryCache(keyOrPattern: string) {
    if (keyOrPattern.includes('*')) {
        const regex = new RegExp('^' + keyOrPattern.replace(/\*/g, '.*') + '$')
        for (const k of memoryCache.keys()) {
            if (regex.test(k)) memoryCache.delete(k)
        }
    } else {
        memoryCache.delete(keyOrPattern)
    }
}

// Auto-detect connection settings from standard Coolify / cloud providers
function getRedisOptions(): { url?: string; options?: RedisOptions } | null {
    const url = process.env.REDIS_URL || process.env.REDIS_URI || process.env.REDISCLOUD_URL
    const host = process.env.REDIS_HOST || process.env.REDISHOST
    const port = Number(process.env.REDIS_PORT || process.env.REDISPORT || 6379)
    const password = process.env.REDIS_PASSWORD || process.env.REDISPASSWORD
    const username = process.env.REDIS_USER || process.env.REDISUSERNAME || 'default'

    const commonOptions: RedisOptions = {
        maxRetriesPerRequest: 1,
        connectTimeout: 3000,
        enableOfflineQueue: false, // CRITICAL: Never hang HTTP requests if Redis is offline/starting
        lazyConnect: true,
        retryStrategy: (times) => {
            if (times > 5) return null // Stop retrying after 5 attempts
            return Math.min(times * 300, 2000)
        },
    }

    if (url && url.trim().length > 0) {
        return {
            url: url.trim(),
            options: commonOptions
        }
    }

    if (host && host.trim().length > 0) {
        return {
            options: {
                ...commonOptions,
                host: host.trim(),
                port,
                username,
                password: password ? password.trim() : undefined,
            }
        }
    }

    return null
}

const redisConfig = getRedisOptions()

const redisSingleton = () => {
    if (!redisConfig) {
        return null
    }

    try {
        let client: Redis
        if (redisConfig.url) {
            client = redisConfig.options
                ? new Redis(redisConfig.url, redisConfig.options)
                : new Redis(redisConfig.url)
        } else if (redisConfig.options) {
            client = new Redis(redisConfig.options)
        } else {
            return null
        }

        // Global error handler prevents unhandled Node EventEmitter exceptions
        client.on('error', (err) => {
            console.warn('[Redis] Connection event:', err?.message || 'Redis connection error')
        })

        client.on('connect', () => {
            console.log('[Redis] Connected successfully.')
        })

        return client
    } catch (err: any) {
        console.warn('[Redis] Initialization skipped, using memory cache:', err?.message || err)
        return null
    }
}

declare global {
    var redis: undefined | ReturnType<typeof redisSingleton>
}

export const redis = globalThis.redis ?? redisSingleton()

// Preserve singleton across all environments to prevent connection proliferation
globalThis.redis = redis

/**
 * Checks whether Redis is connected and in 'ready' state to accept commands
 */
const REDIS_NAMESPACE = (process.env.REDIS_KEY_PREFIX || 'negobid:').trim()

function withNs(key: string): string {
    return key.startsWith(REDIS_NAMESPACE) ? key : `${REDIS_NAMESPACE}${key}`
}

export function isRedisReady(): boolean {
    return Boolean(redis && redis.status === 'ready')
}

/**
 * Get cached item from Redis (or memory cache fallback)
 */
export async function getCache<T>(key: string): Promise<T | null> {
    const nsKey = withNs(key)
    if (isRedisReady() && redis) {
        try {
            const data = await redis.get(nsKey)
            if (data) {
                return JSON.parse(data) as T
            }
            return null
        } catch {
            return getMemoryCache<T>(nsKey)
        }
    }
    return getMemoryCache<T>(nsKey)
}

/**
 * Set cached item in Redis (or memory cache fallback) with TTL in seconds
 */
export async function setCache(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
    const nsKey = withNs(key)
    setMemoryCache(nsKey, value, ttlSeconds)

    if (isRedisReady() && redis) {
        try {
            const serialized = JSON.stringify(value)
            await redis.set(nsKey, serialized, 'EX', ttlSeconds)
        } catch {
            // Memory cache is already updated
        }
    }
}

/**
 * Delete key or keys from Redis (and memory cache)
 */
export async function delCache(keyOrKeys: string | string[]): Promise<void> {
    const keys = (Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys]).map(withNs)
    if (keys.length === 0) return

    keys.forEach(k => delMemoryCache(k))

    if (isRedisReady() && redis) {
        try {
            await redis.del(...keys)
        } catch {
            // Silently fall back
        }
    }
}

/**
 * Safe pattern deletion using SCAN to avoid blocking Redis single thread
 */
export async function delByPattern(pattern: string): Promise<void> {
    const nsPattern = withNs(pattern)
    delMemoryCache(nsPattern)

    if (!isRedisReady() || !redis) return

    try {
        let cursor = '0'
        do {
            const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', nsPattern, 'COUNT', 100)
            cursor = nextCursor
            if (keys && keys.length > 0) {
                await redis.del(...keys)
            }
        } while (cursor !== '0')
    } catch {
        // Fallback silently
    }
}

/**
 * Ultra-safe get or set cache helper:
 * Tries cache, falls back to direct fetcher on ANY issue.
 */
export async function getOrSetCache<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
): Promise<T> {
    try {
        const cached = await getCache<T>(key)
        if (cached !== null && cached !== undefined) {
            return cached
        }
    } catch {
        // Proceed directly to fetcher on cache error
    }

    try {
        const freshData = await fetcher()

        if (freshData !== null && freshData !== undefined) {
            // Fire-and-forget background cache update so HTTP response is not delayed
            setCache(key, freshData, ttlSeconds).catch(() => {})
        }

        return freshData
    } catch (fetchErr) {
        // If fetcher fails, check if we have any stale memory cache
        const stale = getMemoryCache<T>(key)
        if (stale !== null) return stale
        throw fetchErr
    }
}

/**
 * Distributed rate limiter using Redis (or memory cache)
 */
export async function rateLimit(
    identifier: string,
    limit: number = 10,
    windowSeconds: number = 60
): Promise<{ success: boolean; remaining: number }> {
    const key = withNs(`ratelimit:${identifier}`)

    if (isRedisReady() && redis) {
        try {
            const count = await redis.incr(key)
            if (count === 1) {
                await redis.expire(key, windowSeconds)
            }
            const remaining = Math.max(0, limit - count)
            return {
                success: count <= limit,
                remaining
            }
        } catch {
            return { success: true, remaining: 1 }
        }
    }

    // Memory cache rate limiter fallback
    const entry = memoryCache.get(key)
    const now = Date.now()
    if (!entry || entry.expiresAt < now) {
        memoryCache.set(key, { value: '1', expiresAt: now + windowSeconds * 1000 })
        return { success: true, remaining: limit - 1 }
    }
    const current = parseInt(entry.value, 10) + 1
    entry.value = String(current)
    return {
        success: current <= limit,
        remaining: Math.max(0, limit - current)
    }
}

/**
 * Diagnostic ping check for health check and status verification
 */
export async function checkRedisStatus(): Promise<{
    configured: boolean
    connected: boolean
    latencyMs: number | null
    error?: string
}> {
    if (!redisConfig) {
        return {
            configured: false,
            connected: false,
            latencyMs: null,
            error: 'No REDIS_URL or REDIS_HOST environment variables detected.'
        }
    }

    if (!redis || !isRedisReady()) {
        return {
            configured: true,
            connected: false,
            latencyMs: null,
            error: !redis ? 'Redis client failed to initialize' : 'Redis not connected (using fast in-memory cache)',
        }
    }

    const start = Date.now()
    try {
        const pong = await Promise.race([
            redis.ping(),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Ping timeout')), 2000))
        ])
        const latencyMs = Date.now() - start
        return {
            configured: true,
            connected: pong === 'PONG',
            latencyMs
        }
    } catch (err: any) {
        return {
            configured: true,
            connected: false,
            latencyMs: null,
            error: err?.message || 'Connection ping failed'
        }
    }
}
