'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import NavbarClient from '@/components/navbar-client'

export default function Navbar() {
  const pathname = usePathname()
  const [user, setUser] = useState<{ isLoggedIn: boolean; userName: string | null; userRole: string | null }>({
    isLoggedIn: false,
    userName: null,
    userRole: null,
  })

  const syncAuth = useCallback(() => {
    let hasClientUserCookie = false
    if (typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|;\s*)client_user=([^;]*)/)
      if (match && match[1] && match[1].trim() !== '') {
        hasClientUserCookie = true
        try {
          const cookieUser = decodeURIComponent(match[1])
          setUser(prev => ({ ...prev, isLoggedIn: true, userName: cookieUser }))
        } catch {
          // Ignore decode errors
        }
      } else {
        setUser({ isLoggedIn: false, userName: null, userRole: null })
      }
      // Skip unnecessary /api/auth/me HTTP roundtrip for anonymous visitors & search engine crawlers
      // unless they actually hold a client_user cookie or are on a protected / auth route
      const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
      if (!hasClientUserCookie && !currentPath.startsWith('/dashboard') && !currentPath.startsWith('/auth')) {
        return
      }
    }

    fetch('/api/auth/me', { cache: 'no-store', credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser({
            isLoggedIn: true,
            userName: data.user.name,
            userRole: data.user.role || 'USER',
          })
        } else {
          // Always clear stale client_user cookie if server session is absent or expired
          if (typeof document !== 'undefined') {
            document.cookie = 'client_user=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
          }
          setUser({ isLoggedIn: false, userName: null, userRole: null })
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    syncAuth()

    const handleAuthChange = () => syncAuth()
    window.addEventListener('auth_state_changed', handleAuthChange)

    return () => {
      window.removeEventListener('auth_state_changed', handleAuthChange)
    }
  }, [syncAuth])

  return (
    <NavbarClient
      isLoggedIn={user.isLoggedIn}
      userName={user.userName}
      userRole={user.userRole}
    />
  )
}
