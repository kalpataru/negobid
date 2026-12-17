'use client'

import { useState, useEffect } from 'react'

interface ShareWidgetProps {
  title: string
}

export default function ShareWidget({ title }: ShareWidgetProps) {
  const [copied, setCopied] = useState(false)
  const [currentUrl, setCurrentUrl] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.href)
    }
  }, [])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy link:', err)
    }
  }

  const shareHeadline = `Check out this listing on MyAdsIndia: ${title}`
  const shareText = `${shareHeadline} - ${currentUrl}`

  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(shareHeadline)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
  }

  const btnBaseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.45rem 0.85rem',
    color: 'white',
    fontWeight: 650,
    fontSize: '0.82rem',
    borderRadius: 'var(--radius-sm)',
    textDecoration: 'none',
    transition: 'transform var(--ease-fast)',
  }

  return (
    <div
      className="ad-share-widget"
      style={{
        marginTop: '1rem',
        padding: 'clamp(0.75rem, 2vw, 1.1rem)',
        background: 'hsl(var(--bg-surface))',
        border: '1.5px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-xs)',
      }}
    >
      <h4
        className="ad-share-heading"
        style={{
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: '0.55rem',
          fontWeight: 700,
        }}
      >
        Share Listing
      </h4>
      <div className="ad-share-buttons" style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {/* WhatsApp */}
        <a
          href={shareLinks.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...btnBaseStyle, background: '#25D366' }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
          }}
        >
          💬 WhatsApp
        </a>

        {/* Telegram */}
        <a
          href={shareLinks.telegram}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...btnBaseStyle, background: '#229ED9' }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M21.94 2.64a1.25 1.25 0 0 0-1.33-.22L2.37 9.75a1.22 1.22 0 0 0 .08 2.29l4.64 1.54 1.8 5.56a1.1 1.1 0 0 0 1.85.42l2.63-2.55 4.95 3.65a1.26 1.26 0 0 0 1.98-.77l2.24-15.96a1.25 1.25 0 0 0-.6-1.29ZM9.1 13.06l8.93-5.6-6.98 6.86-.27 3.03-1.68-4.29Z" />
          </svg>
          <span>Telegram</span>
        </a>

        {/* LinkedIn */}
        <a
          href={shareLinks.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...btnBaseStyle, background: '#0A66C2' }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19ZM8.34 17.34V10.67H6.11V17.34H8.34ZM7.23 9.73A1.29 1.29 0 1 0 7.23 7.15A1.29 1.29 0 0 0 7.23 9.73ZM17.89 17.34V13.68C17.89 11.72 16.84 10.5 15.16 10.5C13.99 10.5 13.41 11.15 13.11 11.61V10.67H10.95C10.98 11.27 10.95 17.34 10.95 17.34H13.18V13.62C13.18 13.42 13.2 13.22 13.27 13.08C13.43 12.68 13.8 12.27 14.42 12.27C15.22 12.27 15.66 12.88 15.66 13.78V17.34H17.89Z" />
          </svg>
          <span>LinkedIn</span>
        </a>

        {/* Twitter / X */}
        <a
          href={shareLinks.twitter}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...btnBaseStyle, background: '#000000' }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
          }}
        >
          𝕏 Twitter
        </a>

        {/* Facebook */}
        <a
          href={shareLinks.facebook}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...btnBaseStyle, background: '#1877F2' }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
          }}
        >
          👥 Facebook
        </a>

        {/* Copy Link Button */}
        <button
          type="button"
          onClick={handleCopy}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.45rem 0.85rem',
            background: 'hsl(var(--bg-surface))',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            fontWeight: 650,
            fontSize: '0.82rem',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
            position: 'relative',
            transition: 'all var(--ease-fast)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'hsl(var(--bg-card))'
            e.currentTarget.style.borderColor = 'hsl(var(--primary))'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'hsl(var(--bg-surface))'
            e.currentTarget.style.borderColor = 'var(--border)'
          }}
        >
          <span>🔗 Copy Link</span>

          {/* Toast Alert Tooltip */}
          {copied && (
            <span
              style={{
                position: 'absolute',
                top: '-32px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'hsl(var(--primary))',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                boxShadow: 'var(--shadow-sm)',
                animation: 'fadeIn var(--ease-fast) forwards',
              }}
            >
              ✓ Link Copied!
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
