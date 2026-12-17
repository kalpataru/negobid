import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Content Moderation Policy',
    description:
        'Learn how MyAdsIndia moderates user-submitted classified advertisements through automated quality checks, anti-scam filters, human review, AdSense publisher safety gates, and community reporting.',
    alternates: {
        canonical: `${BASE_URL}/moderation-policy`,
    },
    openGraph: {
        title: 'Content Moderation Policy | MyAdsIndia',
        description: 'How MyAdsIndia reviews, approves, flags, and removes user-generated classified listings.',
        url: `${BASE_URL}/moderation-policy`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Content Moderation Policy', item: `${BASE_URL}/moderation-policy` },
])

export default function ModerationPolicyPage() {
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
                        Content Moderation <span style={{ color: 'hsl(var(--primary))' }}>Policy</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Last Updated: <strong style={{ color: 'hsl(var(--text-primary))' }}>November 2026</strong> • Multi-layer automated &amp; human governance under IT Rules, 2021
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
                        gap: '1.85rem',
                        lineHeight: 1.75,
                        fontSize: '0.94rem',
                        borderRadius: 'var(--radius-xl)',
                    }}
                >
                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            1. Verified Member Gate for Posting &amp; Offers
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            To prevent automated bot spam and anonymous scams, every seller must verify their registered email address before publishing a classified advertisement, and buyers must sign in to their member account before sending price counter-offers or initiating in-app chat.
                        </p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            2. Pre-Submission Automated Quality &amp; Anti-Scam Engine
                        </h2>
                        <p style={{ margin: '0 0 0.65rem 0', color: 'hsl(var(--text-secondary))' }}>
                            Every new or edited listing is screened in real time before entering the database:
                        </p>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                            <li><strong>Structural Quality Validation:</strong> Enforces clear title boundaries (3–120 characters), valid Indian State/City taxonomy, photo upload limits (up to 8 verified images), and realistic category pricing.</li>
                            <li><strong>Duplicate &amp; Quota Enforcement:</strong> Blocks duplicate or near-identical active listings from the same seller and enforces free tier limits (2 free ads every 30 days, up to 4 live listings) fairly.</li>
                            <li><strong>Prohibited &amp; Fraud Pattern Shield:</strong> Automatically rejects listings containing banned items (weapons, narcotics, forged IDs, adult content, unregulated financial schemes) or scam patterns (UPI QR advance-fee traps, OTP solicitation, job registration fee demands).</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            3. Human Moderation &amp; Publisher Brand-Safety Controls
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            Listings placed in the moderation queue (<code>PENDING</code>) or flagged by risk heuristics are inspected by our Trust &amp; Safety moderators before public release. In strict compliance with Google Publisher / AdSense Policies and search quality guidelines, unapproved (<code>PENDING</code>), <code>REJECTED</code>, deleted, or expired (&gt;90 days) pages are excluded from XML sitemaps, served with <code>noindex</code> directives where applicable, and never render third-party display advertisements.
                        </p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            4. Community Reporting &amp; 3-Report Automatic Quarantine
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            Every public listing includes a <strong>&quot;🚩 Report This Advertisement&quot;</strong> button. If an active advertisement receives 3 or more independent community reports, it is automatically quarantined (<code>PENDING</code>) and hidden from public search results until a human moderator completes an investigation.
                        </p>
                    </section>

                    <section style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 850, margin: '0 0 0.5rem 0' }}>
                            5. Moderation Appeals &amp; Grievance Desk
                        </h2>
                        <p style={{ margin: '0 0 0.75rem 0', color: 'hsl(var(--text-secondary))', fontSize: '0.88rem' }}>
                            If your listing was paused or rejected in error, update it in your dashboard to align with our <Link href="/guidelines" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Posting Guidelines</Link> or contact our moderation &amp; grievance desk:
                        </p>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: '0.3rem', marginBottom: '0.9rem' }}>
                            <div>🏢 <strong>Legal Operator:</strong> Biraja Infotech Pvt. Ltd. (operating MyAdsIndia – myadsindia.com)</div>
                            <div>📍 <strong>Registered Office:</strong> Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha, India</div>
                            <div>📞 <strong>Phone:</strong> <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))' }}>0674 356 5833</a> (Mon–Sat, 9 AM – 6 PM IST)</div>
                            <div>📧 <strong>Email:</strong> <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))' }}>info@myadsindia.com</a></div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <Link href="/guidelines" className="btn btn-secondary btn-sm">📘 Posting Guidelines</Link>
                            <Link href="/prohibited-items" className="btn btn-secondary btn-sm">🚫 Prohibited Items</Link>
                            <Link href="/report-abuse" className="btn btn-primary btn-sm">🚩 Report Abuse Policy</Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
