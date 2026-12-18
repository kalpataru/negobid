import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import AdCard from '@/components/ad-card'
import { CATEGORIES_DATA, B2B_PRIORITY_SET } from '@/lib/categories-data'
import { indianStates } from '@/lib/india-data'
import { attachSellerIdentitiesToAds } from '@/lib/seller-identity'
import { BASE_URL } from '@/lib/seo'
import { ensureMarketplaceDemoSeed } from '@/lib/demo-marketplace-seed'

export const metadata: Metadata = {
    title: 'Live Buyer Requirements (RFQs) Open for Bidding',
    description:
        'Browse verified buyer requirements and procurement RFQs across India and globally on NegoBid. Submit structured seller bids with unit price, delivery days, MOQ, and GST terms.',
    alternates: { canonical: `${BASE_URL}/requirements` },
}

export const dynamic = 'force-dynamic'

export default async function BuyerRequirementsBoardPage({
    searchParams,
}: {
    searchParams: Promise<{ category?: string; state?: string; q?: string; gst?: string; status?: string }>
}) {
    const sp = await searchParams
    const category = (sp.category || '').trim()
    const state = (sp.state || '').trim()
    const q = (sp.q || '').trim()
    const gstOnly = sp.gst === '1'
    const openOnly = sp.status !== 'all'

    const whereClause: any = {
        status: 'ACTIVE',
        deletedAt: null,
        listingType: 'BUYER_REQUIREMENT',
        ...(category ? { category } : {}),
        ...(state ? { state } : {}),
        ...(gstOnly ? { requireGstSeller: true } : {}),
        ...(openOnly ? { awardedBidId: null } : {}),
        ...(q
            ? {
                  OR: [
                      { title: { contains: q, mode: 'insensitive' } },
                      { description: { contains: q, mode: 'insensitive' } },
                      { city: { contains: q, mode: 'insensitive' } },
                  ],
              }
            : {}),
    }

    let rfqs: any[] = []
    let totalCount = 0
    try {
        await ensureMarketplaceDemoSeed()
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
        rfqs = await attachSellerIdentitiesToAds(rows)
        totalCount = count
    } catch (err) {
        console.error('Error loading /requirements:', err)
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
                        'linear-gradient(135deg, hsl(220 85% 50% / 0.08) 0%, #ffffff 58%, hsl(25 95% 53% / 0.06) 100%)',
                    border: '1.5px solid hsl(220 85% 50% / 0.25)',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1.25rem',
                }}
            >
                <div style={{ maxWidth: '720px' }}>
                    <span
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontSize: '0.74rem',
                            fontWeight: 850,
                            padding: '0.28rem 0.78rem',
                            borderRadius: '999px',
                            background: 'hsl(220 85% 50% / 0.12)',
                            color: 'hsl(var(--secondary))',
                            letterSpacing: '0.03em',
                            marginBottom: '0.6rem',
                        }}
                    >
                        LIVE PROCUREMENT BOARD · MASKED BUYER PRIVACY
                    </span>
                    <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.15rem)', fontWeight: 900, margin: '0 0 0.45rem' }}>
                        Buyers&apos; Posted Requirements Open for Bids
                    </h1>
                    <p style={{ margin: 0, color: 'hsl(var(--text-secondary))', fontSize: '0.94rem', lineHeight: 1.55 }}>
                        <strong>Sellers:</strong> Bid on buyers&apos; posted requirements to win orders and grow your revenue and profit.{' '}
                        <strong>Buyers:</strong> Post your requirements to get competitive bids from trusted sellers for the lowest price and better quality.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <Link
                        href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                        className="btn btn-primary"
                        style={{ fontWeight: 850, borderRadius: '12px', padding: '0.72rem 1.25rem' }}
                    >
                        + Post Buyer Requirement
                    </Link>
                    <Link
                        href="/businesses"
                        className="btn btn-secondary"
                        style={{ fontWeight: 800, borderRadius: '12px', padding: '0.72rem 1.1rem' }}
                    >
                        🏢 Browse Businesses
                    </Link>
                </div>
            </div>

            {/* Filter Bar */}
            <form
                method="GET"
                action="/requirements"
                className="card"
                style={{
                    padding: '1rem 1.15rem',
                    borderRadius: '16px',
                    marginBottom: '1.5rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem',
                    alignItems: 'end',
                }}
            >
                <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.3rem' }}>
                        Search Keyword / Specs
                    </label>
                    <input
                        type="search"
                        name="q"
                        defaultValue={q}
                        placeholder="e.g. Corrugated boxes, Cotton T-shirts, App dev..."
                        className="mai-input"
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    />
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
                        Delivery State
                    </label>
                    <select
                        name="state"
                        defaultValue={state}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1px solid hsl(var(--border))' }}
                    >
                        <option value="">All India &amp; Global</option>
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
                        Filter RFQs ({totalCount})
                    </button>
                    {(q || category || state || gstOnly) && (
                        <Link
                            href="/requirements"
                            className="btn btn-secondary"
                            style={{ borderRadius: '10px', padding: '0.58rem 0.85rem', fontWeight: 700 }}
                        >
                            Reset
                        </Link>
                    )}
                </div>
            </form>

            {rfqs.length === 0 ? (
                <div
                    className="card"
                    style={{
                        padding: '3rem 1.5rem',
                        textAlign: 'center',
                        borderRadius: '18px',
                    }}
                >
                    <div style={{ fontSize: '2.6rem', marginBottom: '0.6rem' }}>🎯</div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 850, margin: '0 0 0.45rem' }}>
                        No Matching Buyer Requirements Yet
                    </h2>
                    <p style={{ color: 'hsl(var(--text-secondary))', maxWidth: '480px', margin: '0 auto 1.2rem', fontSize: '0.92rem' }}>
                        Need bulk products, custom packaging, raw materials, or B2B agency quotes? Post the first requirement in this filter and let verified sellers bid!
                    </p>
                    <Link
                        href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                        className="btn btn-primary"
                        style={{ fontWeight: 850, borderRadius: '12px', padding: '0.75rem 1.4rem' }}
                    >
                        + Post Your Requirement Free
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
                    {rfqs.map((ad, idx) => (
                        <AdCard key={ad.id} ad={ad} index={idx} />
                    ))}
                </div>
            )}
        </div>
    )
}
