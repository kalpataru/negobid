import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Advertisement Posting Guidelines',
    description:
        'Official advertisement posting guidelines for NegoBid. Learn about our 5 free ads/month quota, 3–120 character titles, up to 8 clear photos, 90-day validity, and marketplace quality standards.',
    alternates: {
        canonical: `${BASE_URL}/guidelines`,
    },
    openGraph: {
        title: 'Advertisement Posting Guidelines | NegoBid',
        description: 'Quality rules, monthly quotas, and best practices for publishing classified ads on NegoBid.',
        url: `${BASE_URL}/guidelines`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Posting Guidelines', item: `${BASE_URL}/guidelines` },
])

export default function PostingGuidelinesPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            <section
                style={{
                    padding: '3.25rem 1rem 2.75rem',
                    background: 'radial-gradient(ellipse at 50% -20%, hsl(var(--primary) / 0.12), transparent 70%), hsl(var(--bg-surface))',
                    borderBottom: '1px solid hsl(var(--border))',
                    textAlign: 'center',
                }}
            >
                <div className="container" style={{ maxWidth: '850px' }}>
                    <h1 style={{ fontSize: 'clamp(1.9rem, 4.5vw, 2.75rem)', fontWeight: 900, letterSpacing: '-0.03em', marginBottom: '0.6rem' }}>
                        Advertisement Posting <span style={{ color: 'hsl(var(--primary))' }}>Guidelines</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Last Updated: <strong style={{ color: 'hsl(var(--text-primary))' }}>November 2026</strong> • Standards to get your classified ads approved quickly and attract genuine local buyers
                    </p>
                </div>
            </section>

            <div className="container" style={{ maxWidth: '900px', padding: '2.75rem 1rem 5rem' }}>
                <div
                    className="card"
                    style={{
                        padding: 'clamp(1.5rem, 4vw, 2.75rem)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2rem',
                        lineHeight: 1.75,
                        fontSize: '0.94rem',
                        borderRadius: 'var(--radius-xl)',
                    }}
                >
                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            1. Clear &amp; Accurate Ad Titles (3–120 Characters)
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li>Titles must be between <strong>3 and 120 characters</strong> and clearly identify the item, property, job role, or service offered.</li>
                            <li>Include brand, model, variant, or locality for stronger buyer search visibility (e.g., <em>&quot;iPhone 15 128GB Blue – Under Warranty&quot;</em> or <em>&quot;2BHK Semi-Furnished Flat for Rent in Baramunda&quot;</em>).</li>
                            <li>Do not put mobile numbers, external website URLs, ALL-CAPS shouting, or repeated punctuation (e.g., <em>&quot;!!!!!&quot;</em>) in the title.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            2. Honest &amp; Informative Descriptions
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li>Clearly state the item&apos;s physical condition, purchase year, warranty/invoice availability, included accessories, and pickup neighborhood.</li>
                            <li>You can use the one-tap highlight chips in the Post Ad studio to speed up writing while keeping details accurate.</li>
                            <li>Do not copy-paste duplicate descriptions across multiple ads or stuff unrelated brand names into your listing text.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            3. Correct Category, Location &amp; Realistic INR Pricing
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li>Choose the single most accurate category and the exact Indian State/UT and City where buyers can inspect or receive the item/service.</li>
                            <li>Enter the genuine asking price in Indian Rupees (INR). Leave blank only when <strong>Contact for Price</strong> applies (e.g., custom services or jobs), or toggle <strong>Free Item</strong> when giving an item away at ₹0.</li>
                            <li>Misleading ₹1 or ₹10 bait prices on vehicles, electronics, or real estate are automatically flagged as spam.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            4. Photo &amp; Image Standards (Up to 5 Free / Up to 10 HD on Paid Plans)
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li>Upload up to <strong>5 original, well-lit photographs</strong> on Starter Free (or up to <strong>6 HD photos on Smart Seller, 8 HD photos on Pro Seller, and 10 HD photos on Business Hub</strong>) showing the actual item—your first image serves as the cover thumbnail.</li>
                            <li>Do not upload watermarked screenshots stolen from other portals, QR payment codes, or offensive/explicit imagery.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            5. Free Storefront &amp; RFQ Quotas, No Duplicates &amp; 90-Day Lifecycle
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li>Every member receives a free Business Storefront, <strong>25 Starter RFQ Bid Credits</strong>, and up to <strong>4 concurrent live product/RFQ listings</strong> (2 new posts every rolling 30 days). Growing manufacturers, wholesalers, and exporters who need larger product catalogs, additional Bid Credits, Privacy Shield, or top Spotlight visibility can upgrade to <Link href="/pricing" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Smart Seller (₹149/mo), Pro Seller (₹299/mo), or Business Hub (₹499/mo)</Link>.</li>
                            <li>Posting duplicate or near-identical ads for the same item or service is automatically blocked—instead, edit or boost your existing listing.</li>
                            <li>Approved advertisements remain active for <strong>90 days</strong> and can be edited, marked as SOLD, boosted (₹99), or renewed free of charge from your <Link href="/dashboard/user/ads" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>My Listings</Link> dashboard.</li>
                        </ul>
                    </section>

                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
                        <Link href="/prohibited-items" className="btn btn-secondary btn-sm">🚫 Prohibited Items Policy</Link>
                        <Link href="/moderation-policy" className="btn btn-secondary btn-sm">🛡️ Content Moderation Policy</Link>
                        <Link href="/pricing" className="btn btn-secondary btn-sm">💎 Seller Plans &amp; Boosts</Link>
                        <Link href="/safety" className="btn btn-secondary btn-sm">🔒 Safety Guidelines</Link>
                        <Link href="/dashboard/user/post" className="btn btn-primary btn-sm">+ Post Free Ad</Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
