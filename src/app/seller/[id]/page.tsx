import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { parseImages, getOptimizedImageUrl } from '@/lib/image-helper'
import { formatPrice } from '@/lib/formatters'
import { BASE_URL, slugify, getCanonicalSellerHandle, getBreadcrumbSchema, getItemListSchema } from '@/lib/seo'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { getSession } from '@/lib/session'
import { getUserPrivacySettings } from '@/lib/privacy-origin'
import { getUserSellerTier } from '@/lib/seller-identity'
import { hidePublicContactAndLinksForFreeUser } from '@/lib/scam-filter'
import ReportSellerForm from '@/components/report-seller-form'
import AdPlacement from '@/components/ad-placement'
import AdCard from '@/components/ad-card'

function timeAgo(date: Date | string | null | undefined) {
  if (!date) return 'Recently'
  const d = date instanceof Date ? date : new Date(date)
  const time = d.getTime()
  if (isNaN(time)) return 'Recently'
  const sec = Math.floor((Date.now() - time) / 1000)
  if (sec < 60) return 'Just now'
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`
  return `${Math.floor(sec / 86400)}d ago`
}

import { cache } from 'react'

export const dynamic = 'force-dynamic'

const getSeller = cache(async (id: string) => {
  const cleanId = decodeURIComponent(id).trim()
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { id: cleanId },
            { username: { equals: cleanId, mode: 'insensitive' } },
            { username: { equals: cleanId.replace(/-/g, ' '), mode: 'insensitive' } },
            { username: { equals: cleanId.replace(/-/g, '_'), mode: 'insensitive' } }
          ]
        },
        include: {
          ads: {
            where: getActiveAdWhere(),
            orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }]
          }
        }
      })
      return { user, isDbError: false }
    } catch (e) {
      console.error(`Error fetching seller in getSeller (attempt ${attempt + 1}):`, e)
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 400))
      }
    }
  }
  return { user: null, isDbError: true }
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  try {
    const { id } = await params
    const { user, isDbError } = await getSeller(id)

    if (isDbError) {
      return {
        title: 'Verified Seller Profile | MyAdsIndia',
        description: 'View verified seller profile and active classified listings on MyAdsIndia marketplace.'
      }
    }

    if (!user) {
      return { title: 'Seller Not Found' }
    }

    const [userPrivacy, metaSellerTier] = await Promise.all([
      getUserPrivacySettings(user.id, user.showPhonePublicly),
      getUserSellerTier(user.id, user.role),
    ])
    if (userPrivacy.hideSellerProfile) {
      return {
        title: 'Private Seller Profile',
        description: 'This member has enabled privacy mode on MyAdsIndia.',
        robots: { index: false, follow: false },
      }
    }

    const rawMetaName = userPrivacy.hideNamePublicly
      ? (userPrivacy.publicAlias || 'Private Seller')
      : (user.name || user.username || 'Seller')
    const sellerName =
      metaSellerTier === 'FREE'
        ? hidePublicContactAndLinksForFreeUser(rawMetaName)
        : rawMetaName
    const cleanSeller = sellerName.length > 30 ? sellerName.slice(0, 27) + '...' : sellerName
    const rawSellerDesc = `View classified advertisements posted by ${cleanSeller} on MyAdsIndia. Contact the seller directly to inspect items locally.`
    const sellerDesc = rawSellerDesc.length > 155 ? rawSellerDesc.slice(0, 152) + '...' : rawSellerDesc

    const canonicalHandle = getCanonicalSellerHandle(user)
    const canonicalUrl = `${BASE_URL}/seller/${canonicalHandle}`
    const shouldIndexSeller = user.ads && user.ads.length > 0

    return {
      title: `${cleanSeller} – Seller Profile`,
      description: sellerDesc,
      robots: {
        index: shouldIndexSeller,
        follow: true,
        googleBot: {
          index: shouldIndexSeller,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        }
      },
      alternates: {
        canonical: canonicalUrl
      },
      openGraph: {
        title: `${cleanSeller} – Seller Profile on MyAdsIndia`,
        description: sellerDesc,
        url: canonicalUrl,
        type: 'profile',
        siteName: 'MyAdsIndia',
      },
      twitter: {
        card: 'summary',
        title: `${cleanSeller} – Seller Profile on MyAdsIndia`,
        description: sellerDesc,
      }
    }
  } catch (err) {
    return {
      title: 'Seller Profile',
      description: 'View verified seller profile and active classified listings on MyAdsIndia marketplace.'
    }
  }
}

export default async function SellerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { user, isDbError } = await getSeller(id)

  if (isDbError) {
    throw new Error('Database temporarily unavailable. Please refresh in a moment.')
  }

  if (!user) {
    notFound()
  }

  // Canonical redirect: Only redirect from cuid ID to username when username is a clean resolvable handle
  const cleanHandle = getCanonicalSellerHandle(user)
  if (cleanHandle !== user.id && id === user.id) {
    permanentRedirect(`/seller/${cleanHandle}`)
  }

  const [userPrivacy, sellerTier, session] = await Promise.all([
    getUserPrivacySettings(user.id, user.showPhonePublicly),
    getUserSellerTier(user.id, user.role),
    getSession().catch(() => null),
  ])
  const isOwner = session?.userId === user.id
  const isStaff = session?.role === 'ADMIN' || session?.role === 'MODERATOR'
  const isFreeSeller = sellerTier === 'FREE'

  if (userPrivacy.hideSellerProfile && !isOwner && !isStaff) {
    return (
      <div className="container" style={{ padding: '4rem 1rem', maxWidth: '640px' }}>
        <div
          className="card"
          style={{
            padding: '2.25rem 1.75rem',
            textAlign: 'center',
            borderRadius: '20px',
            border: '1.5px solid hsl(var(--border))',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.85rem',
          }}
        >
          <div style={{ fontSize: '2.4rem' }}>🔒</div>
          <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900 }}>
            Private Seller Profile
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)', lineHeight: 1.6 }}>
            This member has chosen to keep their personal profile details private. If you found one of their listings, you can contact them directly through MyAdsIndia In-App Chat.
          </p>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.35rem' }}>
            <Link href={`/dashboard/messages?create=${user.id}`} className="btn btn-primary btn-sm" style={{ borderRadius: '999px', fontWeight: 800 }}>
              💬 Message via Secure Chat
            </Link>
            <Link href="/ads" className="btn btn-secondary btn-sm" style={{ borderRadius: '999px', fontWeight: 750 }}>
              Browse All Ads &rarr;
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const rawSellerName = userPrivacy.hideNamePublicly
    ? (userPrivacy.publicAlias || 'Private Seller')
    : (user.name || user.username || 'Community Seller')
  const sellerName = isFreeSeller
    ? hidePublicContactAndLinksForFreeUser(rawSellerName)
    : rawSellerName
  const initial = userPrivacy.hideNamePublicly ? '🔒' : (sellerName.charAt(0).toUpperCase() || 'S')
  // Show seller phone / WhatsApp whenever the seller added a phone number and did not opt to hide it
  const canShowPhone = Boolean(
    user.phone && user.showPhonePublicly !== false && !userPrivacy.hidePhonePublicly
  )
  const activeAds = user.ads.map(ad => ({ ...ad, sellerTier }))
  const canonicalHandle = cleanHandle
  const sellerUrl = `${BASE_URL}/seller/${canonicalHandle}`

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'All Ads', item: `${BASE_URL}/ads` },
    { name: sellerName, item: sellerUrl },
  ])

  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: `${sellerName} - MyAdsIndia Seller Profile`,
    url: sellerUrl,
    mainEntity: {
      '@type': 'Person',
      name: sellerName,
      url: sellerUrl,
    },
  }

  const sellerItemListSchema = getItemListSchema(
    activeAds.map(ad => ({
      name: ad.title,
      url: `${BASE_URL}/ads/${ad.slug || ad.id}`,
    }))
  )

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', padding: 'clamp(1rem, 3vw, 2rem) 0 clamp(3rem, 6vw, 5rem)' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }}
      />
      {activeAds.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(sellerItemListSchema) }}
        />
      )}
      <div className="container">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" style={{ marginBottom: '1.25rem', fontSize: '0.85rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', overflowX: 'auto', whiteSpace: 'nowrap' }}>
          <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>Home</Link>
          <span>&gt;</span>
          <Link href="/ads" style={{ color: 'var(--muted)', textDecoration: 'none' }}>All Ads</Link>
          <span>&gt;</span>
          <span style={{ color: 'hsl(var(--text-primary))', fontWeight: 600 }}>{sellerName}</span>
        </nav>

        {/* Seller Hero Profile Header Card */}
        <div className="card glass" style={{
          padding: 'clamp(1rem, 3vw, 1.75rem)',
          borderRadius: 'var(--radius-lg)',
          marginBottom: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
          border: '1.5px solid hsl(var(--primary) / 0.15)',
          background: 'linear-gradient(135deg, hsl(var(--bg-card)) 0%, hsl(var(--bg-surface)) 100%)',
          overflow: 'hidden',
          minWidth: 0
        }}>
          {/* Avatar and Identity */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(0.75rem, 2.5vw, 1.25rem)', flexWrap: 'wrap', minWidth: 0, flex: '1 1 280px' }}>
            <div style={{
              width: 'clamp(56px, 14vw, 72px)',
              height: 'clamp(56px, 14vw, 72px)',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 'clamp(1.4rem, 4vw, 1.8rem)',
              fontWeight: 900,
              boxShadow: '0 6px 18px hsl(var(--primary) / 0.35)',
              flexShrink: 0
            }}>
              {initial}
            </div>

            <div style={{ minWidth: 0, flex: '1 1 180px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 'clamp(1.25rem, 3.5vw, 1.6rem)', fontWeight: 900, margin: 0, color: 'hsl(var(--text-primary))', letterSpacing: '-0.02em', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                  {sellerName}
                </h1>
                <span className="badge" style={{ fontWeight: 750, fontSize: '0.7rem', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--text-secondary))', flexShrink: 0 }}>
                  👤 Independent Seller
                </span>
                {user.emailVerified && (
                  <span className="badge badge-primary" style={{ fontWeight: 750, fontSize: '0.7rem', flexShrink: 0 }}>
                    ✅ Verified Account
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--muted)', margin: '0.35rem 0 0 0', wordBreak: 'break-word', lineHeight: 1.4 }}>
                Member since {user.createdAt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} • {activeAds.length} Active {activeAds.length === 1 ? 'Listing' : 'Listings'}
              </p>
            </div>
          </div>

          {/* Action Buttons Deck (Fluid Wrap on Mobile) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-start' }}>
            {canShowPhone && user.phone && (
              <a
                href={`https://wa.me/${user.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${sellerName}, I found your seller profile on MyAdsIndia. Are your listings available?`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{
                  background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                  color: 'white',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  padding: '0.65rem 1rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 4px 12px rgba(37, 211, 102, 0.35)',
                  flex: '1 1 130px',
                  textAlign: 'center',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>💬 WhatsApp</span>
              </a>
            )}

            {canShowPhone && user.phone && (
              <a
                href={`tel:${user.phone}`}
                className="btn btn-secondary"
                style={{
                  fontWeight: 750,
                  fontSize: '0.84rem',
                  padding: '0.65rem 1rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  flex: '1 1 130px',
                  textAlign: 'center',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>📞 Call ({user.phone})</span>
              </a>
            )}

            <Link
              href={`/dashboard/messages?create=${user.id}`}
              className="btn btn-primary"
              style={{
                fontWeight: 750,
                fontSize: '0.84rem',
                padding: '0.65rem 1rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                flex: '1 1 130px',
                textAlign: 'center',
                whiteSpace: 'nowrap'
              }}
            >
              <span>✉️ Send Message</span>
            </Link>
          </div>
        </div>

        {/* Compact Independent Seller Notice + Inline Report Seller */}
        <div
          className="card"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'hsl(var(--bg-surface))',
            border: '1px solid hsl(var(--border))',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.45, maxWidth: '720px' }}>
            🛡️ <strong>Independent Seller:</strong> Inspect items in person in a safe public place and never make advance payments.
          </p>
          {!isOwner && (
            <div>
              <ReportSellerForm sellerId={user.id} sellerName={sellerName} isLoggedIn={!!session} compact />
            </div>
          )}
        </div>

        {/* Sponsor Banner (Only rendered when seller has active listings) */}
        <AdPlacement type="horizontal" label="Advertisement" hasContent={activeAds.length > 0} />

        {/* Active Listings Grid */}
        <div style={{ marginTop: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: 'clamp(1.15rem, 3vw, 1.35rem)', fontWeight: 850, margin: 0, letterSpacing: '-0.02em', color: 'hsl(var(--text-primary))', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
              Active Listings by {sellerName} ({activeAds.length})
            </h2>
            <Link href="/safety" style={{ fontSize: '0.8rem', color: 'hsl(var(--primary))', fontWeight: 700 }}>
              🛡️ Read Buyer Safety Guidelines &rarr;
            </Link>
          </div>

          {activeAds.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 1.5rem', background: 'hsl(var(--bg-card))' }}>
              <span style={{ fontSize: '3rem' }}>🏷️</span>
              <h3 style={{ marginTop: '1rem', color: 'hsl(var(--text-primary))' }}>No active listings right now</h3>
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>This seller does not currently have any active advertisements.</p>
              <Link href="/ads" className="btn btn-primary" style={{ marginTop: '1rem' }}>Browse All Ads</Link>
            </div>
          ) : (
            <div className="ad-detail-similar-grid">
              {activeAds.map((ad, i) => (
                <AdCard key={ad.id} ad={ad} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
