import type { Metadata } from 'next'
import prisma from '@/lib/prisma'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { BASE_URL, slugify, getCanonicalSellerHandle, getBreadcrumbSchema, getItemListSchema } from '@/lib/seo'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { getSession } from '@/lib/session'
import { getUserPrivacySettings } from '@/lib/privacy-origin'
import { getUserSellerTier } from '@/lib/seller-identity'
import { hidePublicContactAndLinksForFreeUser } from '@/lib/scam-filter'
import { getBusinessTypeLabel, maskGstinForPublic } from '@/lib/negobid-meta'
import ReportSellerForm from '@/components/report-seller-form'
import AdPlacement from '@/components/ad-placement'
import AdCard from '@/components/ad-card'
import { ensureMarketplaceDemoSeed } from '@/lib/demo-marketplace-seed'
import { cache } from 'react'

export const dynamic = 'force-dynamic'

const getSeller = cache(async (id: string) => {
    const cleanId = decodeURIComponent(id).trim()
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            let user = await prisma.user.findFirst({
                where: {
                    OR: [
                        { id: cleanId },
                        { username: { equals: cleanId, mode: 'insensitive' } },
                        { username: { equals: cleanId.replace(/-/g, ' '), mode: 'insensitive' } },
                        { username: { equals: cleanId.replace(/-/g, '_'), mode: 'insensitive' } },
                    ],
                },
                include: {
                    ads: {
                        where: getActiveAdWhere(),
                        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                    },
                },
            })
            if (!user && attempt === 0) {
                await ensureMarketplaceDemoSeed()
                user = await prisma.user.findFirst({
                    where: {
                        OR: [
                            { id: cleanId },
                            { username: { equals: cleanId, mode: 'insensitive' } },
                            { username: { equals: cleanId.replace(/-/g, ' '), mode: 'insensitive' } },
                            { username: { equals: cleanId.replace(/-/g, '_'), mode: 'insensitive' } },
                        ],
                    },
                    include: {
                        ads: {
                            where: getActiveAdWhere(),
                            orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                        },
                    },
                })
            }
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
                title: 'Verified Business Storefront | NegoBid',
                description:
                    'View verified seller business storefront, product catalog, and open buyer requirements on NegoBid.',
            }
        }

        if (!user) {
            return { title: 'Business Profile Not Found' }
        }

        const [userPrivacy, metaSellerTier] = await Promise.all([
            getUserPrivacySettings(user.id, user.showPhonePublicly),
            getUserSellerTier(user.id, user.role),
        ])
        if (userPrivacy.hideSellerProfile) {
            return {
                title: 'Private Business Profile',
                description: 'This member has enabled privacy mode on NegoBid.',
                robots: { index: false, follow: false },
            }
        }

        const rawMetaName = userPrivacy.hideNamePublicly
            ? userPrivacy.publicAlias || 'Private Business'
            : user.companyName || user.name || user.username || 'Verified Business'
        const sellerName =
            metaSellerTier === 'FREE'
                ? hidePublicContactAndLinksForFreeUser(rawMetaName)
                : rawMetaName
        const cleanSeller = sellerName.length > 36 ? sellerName.slice(0, 33) + '...' : sellerName
        const roleLabel = getBusinessTypeLabel(user.businessType)
        const rawSellerDesc = `Explore ${cleanSeller} (${roleLabel}) on NegoBid. Browse products & catalog offerings, request samples, send counter-offers, or negotiate directly.`
        const sellerDesc = rawSellerDesc.length > 158 ? rawSellerDesc.slice(0, 155) + '...' : rawSellerDesc

        const canonicalHandle = getCanonicalSellerHandle(user)
        const canonicalUrl = `${BASE_URL}/seller/${canonicalHandle}`
        const shouldIndexSeller = user.ads && user.ads.length > 0

        return {
            title: `${cleanSeller} – ${roleLabel} Storefront & Catalog`,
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
                },
            },
            alternates: {
                canonical: canonicalUrl,
            },
            openGraph: {
                title: `${cleanSeller} – Business Storefront on NegoBid`,
                description: sellerDesc,
                url: canonicalUrl,
                type: 'profile',
                siteName: 'NegoBid',
            },
            twitter: {
                card: 'summary',
                title: `${cleanSeller} – Business Storefront on NegoBid`,
                description: sellerDesc,
            },
        }
    } catch {
        return {
            title: 'Business Storefront',
            description: 'Explore verified seller businesses, product catalogs, and RFQs on NegoBid.',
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
                        Private Business Profile
                    </h1>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)', lineHeight: 1.6 }}>
                        This member has enabled privacy mode. If you discovered one of their product listings or RFQs, you can negotiate with them directly through NegoBid Deal Chat.
                    </p>
                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.35rem' }}>
                        <Link href={`/dashboard/messages?create=${user.id}`} className="btn btn-primary btn-sm" style={{ borderRadius: '999px', fontWeight: 800 }}>
                            💬 Start Negotiation Chat
                        </Link>
                        <Link href="/businesses" className="btn btn-secondary btn-sm" style={{ borderRadius: '999px', fontWeight: 750 }}>
                            Browse Verified Sellers &rarr;
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    // Derive storefront identity from user record OR fallback to their latest SELLER_BUSINESS listing
    const firstBizListing = user.ads.find(a => a.listingType !== 'BUYER_REQUIREMENT')
    const effectiveCompanyName = user.companyName || firstBizListing?.companyName || null
    const effectiveBusinessType = user.businessType || firstBizListing?.businessType || null
    const effectiveGstin = user.gstin || firstBizListing?.gstin || null
    const maskedGstin = maskGstinForPublic(effectiveGstin)

    const rawContactName = userPrivacy.hideNamePublicly
        ? userPrivacy.publicAlias || 'Private Business'
        : user.name || user.username || 'Business Owner'
    const contactName = isFreeSeller
        ? hidePublicContactAndLinksForFreeUser(rawContactName)
        : rawContactName
    const primaryDisplayName = !userPrivacy.hideNamePublicly && effectiveCompanyName
        ? (isFreeSeller ? hidePublicContactAndLinksForFreeUser(effectiveCompanyName) : effectiveCompanyName)
        : contactName

    const initial = userPrivacy.hideNamePublicly ? '🔒' : primaryDisplayName.charAt(0).toUpperCase() || 'B'
    const canShowPhone = Boolean(
        user.phone && user.showPhonePublicly !== false && !userPrivacy.hidePhonePublicly
    )

    const activeAds = user.ads.map(ad => ({ ...ad, sellerTier }))
    const productCatalogAds = activeAds.filter(ad => ad.listingType !== 'BUYER_REQUIREMENT')
    const buyerRfqAds = activeAds.filter(ad => ad.listingType === 'BUYER_REQUIREMENT')

    const canonicalHandle = cleanHandle
    const sellerUrl = `${BASE_URL}/seller/${canonicalHandle}`

    const breadcrumbSchema = getBreadcrumbSchema([
        { name: 'Home', item: `${BASE_URL}/` },
        { name: 'Sellers & Products', item: `${BASE_URL}/businesses` },
        { name: primaryDisplayName, item: sellerUrl },
    ])

    const profilePageSchema = {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        name: `${primaryDisplayName} - NegoBid Business Storefront`,
        url: sellerUrl,
        mainEntity: {
            '@type': effectiveCompanyName ? 'Organization' : 'Person',
            name: primaryDisplayName,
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
                <nav aria-label="Breadcrumb" style={{ marginBottom: '1.2rem', fontSize: '0.84rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                    <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>Home</Link>
                    <span>&gt;</span>
                    <Link href="/businesses" style={{ color: 'var(--muted)', textDecoration: 'none' }}>Sellers &amp; Products</Link>
                    <span>&gt;</span>
                    <span style={{ color: 'hsl(var(--text-primary))', fontWeight: 700 }}>{primaryDisplayName}</span>
                </nav>

                {/* Business Storefront Hero Header Card */}
                <div
                    className="card glass"
                    style={{
                        padding: 'clamp(1.2rem, 3vw, 1.9rem)',
                        borderRadius: '20px',
                        marginBottom: '1.5rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1.3rem',
                        border: '1.5px solid hsl(25 95% 53% / 0.25)',
                        background: 'linear-gradient(135deg, hsl(25 95% 53% / 0.08) 0%, #ffffff 60%, hsl(220 85% 50% / 0.06) 100%)',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(0.85rem, 2.5vw, 1.35rem)', flexWrap: 'wrap', minWidth: 0, flex: '1 1 310px' }}>
                        <div
                            style={{
                                width: 'clamp(60px, 14vw, 76px)',
                                height: 'clamp(60px, 14vw, 76px)',
                                borderRadius: '18px',
                                background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(340 80% 55%) 100%)',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 'clamp(1.5rem, 4vw, 1.9rem)',
                                fontWeight: 900,
                                boxShadow: '0 8px 22px hsl(25 95% 53% / 0.26)',
                                flexShrink: 0,
                            }}
                        >
                            {initial}
                        </div>

                        <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                                <span
                                    style={{
                                        fontSize: '0.7rem',
                                        fontWeight: 900,
                                        padding: '0.2rem 0.65rem',
                                        borderRadius: '999px',
                                        background: 'hsl(var(--primary))',
                                        color: '#ffffff',
                                    }}
                                >
                                    🏢 {getBusinessTypeLabel(effectiveBusinessType).toUpperCase()}
                                </span>
                                {(maskedGstin || user.gstVerified) && (
                                    <span
                                        style={{
                                            fontSize: '0.71rem',
                                            fontWeight: 850,
                                            padding: '0.2rem 0.62rem',
                                            borderRadius: '999px',
                                            background: 'rgba(16, 185, 129, 0.14)',
                                            color: '#047857',
                                        }}
                                    >
                                        ✓ GST Registered {maskedGstin ? `(${maskedGstin})` : ''}
                                    </span>
                                )}
                                {user.emailVerified && (
                                    <span className="badge badge-primary" style={{ fontWeight: 800, fontSize: '0.7rem' }}>
                                        ✅ Verified Member
                                    </span>
                                )}
                            </div>

                            <h1 style={{ fontSize: 'clamp(1.3rem, 3.5vw, 1.75rem)', fontWeight: 900, margin: 0, color: 'hsl(var(--text-primary))', letterSpacing: '-0.025em' }}>
                                {primaryDisplayName}
                            </h1>

                            <p style={{ fontSize: '0.84rem', color: 'var(--muted)', margin: '0.3rem 0 0', lineHeight: 1.45 }}>
                                {effectiveCompanyName && contactName !== primaryDisplayName ? `Contact: ${contactName} · ` : ''}
                                Member since {user.createdAt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                                {' · '}
                                <strong>{productCatalogAds.length}</strong> Products &amp; Services
                                {buyerRfqAds.length > 0 ? ` · ${buyerRfqAds.length} Open RFQs` : ''}
                            </p>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-end' }}>
                        {isOwner ? (
                            <>
                                <Link
                                    href="/dashboard/user/post?type=SELLER_BUSINESS"
                                    className="btn btn-primary"
                                    style={{ fontWeight: 850, fontSize: '0.84rem', padding: '0.65rem 1.05rem', borderRadius: '12px' }}
                                >
                                    + Add Product / Service
                                </Link>
                                <Link
                                    href="/dashboard/user/profile"
                                    className="btn btn-secondary"
                                    style={{ fontWeight: 750, fontSize: '0.84rem', padding: '0.65rem 1rem', borderRadius: '12px' }}
                                >
                                    ⚙️ Edit Business Details
                                </Link>
                            </>
                        ) : (
                            <>
                                {canShowPhone && user.phone && (
                                    <a
                                        href={`https://wa.me/${user.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${primaryDisplayName}, I found your business storefront on NegoBid (${sellerUrl}). Let's discuss pricing & availability.`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn"
                                        style={{
                                            background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                                            color: 'white',
                                            fontWeight: 800,
                                            fontSize: '0.84rem',
                                            padding: '0.65rem 1rem',
                                            boxShadow: '0 4px 12px rgba(37, 211, 102, 0.3)',
                                        }}
                                    >
                                        💬 WhatsApp
                                    </a>
                                )}

                                {canShowPhone && user.phone && (
                                    <a
                                        href={`tel:${user.phone}`}
                                        className="btn btn-secondary"
                                        style={{ fontWeight: 750, fontSize: '0.84rem', padding: '0.65rem 1rem' }}
                                    >
                                        📞 Call ({user.phone})
                                    </a>
                                )}

                                <Link
                                    href={`/dashboard/messages?create=${user.id}`}
                                    className="btn btn-primary"
                                    style={{ fontWeight: 850, fontSize: '0.85rem', padding: '0.68rem 1.15rem', borderRadius: '12px' }}
                                >
                                    🤝 Negotiate / Message Seller
                                </Link>
                            </>
                        )}
                    </div>
                </div>

                {/* B2B Verification & Safety Strip */}
                <div
                    className="card"
                    style={{
                        padding: '0.75rem 1.05rem',
                        marginBottom: '1.4rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface))',
                        border: '1px solid hsl(var(--border))',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                    }}
                >
                    <p style={{ margin: 0, fontSize: '0.79rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.45 }}>
                        🛡️ <strong>NegoBid Deal Tip:</strong> Click any product below to send a structured Counter-Offer, request a trial sample, or invite this seller to bid on your RFQ. Verify GSTIN &amp; commercial terms before releasing advance payments.
                    </p>
                    {!isOwner && (
                        <ReportSellerForm sellerId={user.id} sellerName={primaryDisplayName} isLoggedIn={!!session} compact />
                    )}
                </div>

                <AdPlacement type="horizontal" label="Featured Partner" hasContent={activeAds.length > 0} />

                {/* 1. Seller's Product & Service Catalog */}
                <section style={{ marginTop: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                            <h2 style={{ fontSize: 'clamp(1.15rem, 2.8vw, 1.4rem)', fontWeight: 900, margin: 0 }}>
                                🏢 Products, Catalog &amp; Business Offerings ({productCatalogAds.length})
                            </h2>
                            <p style={{ margin: '0.2rem 0 0', fontSize: '0.83rem', color: 'var(--muted)' }}>
                                Open any product to ask questions, request samples, or negotiate bulk pricing
                            </p>
                        </div>
                        {isOwner && (
                            <Link href="/dashboard/user/post?type=SELLER_BUSINESS" className="btn btn-primary btn-sm" style={{ fontWeight: 800, borderRadius: '999px' }}>
                                + List New Product
                            </Link>
                        )}
                    </div>

                    {productCatalogAds.length === 0 ? (
                        <div className="card" style={{ textAlign: 'center', padding: '2.75rem 1.5rem', borderRadius: '16px' }}>
                            <span style={{ fontSize: '2.4rem' }}>📦</span>
                            <h3 style={{ marginTop: '0.75rem', fontSize: '1.1rem', fontWeight: 850 }}>
                                No Product or Business Offerings Published Yet
                            </h3>
                            <p style={{ color: 'var(--muted)', fontSize: '0.88rem', maxWidth: '460px', margin: '0.35rem auto 1rem' }}>
                                {isOwner
                                    ? 'Add your products, manufacturing capabilities, or B2B services so buyers can discover you and send counter-offers.'
                                    : 'This member has not listed public catalog items yet. You can still message them directly or browse other verified sellers.'}
                            </p>
                            <Link
                                href={isOwner ? '/dashboard/user/post?type=SELLER_BUSINESS' : '/businesses'}
                                className="btn btn-primary btn-sm"
                                style={{ borderRadius: '10px', fontWeight: 800 }}
                            >
                                {isOwner ? '+ List First Product / Service' : 'Explore Sellers & Products →'}
                            </Link>
                        </div>
                    ) : (
                        <div className="ad-detail-similar-grid">
                            {productCatalogAds.map((ad, i) => (
                                <AdCard key={ad.id} ad={ad} index={i} />
                            ))}
                        </div>
                    )}
                </section>

                {/* 2. Open Buyer Requirements (RFQs) Posted by This Business */}
                {buyerRfqAds.length > 0 && (
                    <section style={{ marginTop: '2.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <div>
                                <h2 style={{ fontSize: 'clamp(1.15rem, 2.8vw, 1.35rem)', fontWeight: 900, margin: 0 }}>
                                    🎯 Active Procurement Requirements / RFQs ({buyerRfqAds.length})
                                </h2>
                                <p style={{ margin: '0.2rem 0 0', fontSize: '0.83rem', color: 'var(--muted)' }}>
                                    Requirements posted by {primaryDisplayName} open for competitive seller bids
                                </p>
                            </div>
                        </div>
                        <div className="ad-detail-similar-grid">
                            {buyerRfqAds.map((ad, i) => (
                                <AdCard key={ad.id} ad={ad} index={i} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    )
}
