'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useState, useEffect, Suspense } from 'react'

function MobileBottomNavContent() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [unreadCount, setUnreadCount] = useState(0)

  // When inside an active 1-on-1 chat conversation on mobile, hide the bottom navigation bar
  // so the message input and send button sit at the bottom without any obstruction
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

  const navItems = [
    { href: '/', label: 'Home', icon: '🏠' },
    { href: '/businesses', label: 'Sellers', icon: '🏢' },
    { href: '/dashboard/user/post', label: 'Post', icon: '➕', isCta: true },
    { href: '/requirements', label: 'RFQs', icon: '🎯' },
    { href: '/dashboard/messages', label: 'Deals', icon: '💬', badge: unreadCount },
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
        background: 'hsl(var(--bg-card) / 0.95)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderTop: '1px solid hsl(var(--border))',
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0.4rem 0.5rem max(0.4rem, env(safe-area-inset-bottom))',
        height: '62px'
      }}
      className="show-only-on-mobile"
    >
      {navItems.map((item) => {
        const isActive =
          item.href === '/dashboard'
            ? pathname?.startsWith('/dashboard') &&
              !pathname.startsWith('/dashboard/user/post') &&
              !pathname.startsWith('/dashboard/messages')
            : pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))

        if (item.isCta) {
          return (
            <Link
              key={item.href}
              href={item.href}
              rel={item.href.startsWith('/dashboard') ? 'nofollow' : undefined}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                color: 'white',
                background: 'linear-gradient(135deg, hsl(25 95% 53%), hsl(340 80% 55%))',
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                boxShadow: '0 4px 14px hsl(25 95% 53% / 0.4)',
                transform: 'translateY(-8px)',
                transition: 'transform 0.15s ease'
              }}
              title={item.label}
            >
              <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>{item.icon}</span>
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
              fontSize: '0.7rem',
              fontWeight: isActive ? 800 : 600,
              gap: '2px',
              padding: '0.2rem 0.6rem',
              borderRadius: '8px',
              transition: 'color 0.15s ease'
            }}
          >
            <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>{item.icon}</span>
            <span>{item.label}</span>
            {item.badge && item.badge > 0 ? (
              <span
                style={{
                  position: 'absolute',
                  top: '0px',
                  right: '6px',
                  background: 'hsl(var(--danger))',
                  color: 'white',
                  fontSize: '0.62rem',
                  fontWeight: 900,
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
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
