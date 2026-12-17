'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useState, useEffect, Suspense } from 'react'

function NavSvgIcon({ name }: { name: 'home' | 'sellers' | 'plus' | 'rfqs' | 'deals' }) {
  switch (name) {
    case 'home':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        </svg>
      )
    case 'sellers':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 8h4M7 12h4M7 16h2M15 8h2M15 12h2" />
        </svg>
      )
    case 'plus':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      )
    case 'rfqs':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      )
    case 'deals':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
  }
}

function MobileBottomNavContent() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [unreadCount, setUnreadCount] = useState(0)

  const isChatActive = pathname?.startsWith('/dashboard/messages') && !!searchParams?.get('id')

  useEffect(() => {
    const handleUnread = (e: any) => {
      if (e.detail && typeof e.detail.count === 'number') {
        setUnreadCount(e.detail.count)
      }
    }
    window.addEventListener('chat_unread_count_updated', handleUnread)
    return () => window.removeEventListener('chat_unread_count_updated', handleUnread)
  }, [])

  if (isChatActive) {
    return null
  }

  const navItems: Array<{
    href: string
    label: string
    icon: 'home' | 'sellers' | 'plus' | 'rfqs' | 'deals'
    isCta?: boolean
    badge?: number
  }> = [
    { href: '/', label: 'Home', icon: 'home' },
    { href: '/businesses', label: 'Sellers', icon: 'sellers' },
    { href: '/post-free-ad', label: 'Post', icon: 'plus', isCta: true },
    { href: '/requirements', label: 'RFQs', icon: 'rfqs' },
    { href: '/dashboard/messages', label: 'Deals', icon: 'deals', badge: unreadCount },
  ]

  return (
    <nav
      aria-label="Mobile Navigation"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 90,
        background: 'hsl(var(--bg-card) / 0.96)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderTop: '1px solid hsl(var(--border))',
        boxShadow: '0 -4px 20px rgba(15, 23, 42, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0.35rem 0.5rem max(0.35rem, env(safe-area-inset-bottom))',
        height: '62px',
      }}
      className="show-only-on-mobile"
    >
      {navItems.map(item => {
        const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href))

        if (item.isCta) {
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label="Post Buyer RFQ or List Seller Product"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                color: '#ffffff',
                background: 'linear-gradient(135deg, #FF6B00 0%, #EA580C 55%, #E11D48 100%)',
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                boxShadow: '0 6px 16px rgba(255, 107, 0, 0.36)',
                transform: 'translateY(-4px)',
                transition: 'transform 0.15s ease',
              }}
              title={item.label}
            >
              <NavSvgIcon name="plus" />
            </Link>
          )
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            rel={item.href.startsWith('/dashboard') ? 'nofollow' : undefined}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--text-muted))',
              fontSize: '0.69rem',
              fontWeight: isActive ? 800 : 600,
              gap: '3px',
              padding: '0.2rem 0.55rem',
              borderRadius: '8px',
              transition: 'color 0.15s ease',
            }}
          >
            <NavSvgIcon name={item.icon} />
            <span>{item.label}</span>
            {item.badge && item.badge > 0 ? (
              <span
                style={{
                  position: 'absolute',
                  top: '-1px',
                  right: '4px',
                  background: 'hsl(var(--danger))',
                  color: 'white',
                  fontSize: '0.6rem',
                  fontWeight: 900,
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        )
      })}
    </nav>
  )
}

export default function MobileBottomNav() {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavContent />
    </Suspense>
  )
}
