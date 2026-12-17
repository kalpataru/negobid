import type { Metadata } from 'next'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import DashboardSidebar from '@/components/dashboard-sidebar'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
    title: 'Dashboard',
    description: 'Manage your MyAdsIndia marketplace listings, inquiries, favorites, and profile settings.',
    robots: {
        index: false,
        follow: false,
    }
}

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    let session = null
    try {
        session = await getSession()
    } catch (e) {
        console.error('Error fetching session in DashboardLayout:', e)
    }

    if (!session) redirect('/auth/login')

    let userRole = session.role || 'USER'
    let userName = session.name || ''

    // Only hit the database if session.name is missing (e.g. legacy session cookie)
    if (!userName) {
        try {
            const user = await prisma.user.findUnique({
                where: { id: session.userId },
                select: { name: true, role: true }
            })

            if (user) {
                userRole = user.role || userRole
                userName = user.name || 'User'
            }
        } catch (err) {
            console.error('Error fetching user profile in DashboardLayout:', err)
            userName = 'User'
        }
    }

    return (
        <div className="dashboard-container">
            {/* Sidebar */}
            <DashboardSidebar
                role={userRole}
                userName={userName}
            />

            {/* Main Content */}
            <main style={{ minWidth: 0, width: '100%' }}>
                {children}
            </main>
        </div>
    )
}
