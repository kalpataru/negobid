'use client'

import Link from 'next/link'
import { formatPrice } from '@/lib/formatters'
import MakeOfferModal from '@/components/make-offer-modal'

interface MobileStickyAdBarProps {
  adId: string
  sellerId: string
  price: number
  title: string
  phone?: string | null
  showPhonePublicly?: boolean
  isOwner: boolean
  isLoggedIn: boolean
  imageUrl?: string | null
  location?: string | null
}

export default function MobileStickyAdBar({
  adId,
  sellerId,
  price,
  title,
  phone,
  showPhonePublicly = true,
  isOwner,
  isLoggedIn,
  imageUrl,
  location,
}: MobileStickyAdBarProps) {
  if (isOwner) return null

  const showPhone = phone && showPhonePublicly !== false

  return (
    <div className="hide-on-desktop mobile-sticky-ad-bar">
      {/* Price info — constrained & non-overlapping */}
      <div className="mobile-sticky-price-col">
        <span className="mobile-sticky-price-label">Price</span>
        <span className="mobile-sticky-price-value" title={formatPrice(price)}>
          {formatPrice(price)}
        </span>
      </div>

      {/* Action Buttons Deck — pure flex, compact padding, zero overlap */}
      <div className="mobile-sticky-actions">
        {/* Make an Offer Modal Trigger */}
        {price > 0 && (
          <div className="mobile-sticky-offer-slot">
            <MakeOfferModal
              adId={adId}
              sellerId={sellerId}
              listingPrice={price}
              adTitle={title}
              isLoggedIn={isLoggedIn}
              sellerPhone={phone}
              sellerShowPhone={showPhonePublicly}
              adSlug={adId}
              imageUrl={imageUrl}
              location={location}
              variant="sticky"
            />
          </div>
        )}

        {/* Direct Call Button on Mobile when phone is public */}
        {showPhone && (
          <a
            href={`tel:${phone}`}
            aria-label="Call Seller"
            className="mobile-sticky-call-btn"
          >
            📞
          </a>
        )}

        {/* Primary Contact CTA (WhatsApp or In-App Message) */}
        {showPhone ? (
          <a
            href={`https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello, I'm interested in your listing "${title}" on MyAdsIndia.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-sticky-primary-btn mobile-sticky-wa-btn"
          >
            <span>💬</span>
            <span>WhatsApp</span>
          </a>
        ) : isLoggedIn ? (
          <Link
            href={`/dashboard/messages?create=${sellerId}`}
            className="mobile-sticky-primary-btn mobile-sticky-chat-btn"
          >
            <span>✉️</span>
            <span>Chat</span>
          </Link>
        ) : (
          <Link
            href="/auth/login"
            className="mobile-sticky-primary-btn mobile-sticky-chat-btn"
          >
            <span>Login</span>
          </Link>
        )}
      </div>
    </div>
  )
}
