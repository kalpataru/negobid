import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import AdminQuickNav from '@/components/admin/admin-quick-nav'

export const dynamic = 'force-dynamic'

/**
 * Role-Based Access Control (RBAC) guard + persistent executive quick-nav
 * for all /dashboard/admin/* routes.
 */
export default async function AdminGuardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await getSession().catch(() => null)

    if (!session) {
        redirect('/auth/login?redirect=/dashboard/admin')
    }

    if (session.role !== 'ADMIN') {
        redirect('/dashboard/user')
    }

    let pendingAdsCount = 0
    let trashedAdsCount = 0
    let unreadMessagesCount = 0

    try {
        const [pending, trashed, unreadMsgs] = await Promise.all([
            prisma.ad.count({ where: { status: 'PENDING' } }),
            prisma.ad.count({ where: { status: 'TRASHED' } }),
            prisma.contactMessage.count({ where: { read: false } }),
        ])
        pendingAdsCount = pending
        trashedAdsCount = trashed
        unreadMessagesCount = unreadMsgs
    } catch {
        // Non-blocking badge fetch
    }

    return (
        <div className="admin-layout-shell">
            <AdminQuickNav
                pendingAdsCount={pendingAdsCount}
                trashedAdsCount={trashedAdsCount}
                unreadMessagesCount={unreadMessagesCount}
            />
            {children}
        </div>
    )
}
