import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { ensureMarketplaceDemoSeed } from '@/lib/demo-marketplace-seed'
import { loadUserDualDashboardData } from '@/lib/user-role-analytics'
import UserDualDashboard from '@/components/user-dual-dashboard'

export const dynamic = 'force-dynamic'

export default async function UserDashboardPage({
    searchParams,
}: {
    searchParams: Promise<{ mode?: string }>
}) {
    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }

    if (!session?.userId) {
        redirect('/auth/login')
    }

    const sp = await searchParams
    const requestedMode = sp?.mode === 'buyer' || sp?.mode === 'seller' ? sp.mode : null

    let dashboardData = null
    try {
        await ensureMarketplaceDemoSeed()
        dashboardData = await loadUserDualDashboardData(session.userId, requestedMode)
    } catch (err) {
        console.error('Error loading Dual-Mode User Dashboard:', err)
    }

    if (!dashboardData) {
        return (
            <div className="card" style={{ padding: '2rem', borderRadius: '16px', textAlign: 'center' }}>
                <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 850 }}>
                    Unable to load dashboard workspace
                </h2>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>
                    Please refresh the page in a moment.
                </p>
            </div>
        )
    }

    return (
        <Suspense fallback={null}>
            <UserDualDashboard data={dashboardData} />
        </Suspense>
    )
}
