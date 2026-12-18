import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import AdCard from '@/components/ad-card'
import { CATEGORIES_DATA, B2B_PRIORITY_SET } from '@/lib/categories-data'
import { indianStates } from '@/lib/india-data'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { BUSINESS_TYPES, getBusinessTypeLabel, maskGstinForPublic } from '@/lib/negobid-meta'
import { BASE_URL, getCanonicalSellerHandle } from '@/lib/seo'
import { ensureMarketplaceDemoSeed } from '@/lib/demo-marketplace-seed'

export const metadata: Metadata = {
    title: 'Search Verified Sellers, Businesses & Product Catalogs',
    description:
        'Search verified Indian & global sellers, manufacturers, wholesalers, distributors, exporters, and their negotiable product catalogs on NegoBid. Ask inquiries, request samples, or send live counter-offers.',
    alternates: { canonical: `${BASE_URL}/businesses` },
}

export const dynamic = 'force-dynamic'

export default async function VerifiedBusinessesDirectoryPage({
    searchParams,
}: {
    searchParams: Promise<{
        category?: string
        state?: string
        q?: string
        btype?: string
        gst?: string
        view?: string
    }>
}) {
    const sp = await searchParams
    const category = (sp.category || '').trim()
    const state = (sp.state || '').trim()
    const q = (sp.q || '').trim()
    const btype = (sp.btype || '').trim()
    const gstOnly = sp.gst === '1'
    const viewMode = sp.view === 'sellers' ? 'sellers' : 'products'

    const whereClause: any = {
        status: 'ACTIVE',
        deletedAt: null,
        listingType: 'SELLER_BUSINESS',
        ...(category ? { category } : {}),
        ...(state ? { state } : {}),
        ...(btype ? { businessType: btype } : {}),
        ...(gstOnly ? { OR: [{ gstin: { not: null } }, { user: { gstVerified: true } }] } : {}),
        ...(q
            ? {
                  AND: [
                      {
                          OR: [
                              { title: { contains: q, mode: 'insensitive' } },
                              { companyName: { contains: q, mode: 'insensitive' } },
                              { description: { contains: q, mode: 'insensitive' } },
                              { category: { contains: q, mode: 'insensitive' } },
                              { city: { contains: q, mode: 'insensitive' } },
                              { user: { companyName: { contains: q, mode: 'insensitive' } } },
                              { user: { name: { contains: q, mode: 'insensitive' } } },
                          ],
                      },
                  ],
              }
            : {}),
    }

    let businesses: any[] = []
    let totalCount = 0
    try {
        await ensureMarketplaceDemoSeed()
        const [rows, count] = await Promise.all([
            prisma.ad.findMany({
                where: whereClause,
                take: 60,
                orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            username: true,
                            role: true,
                            companyName: true,
                            businessType: true,
                            gstin: true,
                            gstVerified: true,
                        },
                    },
                },
            }),
            prisma.ad.count({ where: whereClause }),
        ])
        businesses = await attachSellerIdentitiesToAds(rows)
        totalCount = count
    } catch (err) {
        console.error('Error loading /businesses:', err)
    }

    // Group unique seller companies from matched listings for the "Seller Companies" directory view
    const sellerCompaniesMap = new Map<
        string,
        {
            sellerId: string
            handle: string
            companyName: string
            contactName: string
            businessType: string | null
            gstin: string | null
            gstVerified: boolean
            cityState: string
            categories: Set<string>
            productCount: number
            sampleTitles: string[]
        }
    >()

    for (const ad of businesses) {
        const sid = ad.userId
        const existing = sellerCompaniesMap.get(sid)
        const cName = ad.companyName || ad.user?.companyName || ad.user?.name || 'Verified Business'
        const loc = [ad.city, ad.state].filter(Boolean).join(', ') || 'India'
        if (!existing) {
            sellerCompaniesMap.set(sid, {
                sellerId: sid,
                handle: ad.user ? getCanonicalSellerHandle(ad.user) : sid,
                companyName: cName,
                contactName: ad.user?.name || cName,
                businessType: ad.businessType || ad.user?.businessType || null,
                gstin: ad.gstin || ad.user?.gstin || null,
                gstVerified: Boolean(ad.user?.gstVerified),
                cityState: loc,
                categories: new Set([ad.category]),
                productCount: 1,
                sampleTitles: [ad.title],
            })
        } else {
            existing.productCount += 1
            existing.categories.add(ad.category)
            if (existing.sampleTitles.length < 3) {
                existing.sampleTitles.push(ad.title)
            }
        }
    }
    const groupedSellers = Array.from(sellerCompaniesMap.values())

    const buildViewHref = (nextView: 'products' | 'sellers') => {
        const p = new URLSearchParams()
        if (q) p.set('q', q)
        if (btype) p.set('btype', btype)
        if (category) p.set('category', category)
        if (state) p.set('state', state)
        if (gstOnly) p.set('gst', '1')
        if (nextView === 'sellers') p.set('view', 'sellers')
        const qs = p.toString()
        return `/businesses${qs ? `?${qs}` : ''}`
    }

    return (
        <div className="container" style={{ padding: '2rem 1rem 4rem' }}>
            {/* Top Banner */}
            <div
                className="card"
                style={{
                    padding: 'clamp(1.4rem, 3vw, 2.2rem)',
                    borderRadius: '20px',
                    background:
                        'linear-gradient(135deg, hsl(25 95% 53% / 0.09) 0%, #ffffff 58%, hsl(220 85% 50% / 0.07) 100%)',
                    border: '1.5px solid hsl(25 95% 53% / 0.26)',
                    marginBottom: '1.35rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1.25rem',
                }}
            >
                <div style={{ maxWidth: '760px' }}>
                    <span
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontSize: '0.75rem',
                            fontWeight: 850,
                            padding: '0.28rem 0.75rem',
                            borderRadius: '999px',
                            background: 'hsl(25 95% 53% / 0.13)',
                            color: '#c2410c',
                            marginBottom: '0.6rem',
                        }}
                    >
                        🏢 Search Sellers &amp; Products · Live Negotiation &amp; Sample Requests
                    </span>
                    <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.15rem)', fontWeight: 900, margin: '0 0 0.45rem' }}>
                        Trusted Sellers, Businesses &amp; Product Catalogs
                    </h1>
                    <p style={{ margin: 0, color: 'hsl(var(--text-secondary))', fontSize: '0.94rem', lineHeight: 1.55 }}>
                        Directly negotiate with trusted sellers to buy products and services at the lowest price and better quality—or list your own business, display products/services, and grow your revenue and profit.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <Link
                        href="/dashboard/user/post?type=SELLER_BUSINESS"
                        className="btn btn-primary"
                        style={{
                            fontWeight: 850,
                            borderRadius: '12px',
                            padding: '0.72rem 1.25rem',
                        }}
                    >
                        + List Business &amp; Product
                    </Link>
                    <Link
                        href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                        className="btn btn-secondary"
                        style={{ fontWeight: 800, borderRadius: '12px', padding: '0.72rem 1.1rem' }}
                    >
                        🎯 Post Requirement to Get Bids
                    </Link>
                </div>
            </div>

            {/* Filter Bar */}
            <form
                method="GET"
                action="/businesses"
                className="card"
                style={{
                    padding: '1rem 1.15rem',
                    borderRadius: '16px',
                    marginBottom: '1.15rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: '0.75rem',
                    alignItems: 'end',
                }}
            >
                {viewMode === 'sellers' && <input type="hidden" name="view" value="sellers" />}
                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Search Product or Seller Name
                    </label>
                    <input
                        type="search"
                        name="q"
                        defaultValue={q}
                        placeholder="e.g. Corrugated boxes, Apex Packaging, IT agency..."
                        className="mai-input"
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    />
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Seller Business Role
                    </label>
                    <select
                        name="btype"
                        defaultValue={btype}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    >
                        <option value="">All Seller Roles</option>
                        {BUSINESS_TYPES.map(bt => (
                            <option key={bt.value} value={bt.value}>
                                {bt.icon} {bt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Product / Industry Category
                    </label>
                    <select
                        name="category"
                        defaultValue={category}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    >
                        <option value="">All Categories</option>
                        {CATEGORIES_DATA.filter(c => B2B_PRIORITY_SET.has(c.name.toLowerCase())).map(c => (
                            <option key={c.name} value={c.name}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        State / Supply Hub
                    </label>
                    <select
                        name="state"
                        defaultValue={state}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    >
                        <option value="">All India &amp; Export</option>
                        {indianStates.map(s => (
                            <option key={s.name} value={s.name}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.38rem', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}>
                        <input
                            type="checkbox"
                            name="gst"
                            value="1"
                            defaultChecked={gstOnly}
                            style={{ width: '15px', height: '15px', accentColor: '#ff6b00' }}
                        />
                        <span>✓ GST Sellers Only</span>
                    </label>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            style={{ flex: 1, fontWeight: 850, borderRadius: '10px', padding: '0.55rem 0.95rem' }}
                        >
                            Search ({totalCount})
                        </button>
                        {(q || category || state || btype || gstOnly) && (
                            <Link
                                href={viewMode === 'sellers' ? '/businesses?view=sellers' : '/businesses'}
                                className="btn btn-secondary"
                                style={{ borderRadius: '10px', padding: '0.55rem 0.8rem', fontWeight: 700 }}
                            >
                                Reset
                            </Link>
                        )}
                    </div>
                </div>
            </form>

            {/* View Toggle: Negotiable Products vs Seller Companies */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <Link
                        href={buildViewHref('products')}
                        style={{
                            padding: '0.46rem 1rem',
                            borderRadius: '999px',
                            fontSize: '0.8rem',
                            fontWeight: 850,
                            textDecoration: 'none',
                            border: viewMode === 'products' ? '1.5px solid hsl(var(--primary))' : '1px solid hsl(var(--border))',
                            background: viewMode === 'products' ? 'hsl(var(--primary) / 0.12)' : 'hsl(var(--bg-card))',
                            color: viewMode === 'products' ? '#c2410c' : 'hsl(var(--text-secondary))',
                        }}
                    >
                        📦 Products &amp; Services ({businesses.length})
                    </Link>
                    <Link
                        href={buildViewHref('sellers')}
                        style={{
                            padding: '0.46rem 1rem',
                            borderRadius: '999px',
                            fontSize: '0.8rem',
                            fontWeight: 850,
                            textDecoration: 'none',
                            border: viewMode === 'sellers' ? '1.5px solid #1d4ed8' : '1px solid hsl(var(--border))',
                            background: viewMode === 'sellers' ? 'rgba(29, 78, 216, 0.12)' : 'hsl(var(--bg-card))',
                            color: viewMode === 'sellers' ? '#1d4ed8' : 'hsl(var(--text-secondary))',
                        }}
                    >
                        🏢 Verified Seller Storefronts ({groupedSellers.length})
                    </Link>
                </div>

                <Link href="/requirements" style={{ fontSize: '0.81rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}>
                    Are you a Seller? Bid on Live Buyer RFQs &rarr;
                </Link>
            </div>

            {businesses.length === 0 ? (
                <div
                    className="card"
                    style={{
                        padding: '3rem 1.5rem',
                        textAlign: 'center',
                        borderRadius: '18px',
                    }}
                >
                    <div style={{ fontSize: '2.6rem', marginBottom: '0.6rem' }}>🏢</div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 850, margin: '0 0 0.45rem' }}>
                        No Sellers or Products Matched This Search Yet
                    </h2>
                    <p style={{ color: 'hsl(var(--text-secondary))', maxWidth: '520px', margin: '0 auto 1.2rem', fontSize: '0.92rem' }}>
                        Can&apos;t find the exact product or supplier yet? Post a free Buyer Requirement (RFQ) so verified sellers come and bid—or list your own business &amp; products free!
                    </p>
                    <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link
                            href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                            className="btn btn-primary"
                            style={{ fontWeight: 850, borderRadius: '12px', padding: '0.75rem 1.35rem' }}
                        >
                            🎯 Post Buyer Requirement (Get Bids)
                        </Link>
                        <Link
                            href="/dashboard/user/post?type=SELLER_BUSINESS"
                            className="btn btn-secondary"
                            style={{ fontWeight: 850, borderRadius: '12px', padding: '0.75rem 1.35rem' }}
                        >
                            + List Your Business &amp; Products
                        </Link>
                    </div>
                </div>
            ) : viewMode === 'sellers' ? (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                        gap: '1.15rem',
                    }}
                >
                    {groupedSellers.map(s => {
                        const maskedGst = maskGstinForPublic(s.gstin)
                        return (
                            <div
                                key={s.sellerId}
                                className="card"
                                style={{
                                    padding: '1.25rem',
                                    borderRadius: '18px',
                                    borderTop: '3px solid hsl(var(--primary))',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.75rem',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                                    <div>
                                        <span
                                            style={{
                                                display: 'inline-block',
                                                fontSize: '0.68rem',
                                                fontWeight: 850,
                                                padding: '0.18rem 0.55rem',
                                                borderRadius: '999px',
                                                background: 'hsl(var(--primary) / 0.12)',
                                                color: '#c2410c',
                                                marginBottom: '0.35rem',
                                            }}
                                        >
                                            {getBusinessTypeLabel(s.businessType)}
                                        </span>
                                        <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900 }}>
                                            {s.companyName}
                                        </h3>
                                        <div style={{ fontSize: '0.77rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                                            📍 {s.cityState} · {s.productCount} {s.productCount === 1 ? 'Product' : 'Products'}
                                        </div>
                                    </div>
                                    {(maskedGst || s.gstVerified) && (
                                        <span
                                            style={{
                                                fontSize: '0.68rem',
                                                fontWeight: 850,
                                                padding: '0.2rem 0.55rem',
                                                borderRadius: '8px',
                                                background: 'rgba(16, 185, 129, 0.12)',
                                                color: '#047857',
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            ✓ GST
                                        </span>
                                    )}
                                </div>

                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.45 }}>
                                    <strong>Products:</strong> {s.sampleTitles.join(' • ')}
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.35rem' }}>
                                    <Link
                                        href={`/seller/${s.handle}`}
                                        className="btn btn-primary btn-sm"
                                        style={{ flex: 1, justifyContent: 'center', fontWeight: 850, borderRadius: '10px' }}
                                    >
                                        🏢 View Storefront &amp; Products
                                    </Link>
                                    <Link
                                        href={`/dashboard/messages?create=${s.sellerId}`}
                                        className="btn btn-secondary btn-sm"
                                        style={{ fontWeight: 800, borderRadius: '10px' }}
                                    >
                                        🤝 Negotiate
                                    </Link>
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
                        gap: '1.15rem',
                    }}
                >
                    {businesses.map((ad, idx) => (
                        <AdCard key={ad.id} ad={ad} index={idx} />
                    ))}
                </div>
            )}
        </div>
    )
}
