import type { Metadata } from 'next'
import Link from 'next/link'
import { BASE_URL, getBreadcrumbSchema } from '@/lib/seo'
import { CATEGORIES_DATA } from '@/lib/categories-data'
import { slugify } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Post Buyer Requirement (RFQ) or List Your Business Free',
    description:
        'Choose your NegoBid listing mode: Post a Buyer Requirement to receive competitive bids with masked phone privacy, or List Your Business to receive inquiries, sample requests, and counter-offers.',
    alternates: { canonical: `${BASE_URL}/post-free-ad` },
}

const breadcrumb = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Post Requirement or Business', item: `${BASE_URL}/post-free-ad` },
])

export default function PostFreeAdLandingPage() {
    return (
        <div className="container" style={{ padding: '2.4rem 1rem 4rem', maxWidth: '1360px' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
            />

            <div style={{ textAlign: 'center', marginBottom: '2.2rem' }}>
                <span
                    className="badge"
                    style={{
                        display: 'inline-flex',
                        background: 'hsl(var(--primary) / 0.12)',
                        color: 'hsl(var(--primary))',
                        fontWeight: 850,
                        fontSize: '0.76rem',
                        padding: '0.32rem 0.9rem',
                        marginBottom: '0.75rem',
                    }}
                >
                    ⚡ NegoBid Two-Way Deal Engine · Free to Start
                </span>
                <h1
                    style={{
                        fontSize: 'clamp(1.75rem, 4vw, 2.6rem)',
                        fontWeight: 900,
                        letterSpacing: '-0.03em',
                        margin: '0 auto 0.65rem',
                        maxWidth: '760px',
                    }}
                >
                    Strictly Two Powerful Ways to Close Deals
                </h1>
                <p
                    style={{
                        margin: '0 auto',
                        maxWidth: '650px',
                        color: 'hsl(var(--text-secondary))',
                        fontSize: '0.98rem',
                        lineHeight: 1.6,
                    }}
                >
                    Unlike cluttered classifieds or spam-heavy lead directories, NegoBid gives buyers privacy-protected reverse bidding and gives sellers interactive, negotiable storefronts.
                </p>
            </div>

            {/* Strictly Two Modes Grid */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                    gap: '1.35rem',
                    marginBottom: '2.5rem',
                }}
            >
                {/* Mode 1: Buyer Requirement */}
                <div
                    className="card"
                    style={{
                        padding: '1.85rem',
                        borderRadius: '20px',
                        border: '2px solid rgba(37, 99, 235, 0.35)',
                        background:
                            'linear-gradient(160deg, rgba(37, 99, 235, 0.08) 0%, hsl(var(--bg-card)) 65%)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.95rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span
                            style={{
                                fontSize: '0.74rem',
                                fontWeight: 850,
                                padding: '0.26rem 0.72rem',
                                borderRadius: '999px',
                                background: '#1d4ed8',
                                color: '#fff',
                            }}
                        >
                            MODE 1 · FOR BUYERS
                        </span>
                        <span style={{ fontSize: '1.9rem' }}>🎯</span>
                    </div>

                    <h2 style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
                        Post Your Requirement &amp; Get Competitive Bids
                    </h2>
                    <p style={{ margin: 0, color: 'hsl(var(--text-secondary))', fontSize: '0.92rem', lineHeight: 1.55 }}>
                        Post your requirements to get bids or directly negotiate with sellers — buy products and services from trusted sellers at the lowest price and better quality.
                    </p>

                    <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.86rem', lineHeight: 1.75, color: 'hsl(var(--text-primary))' }}>
                        <li><strong>🔒 Zero Spam Calls:</strong> Phone stays masked until you shortlist a bid</li>
                        <li><strong>📊 Side-by-Side Bid Matrix:</strong> Compare Unit Price, MOQ, Delivery Days &amp; GST</li>
                        <li><strong>📄 1-Click Deal Memo / PO:</strong> Award winning bid &amp; print instant Proforma PO</li>
                    </ul>

                    <Link
                        href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                        className="btn btn-secondary"
                        style={{
                            marginTop: 'auto',
                            width: '100%',
                            textAlign: 'center',
                            justifyContent: 'center',
                            fontWeight: 850,
                            padding: '0.85rem 1.2rem',
                            borderRadius: '12px',
                            background: 'hsl(var(--secondary))',
                            color: '#ffffff',
                            borderColor: 'hsl(var(--secondary))',
                        }}
                    >
                        🎯 Post Buyer Requirement Free &rarr;
                    </Link>
                </div>

                {/* Mode 2: Seller Business */}
                <div
                    className="card"
                    style={{
                        padding: '1.85rem',
                        borderRadius: '20px',
                        border: '2px solid hsl(25 95% 53% / 0.35)',
                        background:
                            'linear-gradient(160deg, hsl(25 95% 53% / 0.09) 0%, #ffffff 65%)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.95rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span
                            style={{
                                fontSize: '0.74rem',
                                fontWeight: 850,
                                padding: '0.26rem 0.72rem',
                                borderRadius: '999px',
                                background: 'hsl(var(--primary))',
                                color: '#fff',
                            }}
                        >
                            MODE 2 · FOR SELLERS &amp; AGENCIES
                        </span>
                        <span style={{ fontSize: '1.9rem' }}>🏢</span>
                    </div>

                    <h2 style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
                        List Your Business &amp; Display Products/Services
                    </h2>
                    <p style={{ margin: 0, color: 'hsl(var(--text-secondary))', fontSize: '0.92rem', lineHeight: 1.55 }}>
                        List your business and display products or services, bid for buyers&apos; posted requirements, and grow your revenue and profit at 0% commission.
                    </p>

                    <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.86rem', lineHeight: 1.75, color: 'hsl(var(--text-primary))' }}>
                        <li><strong>✅ GST &amp; Role Trust Badges:</strong> Manufacturer, Wholesaler, Exporter or Agency</li>
                        <li><strong>🤝 Live Counter-Offer Cards:</strong> Negotiate Price, Qty, Delivery &amp; Terms in chat</li>
                        <li><strong>🌍 India + Global Ready:</strong> Set Pan-India or Global Export coverage &amp; currency</li>
                    </ul>

                    <Link
                        href="/dashboard/user/post?type=SELLER_BUSINESS"
                        className="btn btn-primary"
                        style={{
                            marginTop: 'auto',
                            width: '100%',
                            textAlign: 'center',
                            justifyContent: 'center',
                            fontWeight: 850,
                            padding: '0.85rem 1.2rem',
                            borderRadius: '12px',
                        }}
                    >
                        🏢 List Business &amp; Products Free &rarr;
                    </Link>
                </div>
            </div>

            {/* High-Velocity Categories Quick Access */}
            <div className="card" style={{ padding: '1.5rem', borderRadius: '18px' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 850, margin: '0 0 0.85rem' }}>
                    Popular B2B &amp; Commercial Categories on NegoBid
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {CATEGORIES_DATA.slice(0, 14).map(c => (
                        <Link
                            key={c.name}
                            href={`/ads/category/${slugify(c.name)}`}
                            style={{
                                padding: '0.4rem 0.8rem',
                                borderRadius: '999px',
                                border: '1px solid hsl(var(--border))',
                                background: 'hsl(var(--bg-surface))',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                textDecoration: 'none',
                                color: 'hsl(var(--text-primary))',
                            }}
                        >
                            {c.icon} {c.name}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    )
}
