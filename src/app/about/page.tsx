import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'About NegoBid – Two-Way Buyer RFQ Bidding & Seller Business Marketplace',
    description:
        'Learn how NegoBid (owned and operated by Biraja Infotech Pvt. Ltd.) connects verified business owners, manufacturers, wholesalers, and agencies with procurement buyers via reverse bidding and structured negotiation.',
    alternates: {
        canonical: `${BASE_URL}/about`,
    },
    openGraph: {
        title: 'About NegoBid | Two-Way RFQ Bidding & Business Negotiation Network',
        description:
            'Eliminating spam buy-leads with privacy-first buyer requirement bidding and negotiable seller product storefronts.',
        url: `${BASE_URL}/about`,
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'About NegoBid',
        description:
            'Two-way Buyer Requirement Bidding & Verified Seller Business Marketplace.',
    },
}

const aboutPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About NegoBid (Biraja Infotech Pvt. Ltd.)',
    description:
        'India-first, global-ready two-way buyer requirement bidding and verified seller business negotiation platform operated by Biraja Infotech Pvt. Ltd.',
    url: `${BASE_URL}/about`,
}

const aboutBreadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'About NegoBid', item: `${BASE_URL}/about` },
])

export default function AboutPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPageSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutBreadcrumbSchema) }}
            />

            {/* Hero */}
            <section
                style={{
                    padding: '3.5rem 1rem 3rem',
                    background:
                        'radial-gradient(ellipse at 50% -20%, hsl(25 95% 53% / 0.14), transparent 70%), #ffffff',
                    borderBottom: '1px solid hsl(var(--border))',
                    textAlign: 'center',
                }}
            >
                <div className="container" style={{ maxWidth: '1160px' }}>
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.38rem 1rem',
                            borderRadius: '999px',
                            background: 'hsl(var(--primary) / 0.11)',
                            border: '1px solid hsl(var(--primary) / 0.25)',
                            color: '#c2410c',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            marginBottom: '1.2rem',
                        }}
                    >
                        <span>🤝</span>
                        <span>India-First · Global-Ready Two-Way Deal Marketplace</span>
                    </div>

                    <h1
                        style={{
                            fontSize: 'clamp(2rem, 4.8vw, 3.2rem)',
                            fontWeight: 900,
                            letterSpacing: '-0.03em',
                            lineHeight: 1.14,
                            marginBottom: '1rem',
                        }}
                    >
                        Built for Structured Bidding &amp;{' '}
                        <span className="text-gradient">Real Business Negotiation</span>
                    </h1>

                    <p
                        style={{
                            fontSize: 'clamp(0.98rem, 2vw, 1.14rem)',
                            color: 'hsl(var(--text-secondary))',
                            maxWidth: '740px',
                            margin: '0 auto 2rem',
                            lineHeight: 1.6,
                        }}
                    >
                        Traditional B2B portals monetize spam by selling a buyer&apos;s phone number simultaneously to 10 sellers while leaving seller catalogs static. NegoBid replaces noisy lead-selling with verified seller product storefronts, privacy-protected RFQ bidding, and structured counter-offers.
                    </p>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))',
                            gap: '0.9rem',
                        }}
                    >
                        {[
                            { value: '2 Engines', label: 'Seller Catalogs + Buyer RFQs', icon: '⚡' },
                            { value: '0 Spam Calls', label: 'Masked RFQ Phone Privacy', icon: '🔒' },
                            { value: '36 States', label: '200+ Indian Hubs + Export', icon: '🗺️' },
                            { value: '0% Brokerage', label: 'Direct B2B Deal Closing', icon: '📄' },
                        ].map(stat => (
                            <div key={stat.label} className="card" style={{ padding: '1.15rem', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>{stat.icon}</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'hsl(var(--primary))' }}>
                                    {stat.value}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
                                    {stat.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Two Core Engines */}
            <section className="container" style={{ padding: '3rem 1rem', maxWidth: '1320px' }}>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                        gap: '1.35rem',
                        marginBottom: '2.5rem',
                    }}
                >
                    <div
                        className="card"
                        style={{
                            padding: '1.85rem',
                            borderTop: '4px solid hsl(var(--primary))',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.75rem',
                        }}
                    >
                        <span style={{ fontSize: '0.74rem', fontWeight: 900, color: '#c2410c', letterSpacing: '0.04em' }}>
                            🏢 FOR BUSINESS OWNERS &amp; SELLERS
                        </span>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 900, margin: 0 }}>
                            List Business &amp; Product Details + Bid on Live RFQs
                        </h2>
                        <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.65 }}>
                            Manufacturers, wholesalers, distributors, exporters, and service agencies publish their company details, 15-digit GSTIN badge, MOQ, dispatch lead time, and product offerings—and submit competitive bids on active buyer requirements.
                        </p>
                        <Link
                            href="/dashboard/user/post?type=SELLER_BUSINESS"
                            className="btn btn-primary btn-sm"
                            style={{ alignSelf: 'flex-start', marginTop: '0.35rem', fontWeight: 850 }}
                        >
                            + List Business &amp; Products &rarr;
                        </Link>
                    </div>

                    <div
                        className="card"
                        style={{
                            padding: '1.85rem',
                            borderTop: '4px solid hsl(var(--secondary))',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.75rem',
                        }}
                    >
                        <span style={{ fontSize: '0.74rem', fontWeight: 900, color: 'hsl(var(--secondary))', letterSpacing: '0.04em' }}>
                            🎯 FOR BUYERS &amp; PROCUREMENT TEAMS
                        </span>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 900, margin: 0 }}>
                            Search Sellers/Products or Post Requirements for Bids
                        </h2>
                        <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.65 }}>
                            Search verified sellers and products directly to request samples or send structured Counter-Offer Deal Cards—or post a Buyer Requirement (RFQ) with masked phone privacy and award the best bid to generate a printable Proforma PO.
                        </p>
                        <Link
                            href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                            className="btn btn-secondary btn-sm"
                            style={{ alignSelf: 'flex-start', marginTop: '0.35rem', fontWeight: 850, borderColor: 'hsl(var(--secondary))', color: 'hsl(var(--secondary))' }}
                        >
                            + Post Buyer Requirement &rarr;
                        </Link>
                    </div>
                </div>

                {/* Company Details */}
                <div className="card" style={{ padding: '1.75rem', borderRadius: '18px' }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 900, marginBottom: '0.65rem' }}>
                        Corporate &amp; Operating Entity
                    </h2>
                    <p style={{ fontSize: '0.9rem', lineHeight: 1.65, marginBottom: '0.6rem' }}>
                        <strong>NegoBid (negobid.com)</strong> is owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong>, headquartered at Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar – 751003, Odisha, India.
                    </p>
                    <p style={{ fontSize: '0.88rem', lineHeight: 1.6, margin: 0 }}>
                        For partnership, enterprise onboarding, or support inquiries, reach our team at{' '}
                        <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))', fontWeight: 800 }}>
                            support@negobid.com
                        </a>{' '}
                        or visit our <Link href="/contact" style={{ color: 'hsl(var(--primary))', fontWeight: 800 }}>Contact Page</Link>.
                    </p>
                </div>
            </section>
        </div>
    )
}
