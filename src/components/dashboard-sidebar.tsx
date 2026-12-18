'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useState, useEffect } from 'react'

interface SidebarProps {
    role: string
    userName: string
}

function DashboardSidebarContent({ role, userName }: SidebarProps) {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const currentTab = searchParams?.get('tab')
    const currentMode = searchParams?.get('mode')

    const isAdmin = role === 'ADMIN'
    const isMod = role === 'MODERATOR'
    const isPremium = role === 'PREMIUM'
    const isStaff = isAdmin || isMod

    const isStaffRoute =
        pathname?.startsWith('/dashboard/admin') ||
        pathname?.startsWith('/dashboard/moderator')

    const [activeSection, setActiveSection] = useState<'account' | 'staff'>(
        isStaff && isStaffRoute ? 'staff' : 'account'
    )
    const [isLoggingOut, setIsLoggingOut] = useState(false)

    useEffect(() => {
        if (isStaff) {
            setActiveSection(isStaffRoute ? 'staff' : 'account')
        }
    }, [isStaff, isStaffRoute])

    const handleLogout = async () => {
        if (isLoggingOut) return
        setIsLoggingOut(true)
        try {
            if (typeof document !== 'undefined') {
                document.cookie = 'client_user=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
            }
            await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.timeout(3000),
            })
        } catch {
            // Proceed to redirect even on network hiccup
        } finally {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('auth_state_changed'))
                window.location.href = '/auth/login'
            }
        }
    }

    const isActive = (href: string) => {
        if (href.includes('?mode=')) {
            const [basePath, query] = href.split('?')
            const modeVal = new URLSearchParams(query).get('mode')
            if (pathname !== basePath) return false
            if (modeVal === 'seller' && !currentMode) return true
            return currentMode === modeVal
        }
        if (href.includes('?tab=')) {
            const [basePath, query] = href.split('?')
            const tabVal = new URLSearchParams(query).get('tab')
            if (basePath === '/dashboard/moderator' && tabVal === 'pending' && pathname === '/dashboard/moderator' && !currentTab) {
                return true
            }
            return pathname === basePath && currentTab === tabVal
        }
        if (href === '/dashboard/admin') {
            return pathname === '/dashboard/admin' && !currentTab
        }
        return pathname === href
    }

    // Mobile horizontal ribbon includes direct Seller Hub & Buyer Hub switches
    const mobileNavItems = [
        { href: '/dashboard/user?mode=seller', label: 'Seller Hub', icon: '🏪' },
        { href: '/dashboard/user?mode=buyer', label: 'Buyer Hub', icon: '🎯' },
        { href: '/dashboard/user/bids', label: 'Bids & RFQs', icon: '🔨' },
        { href: '/dashboard/user/ads', label: 'My Listings', icon: '📝' },
        { href: '/dashboard/user/post', label: 'Post RFQ / Biz', icon: '➕' },
        { href: '/dashboard/messages', label: 'Deal Chat', icon: '💬' },
        { href: '/dashboard/user/favorites', label: 'Saved', icon: '❤️' },
        { href: '/dashboard/user/profile', label: 'Settings', icon: '⚙️' },
        { href: '/dashboard/user/trash', label: 'Trash', icon: '🗑️' },
    ]

    const desktopSellerNavItems = [
        { href: '/dashboard/user?mode=seller', label: 'Seller Hub & Analytics', icon: '🏪' },
        { href: '/dashboard/user?mode=buyer', label: 'Buyer Hub & Analytics', icon: '🎯' },
        { href: '/dashboard/user/bids', label: 'Bids & RFQ Center', icon: '🔨' },
        { href: '/dashboard/user/ads', label: 'My Products & RFQs', icon: '📝' },
        { href: '/dashboard/messages', label: 'Deal Negotiations', icon: '💬' },
        { href: '/dashboard/user/favorites', label: 'Saved Suppliers & Deals', icon: '❤️' },
        { href: '/dashboard/user/profile', label: 'Business & GST Profile', icon: '⚙️' },
        { href: '/dashboard/user/trash', label: 'Trash Can', icon: '🗑️' },
    ]

    const modItems = isStaff
        ? [
              { href: '/dashboard/moderator?tab=pending', label: 'Pending Approvals', icon: '📥' },
              { href: '/dashboard/moderator?tab=all', label: 'Manage All Ads', icon: '📋' },
              { href: '/dashboard/moderator?tab=duplicates', label: 'Duplicate Ads', icon: '🔍' },
              { href: '/dashboard/moderator?tab=reports', label: 'Flagged Reports', icon: '🚩' },
          ]
        : []

    const adminItems = isAdmin
        ? [
              { href: '/dashboard/admin', label: 'Analytics Overview', icon: '📈' },
              { href: '/dashboard/admin?tab=growth', label: 'Business Growth & BI', icon: '💼' },
              { href: '/dashboard/admin/users', label: 'Users & Seller Ads', icon: '👥' },
              { href: '/dashboard/admin/categories', label: 'Categories & Cities', icon: '🏷️' },
              { href: '/dashboard/admin/images', label: 'Category Images & AI', icon: '🖼️' },
              { href: '/dashboard/admin?tab=seo', label: 'SEO & Indexing', icon: '🚀' },
              { href: '/dashboard/admin?tab=code', label: 'Header & Footer Code', icon: '💻' },
              { href: '/dashboard/admin?tab=messages', label: 'Contact Inquiries', icon: '📩' },
              { href: '/dashboard/admin?tab=audit', label: 'Audit Logs', icon: '📜' },
              { href: '/dashboard/admin?tab=settings', label: 'Platform Settings', icon: '⚙️' },
              { href: '/dashboard/admin/trash', label: 'Recovery Vault', icon: '🗄️' },
          ]
        : []

    const staffItems = [...modItems, ...adminItems]
    const activeMobileItems = isStaff && activeSection === 'staff' ? staffItems : mobileNavItems
    const isOnPostPage = pathname === '/dashboard/user/post'

    return (
        <>
            {/* ── Mobile & Tablet Dashboard Navigation Bar (Visible on <= 960px) ── */}
            <div className="mobile-dashboard-nav">
                <div className="mobile-dashboard-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <div
                            style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                background: isAdmin
                                    ? 'linear-gradient(135deg, #f59e0b, #ef4444)'
                                    : isMod
                                      ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                                      : 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))',
                                color: 'white',
                                fontWeight: 900,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.78rem',
                                flexShrink: 0,
                            }}
                        >
                            {userName ? userName.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 850, fontSize: '0.82rem', color: 'hsl(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {userName || 'My Account'}
                            </div>
                        </div>
                        <span
                            style={{
                                fontSize: '0.62rem',
                                fontWeight: 800,
                                padding: '0.08rem 0.42rem',
                                borderRadius: '999px',
                                background: isAdmin ? 'hsl(35 95% 50% / 0.16)' : 'hsl(var(--primary) / 0.12)',
                                color: isAdmin ? 'hsl(30 95% 38%)' : 'hsl(var(--primary))',
                                flexShrink: 0,
                            }}
                        >
                            {isAdmin ? '👑 Admin' : isMod ? '🛡️ Mod' : isPremium ? '💎 Pro' : 'Sell & Buy'}
                        </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                        {isStaff && (
                            <div className="mobile-dash-mode-toggle" role="tablist" aria-label="Dashboard Section Switcher">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeSection === 'account'}
                                    onClick={() => setActiveSection('account')}
                                    className={`mobile-dash-mode-btn ${activeSection === 'account' ? 'active' : ''}`}
                                >
                                    👤 My Hubs
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeSection === 'staff'}
                                    onClick={() => setActiveSection('staff')}
                                    className={`mobile-dash-mode-btn ${activeSection === 'staff' ? 'active' : ''}`}
                                >
                                    {isAdmin ? '👑 Admin' : '🛡️ Mod'}
                                </button>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            title="Sign Out"
                            style={{
                                border: '1px solid hsl(var(--danger) / 0.3)',
                                background: 'hsl(var(--danger) / 0.1)',
                                color: 'hsl(var(--danger))',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                padding: '0.26rem 0.55rem',
                                borderRadius: '999px',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {isLoggingOut ? '...' : 'Logout'}
                        </button>
                    </div>
                </div>

                {/* Single-Row Horizontal Swipeable Navigation Ribbon */}
                <div className="mobile-dashboard-pills">
                    {activeMobileItems.map(item => {
                        const active =
                            item.href === '/dashboard/messages'
                                ? pathname?.startsWith('/dashboard/messages')
                                : isActive(item.href)
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`mobile-dash-pill ${active ? 'mobile-dash-pill-active' : ''}`}
                            >
                                <span>{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        )
                    })}
                </div>
            </div>

            {/* ── Architectural Desktop Left Sidebar (Visible on > 960px) ── */}
            <aside className="dashboard-sidebar desktop-sidebar-only">
                <div
                    className="card"
                    style={{
                        padding: '0.82rem',
                        position: 'sticky',
                        top: '4.65rem',
                        borderRadius: '16px',
                        border: '1px solid hsl(var(--border))',
                        boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03), 0 12px 28px -10px rgba(15, 23, 42, 0.06)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.62rem',
                        overflow: 'hidden',
                    }}
                >
                    {/* Subtle Top Accent Bar */}
                    <div
                        aria-hidden="true"
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: '3px',
                            background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
                        }}
                    />

                    {/* User Identity Card */}
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.7rem',
                            padding: '0.55rem 0.65rem',
                            borderRadius: '13px',
                            background: 'hsl(var(--bg-surface) / 0.65)',
                            border: '1px solid hsl(var(--border) / 0.75)',
                        }}
                    >
                        <div
                            style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '11px',
                                background: isAdmin
                                    ? 'linear-gradient(135deg, #f59e0b, #ef4444)'
                                    : isMod
                                      ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                                      : 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))',
                                color: 'white',
                                fontWeight: 900,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.98rem',
                                flexShrink: 0,
                                boxShadow: '0 4px 10px hsl(var(--primary) / 0.25)',
                            }}
                        >
                            {userName ? userName.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                            <p
                                style={{
                                    fontWeight: 850,
                                    fontSize: '0.88rem',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    margin: 0,
                                    color: 'hsl(var(--text-primary))',
                                }}
                            >
                                {userName || 'Seller'}
                            </p>
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    fontSize: '0.67rem',
                                    fontWeight: 750,
                                    color: isAdmin
                                        ? 'hsl(35 95% 42%)'
                                        : isMod
                                          ? '#3b82f6'
                                          : isPremium
                                            ? '#8b5cf6'
                                            : 'hsl(var(--text-secondary))',
                                }}
                            >
                                {!isAdmin && !isMod && !isPremium && (
                                    <span
                                        style={{
                                            width: '6px',
                                            height: '6px',
                                            borderRadius: '50%',
                                            background: '#10b981',
                                            display: 'inline-block',
                                        }}
                                    />
                                )}
                                {isAdmin
                                    ? '👑 Administrator'
                                    : isMod
                                      ? '🛡️ Moderator'
                                      : isPremium
                                        ? '💎 Pro Business'
                                        : 'Seller & Buyer Account'}
                            </span>
                        </div>
                    </div>

                    {/* Dual Quick-Post Actions: Sell Product vs Post Buyer RFQ */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                        <Link
                            href="/dashboard/user/post?type=SELLER_BUSINESS"
                            className="btn btn-primary btn-sm"
                            style={{
                                justifyContent: 'center',
                                padding: '0.52rem 0.45rem',
                                borderRadius: '10px',
                                fontWeight: 850,
                                fontSize: '0.75rem',
                                boxShadow: isOnPostPage
                                    ? '0 0 0 2px hsl(var(--primary) / 0.22)'
                                    : '0 4px 12px hsl(var(--primary) / 0.22)',
                            }}
                        >
                            + Sell Product
                        </Link>
                        <Link
                            href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                            className="btn btn-secondary btn-sm"
                            style={{
                                justifyContent: 'center',
                                padding: '0.52rem 0.45rem',
                                borderRadius: '10px',
                                fontWeight: 850,
                                fontSize: '0.75rem',
                                background: 'hsl(220 85% 50% / 0.08)',
                                borderColor: 'hsl(220 85% 50% / 0.3)',
                                color: 'hsl(var(--secondary))',
                            }}
                        >
                            + Buyer RFQ
                        </Link>
                    </div>

                    {/* Desktop Mode Switcher for Staff/Admin */}
                    {isStaff && (
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: '0.25rem',
                                padding: '0.22rem',
                                background: 'hsl(var(--bg-surface))',
                                borderRadius: '11px',
                                border: '1px solid hsl(var(--border))',
                            }}
                            role="tablist"
                            aria-label="Desktop Dashboard Mode"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeSection === 'account'}
                                onClick={() => setActiveSection('account')}
                                style={{
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '0.36rem 0.5rem',
                                    fontSize: '0.73rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    background: activeSection === 'account' ? 'hsl(var(--bg-card))' : 'transparent',
                                    color: activeSection === 'account' ? 'hsl(var(--primary))' : 'hsl(var(--text-secondary))',
                                    boxShadow: activeSection === 'account' ? 'var(--shadow-xs)' : 'none',
                                    transition: 'all 0.15s ease',
                                }}
                            >
                                👤 Seller
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeSection === 'staff'}
                                onClick={() => setActiveSection('staff')}
                                style={{
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '0.36rem 0.5rem',
                                    fontSize: '0.73rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    background: activeSection === 'staff' ? 'hsl(var(--bg-card))' : 'transparent',
                                    color: activeSection === 'staff' ? 'hsl(var(--primary))' : 'hsl(var(--text-secondary))',
                                    boxShadow: activeSection === 'staff' ? 'var(--shadow-xs)' : 'none',
                                    transition: 'all 0.15s ease',
                                }}
                            >
                                {isAdmin ? '👑 Admin' : '🛡️ Mod'}
                            </button>
                        </div>
                    )}

                    {/* Seller Center Navigation Links */}
                    {(!isStaff || activeSection === 'account') && (
                        <div>
                            <h3
                                style={{
                                    fontSize: '0.65rem',
                                    color: 'var(--muted)',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.07em',
                                    fontWeight: 800,
                                    margin: '0 0 0.3rem 0.4rem',
                                }}
                            >
                                Workspace (Sell &amp; Buy)
                            </h3>
                            <nav className="sidebar-nav" style={{ marginTop: 0 }}>
                                {desktopSellerNavItems.map(item => {
                                    const active =
                                        item.href === '/dashboard/messages'
                                            ? pathname?.startsWith('/dashboard/messages')
                                            : isActive(item.href)
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`sidebar-link ${active ? 'sidebar-link-active' : ''}`}
                                        >
                                            <span className="sidebar-link-icon">{item.icon}</span>
                                            <span>{item.label}</span>
                                        </Link>
                                    )
                                })}
                            </nav>
                        </div>
                    )}

                    {/* Staff / Admin Navigation Links */}
                    {isStaff && activeSection === 'staff' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                            <div>
                                <h3
                                    style={{
                                        fontSize: '0.65rem',
                                        color: 'var(--muted)',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.07em',
                                        fontWeight: 800,
                                        margin: '0 0 0.3rem 0.4rem',
                                    }}
                                >
                                    Moderation
                                </h3>
                                <nav className="sidebar-nav" style={{ marginTop: 0 }}>
                                    {modItems.map(item => (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`sidebar-link ${isActive(item.href) ? 'sidebar-link-active' : ''}`}
                                        >
                                            <span className="sidebar-link-icon">{item.icon}</span>
                                            <span>{item.label}</span>
                                        </Link>
                                    ))}
                                </nav>
                            </div>

                            {isAdmin && (
                                <div>
                                    <h3
                                        style={{
                                            fontSize: '0.65rem',
                                            color: 'var(--muted)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.07em',
                                            fontWeight: 800,
                                            margin: '0 0 0.3rem 0.4rem',
                                        }}
                                    >
                                        Administration
                                    </h3>
                                    <nav className="sidebar-nav" style={{ marginTop: 0 }}>
                                        {adminItems.map(item => (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                className={`sidebar-link ${isActive(item.href) ? 'sidebar-link-active' : ''}`}
                                            >
                                                <span className="sidebar-link-icon">{item.icon}</span>
                                                <span>{item.label}</span>
                                            </Link>
                                        ))}
                                    </nav>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Subtle Pro Upgrade Callout for Free Sellers */}
                    {!isStaff && !isPremium && (
                        <Link
                            href="/pricing"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.2rem',
                                padding: '0.68rem 0.8rem',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, hsl(var(--primary) / 0.1) 0%, hsl(var(--accent) / 0.08) 100%)',
                                border: '1px solid hsl(var(--primary) / 0.24)',
                                textDecoration: 'none',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                                <span>💎 Upgrade Plan</span>
                                <span style={{ color: 'hsl(var(--primary))' }}>From ₹149/mo &rarr;</span>
                            </div>
                            <span style={{ fontSize: '0.68rem', color: 'var(--muted)', lineHeight: 1.35 }}>
                                Up to 50 ads/mo, 10 photos &amp; free boosts
                            </span>
                        </Link>
                    )}

                    {/* Compact Footer Shortcuts + Sign Out */}
                    <div
                        style={{
                            paddingTop: '0.65rem',
                            borderTop: '1px solid hsl(var(--border))',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.5rem',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.35rem',
                                fontSize: '0.73rem',
                                fontWeight: 700,
                                color: 'var(--muted)',
                                padding: '0 0.15rem',
                            }}
                        >
                            <Link href="/ads" style={{ color: 'hsl(var(--text-secondary))', textDecoration: 'none' }}>
                                🌐 Browse Ads
                            </Link>
                            <span>•</span>
                            <Link href="/safety" style={{ color: 'hsl(var(--text-secondary))', textDecoration: 'none' }}>
                                🛡️ Safety
                            </Link>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            style={{
                                width: '100%',
                                padding: '0.46rem 0.75rem',
                                borderRadius: '10px',
                                border: '1px solid hsl(var(--danger) / 0.25)',
                                background: 'hsl(var(--danger) / 0.06)',
                                color: 'hsl(var(--danger))',
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.4rem',
                                transition: 'all 0.15s ease',
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" x2="9" y1="12" y2="12" />
                            </svg>
                            <span>{isLoggingOut ? 'Signing Out...' : 'Sign Out'}</span>
                        </button>
                    </div>
                </div>
            </aside>
        </>
    )
}

export default function DashboardSidebar(props: SidebarProps) {
    return (
        <Suspense fallback={null}>
            <DashboardSidebarContent {...props} />
        </Suspense>
    )
}
