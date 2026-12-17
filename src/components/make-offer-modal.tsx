'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { makeOffer } from '@/app/actions/chat'
import { formatPrice } from '@/lib/formatters'
import { getOptimizedImageUrl } from '@/lib/image-helper'

interface MakeOfferModalProps {
  adId: string
  sellerId: string
  listingPrice: number
  adTitle: string
  isLoggedIn: boolean
  sellerPhone?: string | null
  sellerShowPhone?: boolean
  adSlug?: string | null
  imageUrl?: string | null
  location?: string | null
  variant?: 'sidebar' | 'sticky' | 'compact'
}

export default function MakeOfferModal({
  adId,
  sellerId,
  listingPrice,
  adTitle,
  isLoggedIn,
  sellerPhone,
  sellerShowPhone = true,
  adSlug,
  imageUrl,
  location,
  variant = 'sidebar',
}: MakeOfferModalProps) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'inapp'>('whatsapp')
  const [offerPrice, setOfferPrice] = useState<string>(
    listingPrice && listingPrice > 0 ? String(Math.round(listingPrice * 0.9)) : ''
  )
  const [note, setNote] = useState('')
  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentPath, setCurrentPath] = useState('')

  const hasWhatsApp = Boolean(sellerPhone && sellerShowPhone !== false)
  const cleanPhone = sellerPhone ? sellerPhone.replace(/[^0-9]/g, '') : ''

  // Portal mount check
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentPath(window.location.pathname)
    }
  }, [])

  // Default to in-app tab if no WhatsApp is available
  useEffect(() => {
    if (!hasWhatsApp) {
      setActiveTab('inapp')
    }
  }, [hasWhatsApp])

  // Close on Escape key & Lock Body Scroll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const handleOpen = () => {
    setIsOpen(true)
    setError(null)
    setSubmittedSuccess(false)
    if (hasWhatsApp) {
      setActiveTab('whatsapp')
    } else {
      setActiveTab('inapp')
    }
  }

  const parsedAmount = parseFloat(offerPrice) || 0
  const discountPercent =
    listingPrice > 0 && parsedAmount > 0
      ? Math.round(((listingPrice - parsedAmount) / listingPrice) * 100)
      : 0
  const savings =
    listingPrice > parsedAmount && parsedAmount > 0 ? listingPrice - parsedAmount : 0

  // Calculate smart adjustment step based on price magnitude
  const stepAmount =
    listingPrice >= 25000 ? 1000 : listingPrice >= 5000 ? 500 : listingPrice >= 1000 ? 100 : 50

  const adjustOffer = (delta: number) => {
    const current = parseFloat(offerPrice) || listingPrice || 0
    const next = Math.max(0, current + delta)
    setOfferPrice(String(next))
  }

  const generateWhatsAppUrl = () => {
    const formattedOffer = formatPrice(parsedAmount)
    const discountText = discountPercent > 0 ? ` (${discountPercent}% Off)` : ''
    const msg = `🤝 Counter-Offer for your listing on NegoBid:\n\nProduct/Business: "${adTitle}"\nIndicative Rate: ${formatPrice(
      listingPrice
    )}\nMy Counter-Offer: ${formattedOffer}${discountText}\n${
      note.trim() ? `Note: "${note.trim()}"\n` : ''
    }Listing URL: https://negobid.com/ads/${adSlug || adId}`
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
  }

  const handleWhatsAppSend = () => {
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Please enter a valid counter-offer amount.')
      return
    }
    setError(null)
    window.open(generateWhatsAppUrl(), '_blank', 'noopener,noreferrer')
    setIsOpen(false)
  }

  const handleSubmitInApp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive counter-offer amount.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      if (!isLoggedIn) {
        setError('Please sign in to your account to send an offer.')
        setSubmitting(false)
        return
      }

      // Authenticated In-App Chat Offer
      const res = await makeOffer(adId, sellerId, parsedAmount, note)
      if (res?.error) {
        setError(res.error)
        setSubmitting(false)
        return
      }

      setIsOpen(false)
      if (res?.conversationId) {
        router.push(`/dashboard/messages?id=${res.conversationId}`)
      } else {
        router.push('/dashboard/messages')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <>
      {/* ── Trigger Buttons per Variant ── */}
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleOpen}
          className="btn make-offer-btn-sidebar"
          id="make-offer-btn-sidebar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0.85rem 1.15rem',
            borderRadius: 'var(--radius-md)',
            background:
              'linear-gradient(135deg, hsl(var(--primary) / 0.12) 0%, hsl(var(--accent) / 0.08) 100%)',
            border: '1.5px solid hsl(var(--primary) / 0.45)',
            color: 'hsl(var(--text-primary))',
            fontWeight: 800,
            fontSize: '0.94rem',
            cursor: 'pointer',
            transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            boxShadow: '0 3px 12px hsl(var(--primary) / 0.12)',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span style={{ fontSize: '1.3rem', lineHeight: 1 }}>🤝</span>
            <div>
              <div style={{ lineHeight: 1.25, fontWeight: 850 }}>Make an Offer</div>
              <div
                style={{
                  fontSize: '0.72rem',
                  color: 'hsl(var(--primary))',
                  fontWeight: 750,
                  marginTop: '0.1rem',
                }}
              >
                Instant Price Negotiation
              </div>
            </div>
          </div>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 850,
              padding: '0.22rem 0.6rem',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
              color: 'white',
              letterSpacing: '0.02em',
              boxShadow: '0 2px 8px hsl(var(--primary) / 0.4)',
              flexShrink: 0,
            }}
          >
            ⚡ Offer
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          className="make-offer-btn-sticky"
          id="make-offer-btn-sticky"
        >
          <span style={{ fontSize: '0.92rem', lineHeight: 1 }}>🤝</span>
          <span>Offer</span>
        </button>
      )}

      {/* ── React Portal to document.body ── */}
      {isOpen && mounted && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="offer-modal-overlay"
              onClick={(e) => {
                if (e.target === e.currentTarget) setIsOpen(false)
              }}
            >
              <div className="offer-modal-box" role="dialog" aria-modal="true">
                {/* Mobile Drag Pill */}
                <div
                  className="show-only-on-mobile"
                  style={{
                    width: '42px',
                    height: '5px',
                    background: 'hsl(var(--border))',
                    borderRadius: '10px',
                    margin: '0.6rem auto 0.2rem',
                    flexShrink: 0,
                  }}
                />

                {/* Modal Header */}
                <div className="offer-modal-header">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '1.18rem',
                          fontWeight: 900,
                          color: 'hsl(var(--text-primary))',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          letterSpacing: '-0.01em',
                        }}
                      >
                        <span>🤝</span> Make a Counter-Offer
                      </h3>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          padding: '0.15rem 0.55rem',
                          borderRadius: '12px',
                          background: 'hsl(var(--primary) / 0.12)',
                          color: 'hsl(var(--primary))',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        Direct Deal
                      </span>
                    </div>

                    {/* Ad Snippet Strip */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.55rem',
                        marginTop: '0.5rem',
                        padding: '0.4rem 0.65rem',
                        background: 'hsl(var(--bg-surface))',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid hsl(var(--border))',
                      }}
                    >
                      {imageUrl ? (
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            position: 'relative',
                            flexShrink: 0,
                            background: 'hsl(var(--bg-card))',
                          }}
                        >
                          <Image
                            src={getOptimizedImageUrl(imageUrl)}
                            alt={adTitle}
                            fill
                            style={{ objectFit: 'cover' }}
                            sizes="36px"
                          />
                        </div>
                      ) : (
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '6px',
                            background: 'hsl(var(--primary) / 0.1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.1rem',
                            flexShrink: 0,
                          }}
                        >
                          📦
                        </div>
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: 750,
                            color: 'hsl(var(--text-primary))',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {adTitle}
                        </div>
                        <div
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--muted)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          {location && <span>📍 {location}</span>}
                          <span>Asking: <strong>{formatPrice(listingPrice)}</strong></span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Close button */}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close dialog"
                    style={{
                      background: 'hsl(var(--bg-surface))',
                      border: '1.5px solid hsl(var(--border))',
                      borderRadius: '50%',
                      width: '32px',
                      height: '32px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.9rem',
                      fontWeight: 750,
                      cursor: 'pointer',
                      color: 'var(--muted)',
                      flexShrink: 0,
                      transition: 'all 0.15s ease',
                      marginTop: '0.1rem',
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Modal Body */}
                <div className="offer-modal-body">
                  {!isLoggedIn ? (
                    /* Sign-In Required Prompt when Guest Clicks Make an Offer */
                    <div style={{ textAlign: 'center', padding: '1.25rem 0.5rem 0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
                      <div
                        style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: '18px',
                          background: 'linear-gradient(135deg, hsl(var(--primary) / 0.14) 0%, hsl(var(--accent) / 0.1) 100%)',
                          border: '1.5px solid hsl(var(--primary) / 0.28)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.75rem',
                        }}
                      >
                        🔐
                      </div>

                      <div>
                        <h4
                          style={{
                            margin: '0 0 0.35rem 0',
                            fontWeight: 900,
                            fontSize: '1.2rem',
                            color: 'hsl(var(--text-primary))',
                            letterSpacing: '-0.02em',
                          }}
                        >
                          Sign In to Send an Offer
                        </h4>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.86rem',
                            color: 'hsl(var(--text-secondary))',
                            lineHeight: 1.55,
                            maxWidth: '360px',
                          }}
                        >
                          Only signed-in members can send price offers to sellers and negotiate safely via real-time chat.
                        </p>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', width: '100%', marginTop: '0.35rem' }}>
                        <Link
                          href={`/auth/login?redirect=${encodeURIComponent(
                            currentPath || `/ads/${adSlug || adId}`
                          )}`}
                          className="btn btn-primary"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            padding: '0.85rem 1.25rem',
                            fontWeight: 850,
                            fontSize: '0.94rem',
                            borderRadius: '12px',
                            textDecoration: 'none',
                          }}
                        >
                          🔑 Sign In to Make Offer &rarr;
                        </Link>

                        <Link
                          href={`/auth/signup?redirect=${encodeURIComponent(
                            currentPath || `/ads/${adSlug || adId}`
                          )}`}
                          className="btn btn-secondary"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            padding: '0.78rem 1.25rem',
                            fontWeight: 750,
                            fontSize: '0.88rem',
                            borderRadius: '12px',
                            textDecoration: 'none',
                          }}
                        >
                          ✨ Create Free Account
                        </Link>

                        <button
                          type="button"
                          onClick={() => setIsOpen(false)}
                          className="btn btn-ghost btn-sm"
                          style={{ fontWeight: 700, color: 'var(--muted)' }}
                        >
                          Maybe Later
                        </button>
                      </div>
                    </div>
                  ) : submittedSuccess ? (
                    /* Confirmation Screen */
                    <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
                      <div
                        style={{
                          fontSize: '3.2rem',
                          marginBottom: '0.75rem',
                          animation: 'typingBounce 1s ease',
                        }}
                      >
                        🎉
                      </div>
                      <h4
                        style={{
                          margin: '0 0 0.4rem 0',
                          fontWeight: 900,
                          fontSize: '1.3rem',
                          color: 'hsl(var(--text-primary))',
                        }}
                      >
                        Counter-Offer Dispatched!
                      </h4>
                      <div
                        style={{
                          padding: '1rem 1.25rem',
                          background: 'hsl(140 70% 45% / 0.12)',
                          borderRadius: 'var(--radius-lg)',
                          margin: '1.15rem 0',
                          border: '1.5px solid hsl(140 70% 45% / 0.3)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.75rem',
                            color: 'var(--muted)',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            marginBottom: '0.2rem',
                          }}
                        >
                          Proposed Counter-Offer
                        </div>
                        <div
                          style={{
                            fontSize: '1.75rem',
                            fontWeight: 950,
                            color: 'hsl(140 70% 36%)',
                          }}
                        >
                          {formatPrice(parsedAmount)}
                        </div>
                        {savings > 0 && (
                          <div
                            style={{
                              fontSize: '0.78rem',
                              color: 'hsl(140 70% 36%)',
                              fontWeight: 800,
                              marginTop: '0.25rem',
                            }}
                          >
                            Save {formatPrice(savings)} ({discountPercent}% Off)
                          </div>
                        )}
                      </div>
                      <p
                        style={{
                          fontSize: '0.88rem',
                          color: 'hsl(var(--text-secondary))',
                          margin: '0 0 1.5rem 0',
                          lineHeight: 1.55,
                        }}
                      >
                        The seller has received your offer notification via email. They will contact you shortly on{' '}
                        <strong>{guestPhone}</strong>.
                      </p>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        {hasWhatsApp && (
                          <button
                            type="button"
                            onClick={handleWhatsAppSend}
                            className="btn"
                            style={{
                              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                              color: 'white',
                              fontWeight: 850,
                              fontSize: '0.92rem',
                              padding: '0.85rem 1.25rem',
                              borderRadius: 'var(--radius-md)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.5rem',
                              boxShadow: '0 4px 14px rgba(37, 211, 102, 0.4)',
                              cursor: 'pointer',
                              border: 'none',
                            }}
                          >
                            <span>💬</span> Also Chat with Seller on WhatsApp
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsOpen(false)}
                          className="btn btn-secondary"
                          style={{ fontWeight: 750, padding: '0.75rem 1rem' }}
                        >
                          Close Window
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Price Comparison & Live Savings Card */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr auto 1fr',
                          alignItems: 'center',
                          padding: '0.85rem 1rem',
                          background: 'hsl(var(--bg-surface))',
                          borderRadius: 'var(--radius-lg)',
                          border: '1.5px solid hsl(var(--border))',
                          gap: '0.5rem',
                          textAlign: 'center',
                        }}
                      >
                        <div style={{ textAlign: 'left' }}>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              color: 'var(--muted)',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              display: 'block',
                            }}
                          >
                            Asking Price
                          </span>
                          <span
                            style={{
                              fontSize: '1.05rem',
                              fontWeight: 800,
                              color: 'hsl(var(--text-secondary))',
                              textDecoration: savings > 0 ? 'line-through' : 'none',
                              opacity: savings > 0 ? 0.75 : 1,
                            }}
                          >
                            {formatPrice(listingPrice)}
                          </span>
                        </div>

                        <div style={{ fontSize: '1.1rem', color: 'var(--muted)' }}>➔</div>

                        <div style={{ textAlign: 'right' }}>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              color: 'hsl(var(--primary))',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              display: 'block',
                            }}
                          >
                            Your Offer
                          </span>
                          <span
                            style={{
                              fontSize: '1.25rem',
                              fontWeight: 950,
                              color: 'hsl(var(--primary))',
                            }}
                          >
                            {parsedAmount > 0 ? formatPrice(parsedAmount) : '—'}
                          </span>
                        </div>
                      </div>

                      {/* Live Savings Alert Banner */}
                      {savings > 0 ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0.45rem 0.85rem',
                            background: 'hsl(140 70% 45% / 0.12)',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid hsl(140 70% 45% / 0.3)',
                            fontSize: '0.8rem',
                            fontWeight: 850,
                            color: 'hsl(140 70% 36%)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span>✨</span>
                            <span>You save {formatPrice(savings)}</span>
                          </div>
                          <span
                            style={{
                              background: 'hsl(140 70% 36%)',
                              color: 'white',
                              padding: '0.12rem 0.45rem',
                              borderRadius: '10px',
                              fontSize: '0.72rem',
                            }}
                          >
                            {discountPercent}% OFF
                          </span>
                        </div>
                      ) : parsedAmount > listingPrice ? (
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: 'hsl(var(--warning))',
                            fontWeight: 800,
                            textAlign: 'center',
                            padding: '0.35rem',
                            background: 'hsl(var(--warning) / 0.1)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          ⚠️ Offer is above asking price
                        </div>
                      ) : null}

                      {/* Quick Discount Presets */}
                      {listingPrice > 0 && (
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginBottom: '0.4rem',
                            }}
                          >
                            <label
                              style={{
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                color: 'hsl(var(--text-secondary))',
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                              }}
                            >
                              Quick Discount Presets
                            </label>
                            <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                              Tap to apply
                            </span>
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(4, 1fr)',
                              gap: '0.4rem',
                            }}
                          >
                            {[
                              { label: '5% Off', factor: 0.95 },
                              { label: '10% Off', factor: 0.9 },
                              { label: '15% Off', factor: 0.85 },
                              { label: '20% Off', factor: 0.8 },
                            ].map((preset, idx) => {
                              const calculated = Math.round(listingPrice * preset.factor)
                              const isSelected = String(calculated) === offerPrice
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setOfferPrice(String(calculated))}
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '0.45rem 0.2rem',
                                    borderRadius: 'var(--radius-md)',
                                    background: isSelected
                                      ? 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))'
                                      : 'hsl(var(--bg-surface))',
                                    color: isSelected ? 'white' : 'hsl(var(--text-primary))',
                                    border: isSelected
                                      ? '1.5px solid hsl(var(--primary))'
                                      : '1.5px solid hsl(var(--border))',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                    boxShadow: isSelected
                                      ? '0 3px 10px hsl(var(--primary) / 0.35)'
                                      : 'var(--shadow-xs)',
                                  }}
                                >
                                  <span style={{ fontSize: '0.78rem', fontWeight: 850 }}>
                                    {preset.label}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: '0.68rem',
                                      opacity: isSelected ? 0.95 : 0.75,
                                      fontWeight: 700,
                                      marginTop: '0.1rem',
                                    }}
                                  >
                                    {formatPrice(calculated)}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* Counter-Offer Numeric Input & Step Adjustment */}
                      <div>
                        <label
                          htmlFor="offerAmountInput"
                          style={{
                            display: 'block',
                            marginBottom: '0.35rem',
                            fontWeight: 850,
                            fontSize: '0.86rem',
                            color: 'hsl(var(--text-primary))',
                          }}
                        >
                          Enter Counter-Offer (₹) *
                        </label>
                        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => adjustOffer(-stepAmount)}
                            title={`Decrease by ₹${stepAmount}`}
                            style={{
                              width: '42px',
                              height: '46px',
                              borderRadius: 'var(--radius-md)',
                              border: '1.5px solid hsl(var(--border))',
                              background: 'hsl(var(--bg-surface))',
                              color: 'hsl(var(--text-primary))',
                              fontSize: '1.2rem',
                              fontWeight: 900,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            −
                          </button>

                          <div style={{ position: 'relative', flex: 1 }}>
                            <span
                              style={{
                                position: 'absolute',
                                left: '1rem',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                fontWeight: 900,
                                fontSize: '1.25rem',
                                color: 'hsl(var(--primary))',
                              }}
                            >
                              ₹
                            </span>
                            <input
                              id="offerAmountInput"
                              type="number"
                              inputMode="numeric"
                              required
                              min={1}
                              step="any"
                              value={offerPrice}
                              onChange={(e) => setOfferPrice(e.target.value)}
                              placeholder="Counter offer amount"
                              style={{
                                width: '100%',
                                height: '46px',
                                padding: '0 1rem 0 2.4rem',
                                fontSize: '1.25rem',
                                fontWeight: 850,
                                borderRadius: 'var(--radius-md)',
                                border: '2px solid hsl(var(--primary) / 0.4)',
                                background: 'hsl(var(--bg-surface))',
                                color: 'hsl(var(--text-primary))',
                                outline: 'none',
                                boxShadow: 'var(--shadow-xs)',
                              }}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => adjustOffer(stepAmount)}
                            title={`Increase by ₹${stepAmount}`}
                            style={{
                              width: '42px',
                              height: '46px',
                              borderRadius: 'var(--radius-md)',
                              border: '1.5px solid hsl(var(--border))',
                              background: 'hsl(var(--bg-surface))',
                              color: 'hsl(var(--text-primary))',
                              fontSize: '1.2rem',
                              fontWeight: 900,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Note to Seller with One-Tap Chips */}
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '0.35rem',
                          }}
                        >
                          <label
                            htmlFor="offerNoteInput"
                            style={{
                              fontWeight: 750,
                              fontSize: '0.8rem',
                              color: 'var(--muted)',
                            }}
                          >
                            Message to Seller (Optional)
                          </label>
                        </div>

                        {/* Quick Note Chips */}
                        <div
                          style={{
                            display: 'flex',
                            gap: '0.35rem',
                            flexWrap: 'wrap',
                            marginBottom: '0.45rem',
                          }}
                        >
                          {[
                            '🚀 Ready for pickup today',
                            '💵 Cash ready in hand',
                            '🤝 Best & final offer',
                          ].map((chip, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setNote(chip)}
                              style={{
                                fontSize: '0.72rem',
                                padding: '0.22rem 0.55rem',
                                borderRadius: '14px',
                                background: note === chip ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--bg-surface))',
                                border: note === chip ? '1px solid hsl(var(--primary))' : '1px solid hsl(var(--border))',
                                color: note === chip ? 'hsl(var(--primary))' : 'hsl(var(--text-secondary))',
                                cursor: 'pointer',
                                fontWeight: 700,
                              }}
                            >
                              {chip}
                            </button>
                          ))}
                        </div>

                        <textarea
                          id="offerNoteInput"
                          rows={2}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="e.g. Ready for immediate cash deal. Can collect anytime today."
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            fontSize: '0.86rem',
                            borderRadius: 'var(--radius-md)',
                            border: '1.5px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-surface))',
                            color: 'hsl(var(--text-primary))',
                            resize: 'none',
                          }}
                        />
                      </div>

                      {/* Channel Switcher */}
                      {hasWhatsApp && (
                        <div>
                          <label
                            style={{
                              display: 'block',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              color: 'hsl(var(--text-secondary))',
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              marginBottom: '0.35rem',
                            }}
                          >
                            Send Counter-Offer Via:
                          </label>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: '0.4rem',
                              background: 'hsl(var(--bg-surface))',
                              padding: '0.3rem',
                              borderRadius: 'var(--radius-lg)',
                              border: '1.5px solid hsl(var(--border))',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveTab('whatsapp')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.35rem',
                                padding: '0.6rem 0.5rem',
                                borderRadius: 'var(--radius-md)',
                                border: 'none',
                                background:
                                  activeTab === 'whatsapp' ? 'hsl(var(--bg-card))' : 'transparent',
                                color:
                                  activeTab === 'whatsapp' ? '#128C7E' : 'hsl(var(--text-secondary))',
                                fontWeight: activeTab === 'whatsapp' ? 850 : 700,
                                fontSize: '0.84rem',
                                cursor: 'pointer',
                                boxShadow: activeTab === 'whatsapp' ? 'var(--shadow-xs)' : 'none',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <span>💬</span> WhatsApp (Fastest)
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab('inapp')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.35rem',
                                padding: '0.6rem 0.5rem',
                                borderRadius: 'var(--radius-md)',
                                border: 'none',
                                background:
                                  activeTab === 'inapp' ? 'hsl(var(--bg-card))' : 'transparent',
                                color:
                                  activeTab === 'inapp'
                                    ? 'hsl(var(--primary))'
                                    : 'hsl(var(--text-secondary))',
                                fontWeight: activeTab === 'inapp' ? 850 : 700,
                                fontSize: '0.84rem',
                                cursor: 'pointer',
                                boxShadow: activeTab === 'inapp' ? 'var(--shadow-xs)' : 'none',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <span>📨</span> {isLoggedIn ? 'In-App Chat' : 'Web Lead'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Guest Details for In-App Tab */}
                      {activeTab === 'inapp' && !isLoggedIn && (
                        <div
                          style={{
                            background: 'hsl(var(--bg-surface))',
                            padding: '0.85rem',
                            borderRadius: 'var(--radius-md)',
                            border: '1.5px solid hsl(var(--border))',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              color: 'hsl(var(--primary))',
                              marginBottom: '0.55rem',
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                            }}
                          >
                            Your Contact Info (For Seller Reply)
                          </div>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                              gap: '0.5rem',
                            }}
                          >
                            <div>
                              <label
                                htmlFor="guestNameInput"
                                style={{
                                  display: 'block',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  color: 'var(--muted)',
                                  marginBottom: '0.2rem',
                                }}
                              >
                                Your Name *
                              </label>
                              <input
                                id="guestNameInput"
                                type="text"
                                required
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                placeholder="e.g. Rahul Sharma"
                                style={{
                                  width: '100%',
                                  padding: '0.55rem 0.75rem',
                                  fontSize: '0.86rem',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1.5px solid hsl(var(--border))',
                                  background: 'hsl(var(--bg-card))',
                                  color: 'hsl(var(--text-primary))',
                                }}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="guestPhoneInput"
                                style={{
                                  display: 'block',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  color: 'var(--muted)',
                                  marginBottom: '0.2rem',
                                }}
                              >
                                10-Digit Mobile *
                              </label>
                              <input
                                id="guestPhoneInput"
                                type="tel"
                                inputMode="numeric"
                                required
                                value={guestPhone}
                                onChange={(e) => setGuestPhone(e.target.value)}
                                placeholder="e.g. 9876543210"
                                style={{
                                  width: '100%',
                                  padding: '0.55rem 0.75rem',
                                  fontSize: '0.86rem',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1.5px solid hsl(var(--border))',
                                  background: 'hsl(var(--bg-card))',
                                  color: 'hsl(var(--text-primary))',
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Error Alert */}
                      {error && (
                        <div
                          style={{
                            padding: '0.65rem 0.85rem',
                            background: 'hsl(var(--danger) / 0.1)',
                            color: 'hsl(var(--danger))',
                            borderRadius: 'var(--radius-md)',
                            fontSize: '0.82rem',
                            fontWeight: 750,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          <span>✕</span>
                          <span>{error}</span>
                        </div>
                      )}

                      {/* Action Buttons Deck */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.6rem',
                          marginTop: '0.2rem',
                        }}
                      >
                        {activeTab === 'whatsapp' && hasWhatsApp ? (
                          <button
                            type="button"
                            onClick={handleWhatsAppSend}
                            className="btn"
                            style={{
                              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                              color: 'white',
                              fontWeight: 850,
                              fontSize: '0.96rem',
                              padding: '0.85rem 1.25rem',
                              borderRadius: 'var(--radius-md)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.5rem',
                              boxShadow: '0 4px 14px rgba(37, 211, 102, 0.4)',
                              cursor: 'pointer',
                              border: 'none',
                            }}
                          >
                            <span>💬</span>
                            <span>Send Counter-Offer on WhatsApp</span>
                          </button>
                        ) : (
                          <div style={{ display: 'flex', gap: '0.6rem' }}>
                            <button
                              type="button"
                              onClick={() => setIsOpen(false)}
                              className="btn btn-ghost"
                              style={{ flex: 1, fontWeight: 700 }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleSubmitInApp}
                              disabled={submitting}
                              className="btn btn-primary"
                              style={{
                                flex: 2,
                                fontWeight: 850,
                                fontSize: '0.92rem',
                                padding: '0.85rem 1rem',
                              }}
                            >
                              {submitting
                                ? 'Sending Offer...'
                                : isLoggedIn
                                ? 'Send In-App Offer 🤝'
                                : 'Submit Offer to Seller 📨'}
                            </button>
                          </div>
                        )}

                        {!isLoggedIn && (
                          <div
                            style={{
                              textAlign: 'center',
                              fontSize: '0.78rem',
                              color: 'var(--muted)',
                            }}
                          >
                            Have an account?{' '}
                            <Link
                              href={`/auth/login?redirect=${encodeURIComponent(
                                currentPath || `/ads/${adId}`
                              )}`}
                              style={{
                                color: 'hsl(var(--primary))',
                                fontWeight: 800,
                                textDecoration: 'none',
                              }}
                            >
                              Sign in to chat in real-time →
                            </Link>
                          </div>
                        )}
                      </div>

                      {/* Trust Note */}
                      <div
                        style={{
                          textAlign: 'center',
                          fontSize: '0.68rem',
                          color: 'var(--muted)',
                          paddingTop: '0.2rem',
                        }}
                      >
                        🔒 Direct buyer-seller transaction • No platform commission fees
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
