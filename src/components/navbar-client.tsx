'use client'

import { useState, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import styles from './navbar.module.css'
import { isSoundEnabled, setSoundEnabled } from '@/lib/sound'
import ThemeToggle from '@/components/theme-toggle'
import Logo from '@/components/logo'
import { CATEGORIES_DATA } from '@/lib/categories-data'

const MORE_CATEGORIES = [
  { name: 'Packaging, Printing & Branding', slug: 'packaging-printing-branding', icon: '📦', sub: 'Boxes, Pouches, Labels & Custom Print' },
  { name: 'Industrial, Machinery & Raw Materials', slug: 'industrial-machinery-raw-materials', icon: '🏭', sub: 'Equipment, Metals, Polymers & Tools' },
  { name: 'Wholesale, Apparel & FMCG', slug: 'wholesale-apparel-fmcg', icon: '🧥', sub: 'Bulk Garments, Textiles & FMCG' },
  { name: 'B2B Services, IT & Agencies', slug: 'b2b-services-it-agencies', icon: '💻', sub: 'Web/App Dev, Marketing, CA & Cargo' },
  { name: 'Commercial Equipment', slug: 'commercial-equipment', icon: '⚙️', sub: 'Kitchen, Retail & Factory Equipment' },
  { name: 'Construction Materials & Tools', slug: 'construction-materials-and-tools', icon: '🧱', sub: 'Cement, Steel, Hardware & Electricals' },
  { name: 'Solar & Energy Equipment', slug: 'solar-and-energy-equipment', icon: '☀️', sub: 'Panels, Inverters & Industrial Power' },
  { name: 'Electronics', slug: 'electronics', icon: '⚡', sub: 'Office IT, Computers & Hardware' },
  { name: 'Agriculture & Farming', slug: 'agriculture-and-farming', icon: '🌾', sub: 'Agro Produce, Seeds & Machinery' },
  { name: 'Business', slug: 'business', icon: '🏪', sub: 'Commercial Setups, Franchises & Trade' },
]

interface NavbarClientProps {
  isLoggedIn: boolean
  userName?: string | null
  userRole?: string | null
}

export default function NavbarClient({ isLoggedIn, userName, userRole }: NavbarClientProps) {
  const [open, setOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState<number>(0)
  const [soundOn, setSoundOn] = useState<boolean>(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const moreRef = useRef<HTMLDivElement | null>(null)
  const pathname = usePathname() || ''

  const isAdmin = userRole === 'ADMIN'
  const isMod = userRole === 'MODERATOR' || isAdmin

  useEffect(() => {
    setOpen(false)
    setMoreOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!moreOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [moreOpen])

  useEffect(() => {
    if (!open) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [open])

  useEffect(() => {
    setSoundOn(isSoundEnabled())

    const handleUnreadCount = (e: any) => {
      if (e.detail && typeof e.detail.count === 'number') {
        setUnreadCount(e.detail.count)
      }
    }

    const handleSoundToggle = (e: any) => {
      if (e.detail && typeof e.detail.enabled === 'boolean') {
        setSoundOn(e.detail.enabled)
      }
    }

    window.addEventListener('chat_unread_count_updated', handleUnreadCount)
    window.addEventListener('chat_sound_toggled', handleSoundToggle)

    return () => {
      window.removeEventListener('chat_unread_count_updated', handleUnreadCount)
      window.removeEventListener('chat_sound_toggled', handleSoundToggle)
    }
  }, [])

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSoundEnabled(next)
  }

  const handleLogout = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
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
    } catch (err) {
      console.warn('Logout notice:', err)
    } finally {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth_state_changed'))
        window.location.href = '/auth/login'
      }
    }
  }

  return (
    <header>
      <nav className={`${styles.nav} glass`} aria-label="Primary Navigation">
        <div className={`${styles.navInner} container`}>
          {/* Logo */}
          <Link href="/" className={styles.logo} onClick={() => setOpen(false)} aria-label="NegoBid Home">
            <Logo size="small" />
          </Link>

          {/* Desktop links — Clean, balanced, emoji-free horizontal row */}
          <div className={styles.desktopLinks}>
            <Link
              href="/businesses"
              className={`${styles.navLink} ${pathname.startsWith('/businesses') ? styles.navLinkActive : ''}`}
            >
              Sellers &amp; Products
            </Link>
            <Link
              href="/requirements"
              className={`${styles.navLink} ${pathname.startsWith('/requirements') ? styles.navLinkActive : ''}`}
            >
              Buyer RFQs
            </Link>
            <Link
              href="/ads"
              className={`${styles.navLink} ${pathname === '/ads' ? styles.navLinkActive : ''}`}
            >
              Marketplace
            </Link>
            <Link
              href="/ads/category/packaging-printing-branding"
              className={`${styles.navLink} ${styles.hideOnCompactLaptop} ${pathname.includes('/packaging-printing-branding') ? styles.navLinkActive : ''}`}
            >
              Packaging
            </Link>
            <Link
              href="/ads/category/industrial-machinery-raw-materials"
              className={`${styles.navLink} ${styles.hideOnCompactLaptop} ${pathname.includes('/industrial-machinery-raw-materials') ? styles.navLinkActive : ''}`}
            >
              Industrial
            </Link>
            {isLoggedIn && (
              <Link
                href="/dashboard/user/bids"
                className={`${styles.navLink} ${pathname.startsWith('/dashboard/user/bids') ? styles.navLinkActive : ''}`}
              >
                My Bids
              </Link>
            )}

            {/* More Categories Dropdown (Includes Mobiles, Bikes, Furniture, Services, Matrimony, etc.) */}
            <div
              ref={moreRef}
              className={styles.moreDropdownWrap}
              onMouseEnter={() => setMoreOpen(true)}
              onMouseLeave={() => setMoreOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMoreOpen(prev => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="true"
                className={`${styles.moreDropdownBtn} ${moreOpen ? styles.moreDropdownBtnOpen : ''}`}
              >
                <span>Categories</span>
                <span className={`${styles.moreChevron} ${moreOpen ? styles.moreChevronOpen : ''}`}>▾</span>
              </button>

              {moreOpen && (
                <div className={styles.morePopover} role="menu" aria-label="More Categories">
                  <div className={styles.morePopoverHeader}>
                    <span>Explore Popular Categories</span>
                    <span style={{ color: 'hsl(var(--primary))' }}>{CATEGORIES_DATA.length} Categories</span>
                  </div>

                  <div className={styles.moreGrid}>
                    {MORE_CATEGORIES.map(cat => (
                      <Link
                        key={cat.slug}
                        href={`/ads/category/${cat.slug}`}
                        className={styles.moreCatItem}
                        onClick={() => setMoreOpen(false)}
                      >
                        <span className={styles.moreCatIcon}>{cat.icon}</span>
                        <span className={styles.moreCatText}>
                          <span className={styles.moreCatTitle}>{cat.name}</span>
                          <span className={styles.moreCatSub}>{cat.sub}</span>
                        </span>
                      </Link>
                    ))}
                  </div>

                  <div className={styles.morePopoverFooter}>
                    <Link
                      href="/businesses"
                      onClick={() => setMoreOpen(false)}
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        color: 'hsl(var(--primary))',
                        textDecoration: 'none',
                      }}
                    >
                      Search All Sellers &amp; Products &rarr;
                    </Link>
                    <Link
                      href="/post-free-ad"
                      onClick={() => setMoreOpen(false)}
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        padding: '0.28rem 0.65rem',
                        borderRadius: '999px',
                        background: 'hsl(var(--primary) / 0.12)',
                        color: 'hsl(var(--primary))',
                        textDecoration: 'none',
                      }}
                    >
                      + Post RFQ / Product
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/guides"
              className={`${styles.navLink} ${pathname.startsWith('/guides') ? styles.navLinkActive : ''}`}
            >
              Guides
            </Link>

            <Link
              href="/pricing"
              className={`${styles.navLink} ${pathname.startsWith('/pricing') ? styles.navLinkActive : ''}`}
            >
              Pricing
            </Link>
          </div>

          {/* Actions */}
          <div className={styles.actions}>
            <ThemeToggle />

            {isLoggedIn ? (
              <>
                <Link
                  href="/dashboard/messages"
                  rel="nofollow"
                  className={styles.messagesNavBtn}
                  title="Message Inbox"
                  aria-label="Message Inbox"
                >
                  <span style={{ fontSize: '0.95rem', lineHeight: 1 }}>💬</span>
                  <span className={styles.inboxLabel}>Inbox</span>
                  {unreadCount > 0 && (
                    <span className={styles.unreadBadge}>
                      {unreadCount}
                    </span>
                  )}
                </Link>

                {isAdmin ? (
                  <Link href="/dashboard/admin" rel="nofollow" className={`${styles.accountNavBtn} ${styles.desktopOnly}`} title="Admin Panel">
                    <span>👑</span>
                    <span>Admin</span>
                  </Link>
                ) : isMod ? (
                  <Link href="/dashboard/moderator" rel="nofollow" className={`${styles.accountNavBtn} ${styles.desktopOnly}`} title="Moderator Panel">
                    <span>🛡️</span>
                    <span>Mod</span>
                  </Link>
                ) : (
                  <Link href="/dashboard/user" rel="nofollow" className={`${styles.accountNavBtn} ${styles.desktopOnly}`} title="My Account">
                    <span>Account</span>
                  </Link>
                )}

                <Link
                  href="/dashboard/user/post"
                  rel="nofollow"
                  className={`${styles.navPostBtn} ${styles.navPostBtnHighlight}`}
                  title="List Products or Post a Buyer Requirement"
                >
                  <span className={styles.postBtnPlus} aria-hidden="true">+</span>
                  <span>Post </span>
                  <span className={styles.hideOnMobile}>Free</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className={`${styles.logoutNavBtn} ${styles.desktopOnly}`}
                  title="Sign Out"
                >
                  {isLoggingOut ? '...' : 'Logout'}
                </button>
              </>
            ) : (
              <>
                <Link href="/auth/login" className={`btn btn-secondary btn-sm ${styles.authLoginBtn}`}>
                  Sign In
                </Link>
                <Link href="/auth/signup" className={`btn btn-outline btn-sm ${styles.authSignupBtn} ${styles.hideOnCompactLaptop}`}>
                  Sign Up
                </Link>
                <Link
                  href="/post-free-ad"
                  className={`${styles.navPostBtn} ${styles.navPostBtnHighlight}`}
                  title="Post a Buyer Requirement or List Your Business & Products Free"
                >
                  <span className={styles.postBtnPlus} aria-hidden="true">+</span>
                  <span>Post </span>
                  <span className={styles.hideOnMobile}>Free</span>
                </Link>
              </>
            )}

            {/* Hamburger */}
            <button
              type="button"
              className={styles.hamburger}
              onClick={() => setOpen(v => !v)}
              aria-label="Toggle menu"
              aria-expanded={open}
            >
              <span className={`${styles.hamburgerLine} ${open ? styles.line1Open : ''}`} />
              <span className={`${styles.hamburgerLine} ${open ? styles.line2Open : ''}`} />
              <span className={`${styles.hamburgerLine} ${open ? styles.line3Open : ''}`} />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer rendered OUTSIDE <nav> so backdrop-filter never clips or traps fixed positioning */}
      {open && (
        <>
          <div className={styles.drawerBackdrop} onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Menu"
            onClick={() => setOpen(false)}
          >
            {!isLoggedIn ? (
              <div className={styles.drawerAuthBox}>
                <Link href="/auth/login" className={styles.drawerSignInBtn}>
                  Sign In
                </Link>
                <Link href="/auth/signup" className={styles.drawerSignUpBtn}>
                  Sign Up Free
                </Link>
              </div>
            ) : (
              <>
                <div className={styles.drawerUserHeader}>
                  <div className={styles.drawerUserAvatar}>
                    {userName ? userName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className={styles.drawerUserName}>{userName || 'My Account'}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                      {isAdmin ? 'Admin Account' : isMod ? 'Moderator Account' : userRole === 'PREMIUM' ? 'Premium Member' : 'Member Account'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    style={{
                      border: '1px solid hsl(var(--danger) / 0.3)',
                      background: 'hsl(var(--danger) / 0.1)',
                      color: 'hsl(var(--danger))',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      padding: '0.32rem 0.65rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    {isLoggingOut ? '...' : 'Logout'}
                  </button>
                </div>

                {/* Admin & Moderator Panel Links (Default First for Staff) */}
                {isMod && (
                  <>
                    <div className={styles.drawerSectionTitle}>
                      {isAdmin ? 'Admin & Moderation Panel' : 'Moderation Panel'}
                    </div>
                    <div className={styles.drawerQuickGrid}>
                      {isAdmin && (
                        <>
                          <Link href="/dashboard/admin" rel="nofollow" className={styles.drawerQuickLink}>
                            <span>📈</span>
                            <span>Admin Panel</span>
                          </Link>
                          <Link href="/dashboard/admin?tab=code" rel="nofollow" className={styles.drawerQuickLink}>
                            <span>💻</span>
                            <span>Header/Footer</span>
                          </Link>
                          <Link href="/dashboard/admin/users" rel="nofollow" className={styles.drawerQuickLink}>
                            <span>👥</span>
                            <span>Users</span>
                          </Link>
                          <Link href="/dashboard/admin/categories" rel="nofollow" className={styles.drawerQuickLink}>
                            <span>🏷️</span>
                            <span>Categories</span>
                          </Link>
                          <Link href="/dashboard/admin?tab=settings" rel="nofollow" className={styles.drawerQuickLink}>
                            <span>⚙️</span>
                            <span>Admin Settings</span>
                          </Link>
                        </>
                      )}
                      <Link href="/dashboard/moderator?tab=all" rel="nofollow" className={styles.drawerQuickLink}>
                        <span>📋</span>
                        <span>Manage All Ads</span>
                      </Link>
                      <Link href="/dashboard/moderator?tab=pending" rel="nofollow" className={styles.drawerQuickLink}>
                        <span>🛡️</span>
                        <span>Approvals</span>
                      </Link>
                    </div>
                  </>
                )}

                {/* User / Seller Workspace Links */}
                <div className={styles.drawerSectionTitle}>{isAdmin ? 'Seller Workspace' : 'My Account'}</div>
                <div className={styles.drawerQuickGrid}>
                  <Link href="/dashboard/user" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>📊</span>
                    <span>Overview</span>
                  </Link>
                  <Link href="/dashboard/user/ads" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>📝</span>
                    <span>My Listings</span>
                  </Link>
                  <Link href="/dashboard/user/bids" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>🔨</span>
                    <span>My Bids &amp; RFQs</span>
                  </Link>
                  <Link href="/dashboard/messages" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>💬</span>
                    <span>Messages {unreadCount > 0 ? `(${unreadCount})` : ''}</span>
                  </Link>
                  <Link href="/dashboard/user/favorites" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>❤️</span>
                    <span>Favorites</span>
                  </Link>
                  <Link href="/dashboard/user/profile" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>⚙️</span>
                    <span>Profile Settings</span>
                  </Link>
                  <Link href="/dashboard/user/trash" rel="nofollow" className={styles.drawerQuickLink}>
                    <span>🗑️</span>
                    <span>My Trash</span>
                  </Link>
                </div>

                <Link href="/dashboard/user/post" rel="nofollow" className={`${styles.drawerLink} ${styles.drawerCta}`}>
                  + List Business / Post RFQ
                </Link>
              </>
            )}

            <div className={styles.drawerDivider} />

            {!isLoggedIn && (
              <>
                <Link href="/dashboard/user/post" rel="nofollow" className={`${styles.drawerLink} ${styles.drawerCta}`}>
                  🚀 + List Business / Post RFQ
                </Link>
                <div className={styles.drawerDivider} />
              </>
            )}

            {/* General Browse Links */}
            <div className={styles.drawerSectionTitle}>Two-Way Deal Marketplace</div>
            <div className={styles.drawerQuickGrid}>
              <Link href="/businesses" className={styles.drawerQuickLink}>
                <span>🏢</span>
                <span>Sellers &amp; Products</span>
              </Link>
              <Link href="/requirements" className={styles.drawerQuickLink}>
                <span>🎯</span>
                <span>Buyer RFQs (Bid)</span>
              </Link>
              <Link href="/dashboard/user/post?type=SELLER_BUSINESS" className={styles.drawerQuickLink}>
                <span>📦</span>
                <span>List Product</span>
              </Link>
              <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" className={styles.drawerQuickLink}>
                <span>🔨</span>
                <span>Post Requirement</span>
              </Link>
              <Link href="/ads/category/packaging-printing-branding" className={styles.drawerQuickLink}>
                <span>📦</span>
                <span>Packaging &amp; Print</span>
              </Link>
              <Link href="/ads/category/industrial-machinery-raw-materials" className={styles.drawerQuickLink}>
                <span>🏭</span>
                <span>Industrial &amp; Metals</span>
              </Link>
              <Link href="/ads/category/wholesale-apparel-fmcg" className={styles.drawerQuickLink}>
                <span>🧥</span>
                <span>Wholesale &amp; FMCG</span>
              </Link>
              <Link href="/ads/category/b2b-services-it-agencies" className={styles.drawerQuickLink}>
                <span>💻</span>
                <span>IT &amp; B2B Agencies</span>
              </Link>
              <Link href="/ads/category/commercial-equipment" className={styles.drawerQuickLink}>
                <span>⚙️</span>
                <span>Commercial Equip.</span>
              </Link>
              <Link href="/ads/category/construction-materials-and-tools" className={styles.drawerQuickLink}>
                <span>🧱</span>
                <span>Construction</span>
              </Link>
              <Link href="/ads/category/solar-and-energy-equipment" className={styles.drawerQuickLink}>
                <span>☀️</span>
                <span>Solar &amp; Energy</span>
              </Link>
              <Link href="/ads" className={styles.drawerQuickLink}>
                <span>🔍</span>
                <span>All Categories</span>
              </Link>
            </div>
            <Link href="/pricing" className={styles.drawerLink} style={{ marginTop: '0.2rem', fontWeight: 800 }}>
              <span>💎</span>
              <span>Seller Plans &amp; Pricing</span>
            </Link>

            {isLoggedIn && (
              <>
                <div className={styles.drawerDivider} />
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className={styles.drawerLogoutBtn}
                >
                  <span>{isLoggingOut ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </>
            )}
          </div>
        </>
      )}
    </header>
  )
}
