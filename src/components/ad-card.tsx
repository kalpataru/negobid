import Link from 'next/link'
import { parseImages, getOptimizedImageUrl, getResponsiveImageSrcSet } from '@/lib/image-helper'
import { cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'
import { hidePublicContactAndLinksForFreeUser } from '@/lib/scam-filter'
import LikeSaveButton from '@/components/like-save-btn'
import {
    SELLER_BADGE_MAP,
    SellerIdentityTier,
    resolveSellerIdentityTier,
} from '@/lib/seller-badge-meta'
import {
    formatBudgetRange,
    formatDealMoney,
    getBusinessTypeLabel,
    LISTING_TYPE_META,
    type ListingType,
} from '@/lib/negobid-meta'

export interface AdCardItem {
    id: string
    slug?: string | null
    listingType?: string | null
    title: string
    description?: string | null
    price: number
    currencyCode?: string | null
    countryCode?: string | null
    quantity?: number | null
    unit?: string | null
    budgetMin?: number | null
    budgetMax?: number | null
    deliveryTimeline?: string | null
    rfqPrivacyMode?: string | null
    requireGstSeller?: boolean | null
    awardedBidId?: string | null
    bidCount?: number | null
    companyName?: string | null
    businessType?: string | null
    gstin?: string | null
    moq?: number | null
    moqUnit?: string | null
    serviceCoverage?: string | null
    category: string
    images?: string | null
    image?: string | null
    city?: string | null
    state?: string | null
    location?: string | null
    isFeatured?: boolean | null
    createdAt?: Date | string | null
    sellerTier?: SellerIdentityTier | null
    user?: {
        id?: string
        name?: string | null
        role?: string | null
        companyName?: string | null
        gstVerified?: boolean | null
    } | null
}

export function formatRelativeTime(date: Date | string | null | undefined): string {
    if (!date) return 'Recently'
    const d = date instanceof Date ? date : new Date(date)
    const time = d.getTime()
    if (isNaN(time)) return 'Recently'
    const sec = Math.floor((Date.now() - time) / 1000)
    if (sec < 60) return 'Just now'
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`
    const days = Math.floor(sec / 86400)
    if (days < 30) return `${days}d ago`
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function AdCard({
    ad,
    index = 0,
    showSaveButton = true,
    compact = false,
}: {
    ad: AdCardItem
    index?: number
    showSaveButton?: boolean
    compact?: boolean
}) {
    const resolvedType: ListingType =
        ad.listingType === 'BUYER_REQUIREMENT' ? 'BUYER_REQUIREMENT' : 'SELLER_BUSINESS'
    const isRfq = resolvedType === 'BUYER_REQUIREMENT'
    const typeMeta = LISTING_TYPE_META[resolvedType]
    const currency = ad.currencyCode || 'INR'

    const images = ad.images ? parseImages(ad.images) : ad.image ? [ad.image] : []
    const primaryImg =
        images[0] && !images[0].includes('placeholder') ? images[0] : null
    const cleanDesc = ad.description ? cleanDescriptionWithoutSpecs(ad.description) : ''

    const displayLocation =
        [ad.city, ad.state && ad.state !== ad.city ? ad.state : null].filter(Boolean).join(', ') ||
        ad.location ||
        (ad.countryCode && ad.countryCode !== 'IN' ? ad.countryCode : 'India')

    const resolvedTier: SellerIdentityTier =
        ad.sellerTier || resolveSellerIdentityTier(ad.user?.role, null)
    const badgeMeta = resolvedTier !== 'FREE' ? SELLER_BADGE_MAP[resolvedTier] : null
    const isPaidOrBoosted = resolvedTier !== 'FREE' || Boolean(ad.isFeatured)
    const displayTitle = isPaidOrBoosted ? ad.title : hidePublicContactAndLinksForFreeUser(ad.title)
    const safeDesc =
        !isPaidOrBoosted && cleanDesc ? hidePublicContactAndLinksForFreeUser(cleanDesc) : cleanDesc

    const priceHeadline = isRfq
        ? formatBudgetRange(ad.budgetMin, ad.budgetMax, ad.price, currency)
        : ad.price > 0
          ? `${formatDealMoney(ad.price, currency)}${ad.moqUnit ? ` / ${ad.moqUnit.replace(/s$/i, '')}` : ''}`
          : 'Ask for Best Quote'

    const bidCountNum = ad.bidCount ?? 0

    return (
        <Link
            href={`/ads/${ad.slug || ad.id}`}
            className={`mai-ad-card ${ad.isFeatured ? 'mai-ad-card-featured' : ''} ${
                badgeMeta ? `mai-ad-card-tier-${resolvedTier.toLowerCase()}` : ''
            } animate-fade-in`}
            style={{
                animationDelay: `${Math.min(index * 40, 320)}ms`,
                borderTop: isRfq ? '3px solid #2563eb' : '3px solid #059669',
            }}
        >
            <div className="mai-ad-media" style={isRfq && !primaryImg ? { height: '148px' } : undefined}>
                {primaryImg ? (
                    <img
                        src={getOptimizedImageUrl(primaryImg, { width: 520, quality: 'auto' })}
                        srcSet={getResponsiveImageSrcSet(primaryImg)}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
                        alt={`${displayTitle} – ${ad.category}`}
                        loading={index < 4 ? 'eager' : 'lazy'}
                        fetchPriority={index < 2 ? 'high' : 'auto'}
                        decoding="async"
                        width={400}
                        height={240}
                        className="mai-ad-img"
                    />
                ) : isRfq ? (
                    <div
                        style={{
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.09) 0%, rgba(15, 118, 110, 0.09) 100%)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem',
                            padding: '0.85rem',
                            textAlign: 'center',
                        }}
                    >
                        <span style={{ fontSize: '1.8rem', lineHeight: 1 }}>🎯</span>
                        <span style={{ fontSize: '0.74rem', fontWeight: 850, color: '#1d4ed8' }}>
                            {ad.awardedBidId ? '🏆 Deal Awarded' : 'Live Buyer RFQ · Open for Bids'}
                        </span>
                        {ad.quantity && (
                            <span
                                style={{
                                    fontSize: '0.71rem',
                                    fontWeight: 700,
                                    padding: '0.15rem 0.55rem',
                                    borderRadius: '999px',
                                    background: 'rgba(37, 99, 235, 0.14)',
                                    color: '#1e40af',
                                }}
                            >
                                Qty: {ad.quantity.toLocaleString('en-IN')} {ad.unit || 'Units'}
                            </span>
                        )}
                    </div>
                ) : (
                    <div className="mai-ad-placeholder">
                        <span className="mai-ad-placeholder-icon">🏢</span>
                        <span className="mai-ad-placeholder-text">
                            {ad.companyName || getBusinessTypeLabel(ad.businessType)}
                        </span>
                    </div>
                )}

                {/* Top-Left Non-Overlapping Badge Row */}
                <div
                    style={{
                        position: 'absolute',
                        top: '0.55rem',
                        left: '0.55rem',
                        right: '2.75rem',
                        zIndex: 2,
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.32rem',
                        pointerEvents: 'none',
                    }}
                >
                    <span
                        style={{
                            padding: '0.21rem 0.56rem',
                            borderRadius: '999px',
                            fontSize: '0.67rem',
                            fontWeight: 850,
                            background: isRfq ? '#1358eb' : '#ff6b00',
                            color: '#ffffff',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                            letterSpacing: '0.01em',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {isRfq ? 'Buyer RFQ' : ad.businessType ? getBusinessTypeLabel(ad.businessType).split(' ')[0] : 'Business'}
                    </span>

                    {ad.isFeatured && (
                        <span
                            style={{
                                padding: '0.2rem 0.5rem',
                                borderRadius: '999px',
                                fontSize: '0.65rem',
                                fontWeight: 850,
                                background: 'rgba(15, 23, 42, 0.82)',
                                color: '#fbbf24',
                                backdropFilter: 'blur(6px)',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            ★ Featured
                        </span>
                    )}
                </div>

                {showSaveButton && <LikeSaveButton adId={ad.id} />}
            </div>

            <div className="mai-ad-body">
                <div className="mai-ad-meta-top">
                    <span className="mai-ad-category-text">{ad.category}</span>
                    {ad.createdAt && (
                        <span className="mai-ad-time" suppressHydrationWarning>
                            {formatRelativeTime(ad.createdAt)}
                        </span>
                    )}
                </div>

                <div
                    className="mai-ad-price"
                    style={{
                        fontSize: isRfq ? '0.98rem' : undefined,
                        color: isRfq ? '#1d4ed8' : undefined,
                    }}
                >
                    {isRfq ? `Budget: ${priceHeadline}` : priceHeadline}
                </div>

                <h3 className="mai-ad-title">{displayTitle}</h3>

                {/* Structured B2B Chips */}
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.3rem',
                        margin: '0.25rem 0 0.35rem',
                    }}
                >
                    {isRfq ? (
                        <>
                            <span
                                style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    padding: '0.14rem 0.48rem',
                                    borderRadius: '6px',
                                    background: 'rgba(37, 99, 235, 0.1)',
                                    color: '#1d4ed8',
                                }}
                            >
                                🔨 {bidCountNum} {bidCountNum === 1 ? 'Bid' : 'Bids'}
                            </span>
                            {ad.rfqPrivacyMode !== 'OPEN' && (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        padding: '0.14rem 0.46rem',
                                        borderRadius: '6px',
                                        background: 'hsl(var(--bg-surface))',
                                        color: 'hsl(var(--text-secondary))',
                                    }}
                                >
                                    🔒 Masked Phone
                                </span>
                            )}
                            {ad.deliveryTimeline && (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        padding: '0.14rem 0.46rem',
                                        borderRadius: '6px',
                                        background: 'hsl(var(--bg-surface))',
                                        color: 'hsl(var(--text-secondary))',
                                    }}
                                >
                                    ⏱️ {ad.deliveryTimeline}
                                </span>
                            )}
                        </>
                    ) : (
                        <>
                            {(ad.gstin || ad.user?.gstVerified) && (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        padding: '0.14rem 0.48rem',
                                        borderRadius: '6px',
                                        background: 'rgba(16, 185, 129, 0.12)',
                                        color: '#047857',
                                    }}
                                >
                                    ✓ GST Registered
                                </span>
                            )}
                            {ad.moq && ad.moq > 0 && (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        padding: '0.14rem 0.46rem',
                                        borderRadius: '6px',
                                        background: 'hsl(var(--bg-surface))',
                                        color: 'hsl(var(--text-secondary))',
                                    }}
                                >
                                    MOQ: {ad.moq} {ad.moqUnit || 'Units'}
                                </span>
                            )}
                            {ad.serviceCoverage === 'GLOBAL_EXPORT' && (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        padding: '0.14rem 0.46rem',
                                        borderRadius: '6px',
                                        background: 'rgba(124, 58, 237, 0.12)',
                                        color: '#6d28d9',
                                    }}
                                >
                                    🌍 Global Export
                                </span>
                            )}
                        </>
                    )}
                </div>

                {!compact && safeDesc && (
                    <p className="mai-ad-desc">
                        {safeDesc.length > 85 ? `${safeDesc.slice(0, 85)}...` : safeDesc}
                    </p>
                )}

                <div
                    className="mai-ad-footer"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.35rem',
                        marginTop: 'auto',
                        paddingTop: '0.45rem',
                    }}
                >
                    <span className="mai-ad-location" style={{ minWidth: 0, flex: 1 }}>
                        📍 {displayLocation}
                    </span>
                    <span
                        style={{
                            flexShrink: 0,
                            fontSize: '0.72rem',
                            fontWeight: 850,
                            color: isRfq ? '#1358eb' : '#c2410c',
                        }}
                    >
                        {isRfq ? 'Place Bid →' : 'Negotiate →'}
                    </span>
                </div>
            </div>
        </Link>
    )
}
