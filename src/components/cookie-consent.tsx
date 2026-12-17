'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

export default function CookieConsent() {
  const [visible, setVisible] = useState(false)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    try {
      const consent = localStorage.getItem('cookie_consent')
      if (!consent) {
        setVisible(true)
      }
    } catch (e) {
      setVisible(true)
    }

    const handleOpen = () => setVisible(true)
    window.addEventListener('open_cookie_consent', handleOpen)
    return () => window.removeEventListener('open_cookie_consent', handleOpen)
  }, [])

  const handleAcceptAll = () => {
    try {
      localStorage.setItem('cookie_consent', 'accepted')
      localStorage.setItem('cookie_consent_time', new Date().toISOString())
      if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
        ;(window as any).gtag('consent', 'update', {
          ad_storage: 'granted',
          ad_user_data: 'granted',
          ad_personalization: 'granted',
          analytics_storage: 'granted',
        })
      }
      window.dispatchEvent(new CustomEvent('cookie_consent_updated', { detail: { consent: 'accepted' } }))
    } catch (e) {}
    setVisible(false)
  }

  const handleRejectNonEssential = () => {
    try {
      localStorage.setItem('cookie_consent', 'essential')
      localStorage.setItem('cookie_consent_time', new Date().toISOString())
      if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
        ;(window as any).gtag('consent', 'update', {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'denied',
        })
      }
      window.dispatchEvent(new CustomEvent('cookie_consent_updated', { detail: { consent: 'essential' } }))
    } catch (e) {}
    setVisible(false)
  }

  if (!visible) return null

  return (
    <aside
      id="cookie-consent-banner"
      role="region"
      aria-label="Cookie Consent Banner"
      data-nosnippet="true"
      style={{
        position: 'fixed',
        bottom: '1rem',
        right: '1rem',
        left: 'auto',
        width: 'calc(100vw - 2rem)',
        maxWidth: '410px',
        zIndex: 999999,
        background: 'hsl(var(--bg-card, 0 0% 100%))',
        color: 'hsl(var(--text-primary, 222 47% 11%))',
        border: '1.5px solid hsl(var(--border, 214 32% 91%))',
        borderRadius: '16px',
        padding: '1rem 1.15rem',
        boxShadow: '0 20px 45px -10px rgba(0, 0, 0, 0.24), 0 0 0 1px rgba(0, 0, 0, 0.05)',
        backdropFilter: 'blur(16px)',
        animation: 'slideUpCookie 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
        <div
          style={{
            fontSize: '1.75rem',
            lineHeight: 1,
            flexShrink: 0,
            padding: '0.4rem',
            background: 'hsl(var(--primary, 25 95% 53%) / 0.12)',
            borderRadius: '12px',
          }}
          aria-hidden="true"
        >
          🍪
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, letterSpacing: '-0.01em' }}>
              Cookie Consent &amp; Privacy Preferences
            </h3>
          </div>
          <p
            style={{
              margin: '0 0 0.75rem 0',
              fontSize: '0.82rem',
              lineHeight: 1.55,
              color: 'hsl(var(--text-secondary, 215 16% 47%))',
            }}
          >
            NegoBid uses essential cookies for secure login, session protection, and Razorpay checkout security, plus optional analytics and advertising cookies (including Google AdSense under Google Consent Mode v2) to measure traffic and show relevant ads. Read our{' '}
            <Link
              href="/cookie-policy"
              style={{
                color: 'hsl(var(--primary, 25 95% 53%))',
                fontWeight: 700,
                textDecoration: 'underline',
              }}
            >
              Cookie Policy
            </Link>{' '}
            and{' '}
            <Link
              href="/privacy"
              style={{
                color: 'hsl(var(--primary, 25 95% 53%))',
                fontWeight: 700,
                textDecoration: 'underline',
              }}
            >
              Privacy Policy
            </Link>
            .
          </p>

          {showDetails && (
            <div
              style={{
                background: 'hsl(var(--bg-surface, 210 20% 98%))',
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid hsl(var(--border, 214 32% 91%))',
                marginBottom: '0.75rem',
                fontSize: '0.76rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
              }}
            >
              <div>
                <strong>🔒 Necessary &amp; Payment Security:</strong> Required for account login, CSRF protection, and secure Razorpay payment verification when purchasing optional boosts/plans. (Always Active)
              </div>
              <div>
                <strong>📊 Analytics (GA4 &amp; Cloudflare):</strong> Aggregated anonymous metrics to measure page speed, search trends, and platform reliability.
              </div>
              <div>
                <strong>🎯 Advertising (Google AdSense):</strong> Non-personalized or personalized display ads governed by your Google Consent Mode v2 choice.
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              id="accept-cookies"
              onClick={handleAcceptAll}
              style={{
                background: 'linear-gradient(135deg, hsl(25 95% 53%), hsl(15 90% 50%))',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '0.5rem 1.15rem',
                fontSize: '0.82rem',
                fontWeight: 750,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(255, 107, 0, 0.3)',
                transition: 'transform 0.15s ease, filter 0.15s ease',
              }}
            >
              Accept All Cookies
            </button>
            <button
              type="button"
              id="reject-cookies"
              onClick={handleRejectNonEssential}
              style={{
                background: 'transparent',
                color: 'hsl(var(--text-secondary, 215 16% 47%))',
                border: '1px solid hsl(var(--border, 214 32% 91%))',
                borderRadius: '8px',
                padding: '0.5rem 0.95rem',
                fontSize: '0.82rem',
                fontWeight: 650,
                cursor: 'pointer',
                transition: 'background 0.15s ease',
              }}
            >
              Essential Only
            </button>
            <button
              type="button"
              id="cookie-settings"
              onClick={() => setShowDetails(prev => !prev)}
              style={{
                background: 'none',
                border: 'none',
                color: 'hsl(var(--text-muted, 215 16% 47%))',
                fontSize: '0.78rem',
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: '0.25rem 0.5rem',
              }}
            >
              {showDetails ? 'Hide Details' : 'Cookie Details'}
            </button>
          </div>
        </div>
      </div>
      <style jsx global>{`
        @keyframes slideUpCookie {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </aside>
  )
}
