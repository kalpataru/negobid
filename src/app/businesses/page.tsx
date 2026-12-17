import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import AdCard from '@/components/ad-card'
import { CATEGORIES_DATA } from '@/lib/categories-data'
import { indianStates } from '@/lib/india-data'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { BUSINESS_TYPES } from '@/lib/negobid-meta'
import { BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Verified Business Storefronts & Wholesale Suppliers Directory',
    description:
        'Discover verified Indian & global manufacturers, wholesalers, distributors, exporters, and B2B service agencies on NegoBid. Ask inquiries, request samples, or send live counter-offers.',
    alternates: { canonical: `${BASE_URL}/businesses` },
}

export const dynamic = 'force-dynamic'

export default async function VerifiedBusinessesDirectoryPage({
    searchParams,
}: {
    searchParams: Promise<{ category?: string; state?: string; q?: string; btype?: string; gst?: string }>
}) {
    const sp = await searchParams
    const category = (sp.category || '').trim()
    const state = (sp.state || '').trim()
    const q = (sp.q || '').trim()
    const btype = (sp.btype || '').trim()
    const gstOnly = sp.gst === '1'

    const whereClause: any = {
        status: 'ACTIVE',
        deletedAt: null,
        listingType: 'SELLER_BUSINESS',
        ...(category ? { category } : {}),
        ...(state ? { state } : {}),
        ...(btype ? { businessType: btype } : {}),
        ...(gstOnly ? { gstin: { not: null } } : {}),
        ...(q
            ? {
                  OR: [
                      { title: { contains: q, mode: 'insensitive' } },
                      { companyName: { contains: q, mode: 'insensitive' } },
                      { description: { contains: q, mode: 'insensitive' } },
                      { city: { contains: q, mode: 'insensitive' } },
                  ],
              }
            : {}),
    }

    let businesses: any[] = []
    let totalCount = 0
    try {
        const [rows, count] = await Promise.all([
            prisma.ad.findMany({
                where: whereClause,
                take: 48,
                orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                include: {
                    user: { select: { id: true, name: true, role: true, companyName: true, gstVerified: true } },
                },
            }),
            prisma.ad.count({ where: whereClause }),
        ])
        businesses = await attachSellerIdentitiesToAds(rows)
        totalCount = count
    } catch (err) {
        console.error('Error loading /businesses:', err)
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
                        'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, hsl(var(--bg-card)) 60%, rgba(29, 78, 216, 0.08) 100%)',
                    border: '1.5px solid rgba(16, 185, 129, 0.3)',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1.25rem',
                }}
            >
                <div style={{ maxWidth: '680px' }}>
                    <span
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontSize: '0.75rem',
                            fontWeight: 850,
                            padding: '0.28rem 0.75rem',
                            borderRadius: '999px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#047857',
                            marginBottom: '0.6rem',
                        }}
                    >
                        🏢 Direct Storefronts · Live Counter-Offer &amp; Sample Requests
                    </span>
                    <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.15rem)', fontWeight: 900, margin: '0 0 0.45rem' }}>
                        Verified Seller Businesses, Manufacturers &amp; Agencies
                    </h1>
                    <p style={{ margin: 0, color: 'hsl(var(--text-secondary))', fontSize: '0.94rem', lineHeight: 1.55 }}>
                        Connect directly with manufacturers, wholesalers, exporters, and service providers. Ask questions, request samples, or negotiate bulk pricing via structured deal cards.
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
                            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                        }}
                    >
                        + List Your Business
                    </Link>
                    <Link
                        href="/requirements"
                        className="btn btn-secondary"
                        style={{ fontWeight: 800, borderRadius: '12px', padding: '0.72rem 1.1rem' }}
                    >
                        🎯 View Buyer RFQs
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
                    marginBottom: '1.5rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: '0.75rem',
                    alignItems: 'end',
                }}
            >
                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Search Product / Company
                    </label>
                    <input
                        type="search"
                        name="q"
                        defaultValue={q}
                        placeholder="e.g. Packaging manufacturer, IT agency..."
                        className="mai-input"
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    />
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Business Role
                    </label>
                    <select
                        name="btype"
                        defaultValue={btype}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    >
                        <option value="">All Business Types</option>
                        {BUSINESS_TYPES.map(bt => (
                            <option key={bt.value} value={bt.value}>
                                {bt.icon} {bt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Category
                    </label>
                    <select
                        name="category"
                        defaultValue={category}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    >
                        <option value="">All Categories</option>
                        {CATEGORIES_DATA.map(c => (
                            <option key={c.name} value={c.name}>
                                {c.icon} {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        State / Hub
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

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ flex: 1, fontWeight: 850, borderRadius: '10px', padding: '0.58rem 1rem' }}
                    >
                        Filter ({totalCount})
                    </button>
                    {(q || category || state || btype || gstOnly) && (
                        <Link
                            href="/businesses"
                            className="btn btn-secondary"
                            style={{ borderRadius: '10px', padding: '0.58rem 0.85rem', fontWeight: 700 }}
                        >
                            Reset
                        </Link>
                    )}
                </div>
            </form>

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
                        No Businesses Listed in This Filter Yet
                    </h2>
                    <p style={{ color: 'hsl(var(--text-secondary))', maxWidth: '480px', margin: '0 auto 1.2rem', fontSize: '0.92rem' }}>
                        Are you a manufacturer, wholesaler, distributor, exporter, or service provider? List your business storefront free and receive direct inquiries &amp; RFQ invitations!
                    </p>
                    <Link
                        href="/dashboard/user/post?type=SELLER_BUSINESS"
                        className="btn btn-primary"
                        style={{
                            fontWeight: 850,
                            borderRadius: '12px',
                            padding: '0.75rem 1.4rem',
                            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                        }}
                    >
                        + List Your Business Free
                    </Link>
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
