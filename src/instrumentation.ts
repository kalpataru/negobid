export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const globalAny = globalThis as unknown as {
            __maiPendingDigestIntervalStarted?: boolean
        }
        if (globalAny.__maiPendingDigestIntervalStarted) {
            return
        }
        globalAny.__maiPendingDigestIntervalStarted = true

        const { dispatchDueAdminPendingDigest } = await import('@/lib/admin-notifications')

        // Check every 60 seconds in Node.js server runtime (`next start`) so due hourly/interval
        // pending digests dispatch accurately even during low-traffic overnight hours.
        const timer = setInterval(() => {
            dispatchDueAdminPendingDigest({ reason: 'node_scheduler' }).catch(() => {})
        }, 60 * 1000)

        if (typeof timer.unref === 'function') {
            timer.unref()
        }
    }
}
