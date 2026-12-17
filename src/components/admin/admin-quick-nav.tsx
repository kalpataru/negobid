'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function AdminQuickNavInner({
    pendingAdsCount = 0,
    trashedAdsCount = 0,
    unreadMessagesCount = 0,
}: {
    pendingAdsCount?: number
    trashedAdsCount?: number
    unreadMessagesCount?: number
}) {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const currentTab = searchParams?.get('tab')

    const isModeratorRoute = pathname?.startsWith('/dashboard/moderator')
    const isPendingActive = isModeratorRoute && (!currentTab || currentTab === 'pending')
    const isAllAdsActive = isModeratorRoute && Boolean(currentTab && currentTab !== 'pending')

    const items = [
        {
            href: '/dashboard/moderator?tab=pending',
            label: 'Pending Approvals',
            icon: '📥',
            active: isPendingActive,
            badge: pendingAdsCount > 0 ? pendingAdsCount : undefined,
            badgeTone: 'amber' as const,
        },
        {
            href: '/dashboard/admin',
            label: 'Command Center',
            icon: '📊',
            active: pathname === '/dashboard/admin' && currentTab !== 'settings',
            badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
            badgeTone: 'primary' as const,
        },
        {
            href: '/dashboard/moderator?tab=all',
            label: 'All Ads',
            icon: '📋',
            active: isAllAdsActive,
        },
        {
            href: '/dashboard/admin/users',
            label: 'Users & Moderators',
            icon: '👥',
            active: pathname?.startsWith('/dashboard/admin/users'),
        },
        {
            href: '/dashboard/admin?tab=settings',
            label: 'Settings & API Keys',
            icon: '⚙️',
            active: pathname === '/dashboard/admin' && currentTab === 'settings',
        },
        {
            href: '/dashboard/admin/categories',
            label: 'Categories & Geo',
            icon: '🏷️',
            active: pathname?.startsWith('/dashboard/admin/categories'),
        },
        {
            href: '/dashboard/admin/images',
            label: 'Category Images & AI',
            icon: '🖼️',
            active: pathname?.startsWith('/dashboard/admin/images'),
        },
        {
            href: '/dashboard/admin/trash',
            label: 'Recovery Vault',
            icon: '🗄️',
            active: pathname?.startsWith('/dashboard/admin/trash'),
            badge: trashedAdsCount > 0 ? trashedAdsCount : undefined,
            badgeTone: 'danger' as const,
        },
    ]

    return (
        <nav className="admin-quick-nav" aria-label="Admin Section Navigation">
            <div className="admin-quick-nav-brand">
                <span className="admin-quick-nav-dot" />
                <span>Admin Suite</span>
            </div>
            <div className="admin-quick-nav-links">
                {items.map(item => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`admin-quick-nav-link ${item.active ? 'active' : ''}`}
                    >
                        <span>{item.icon}</span>
                        <span>{item.label}</span>
                        {item.badge !== undefined && (
                            <span className={`admin-quick-nav-badge tone-${item.badgeTone}`}>
                                {item.badge}
                            </span>
                        )}
                    </Link>
                ))}
            </div>
        </nav>
    )
}

export default function AdminQuickNav(props: {
    pendingAdsCount?: number
    trashedAdsCount?: number
    unreadMessagesCount?: number
}) {
    return (
        <Suspense fallback={null}>
            <AdminQuickNavInner {...props} />
        </Suspense>
    )
}
