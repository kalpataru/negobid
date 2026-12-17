import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Report Abuse & Grievance Redressal Policy',
    description:
        'Learn how to report fraudulent listings, prohibited items, copyright infringement, or user abuse on MyAdsIndia, and review our Grievance Officer details.',
    alternates: {
        canonical: `${BASE_URL}/report-abuse`,
    },
    openGraph: {
        title: 'Report Abuse & Grievance Policy | MyAdsIndia',
        description: 'Report suspicious advertisements or policy violations to the MyAdsIndia Trust & Safety team.',
        url: `${BASE_URL}/report-abuse`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Report Abuse Policy', item: `${BASE_URL}/report-abuse` },
])

export default function ReportAbusePage() {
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
                        Report Abuse &amp; <span style={{ color: 'hsl(var(--primary))' }}>Grievance Policy</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        How to flag suspicious listings, report intellectual property violations, and contact our Grievance Officer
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
                            1. How to Flag a Listing Immediately
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            Every advertisement detail page on MyAdsIndia features a <strong>&quot;🚩 Report This Advertisement&quot;</strong> button in the seller sidebar. Sign in to your account, select the violation category (Scam/Fraud, Duplicate Ad, Prohibited Item, Misleading Price, Already Sold, or Offensive Content), add optional details, and submit. Listings that receive multiple community reports are automatically paused pending human moderator inspection.
                        </p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            2. Reporting Intellectual Property or Copyright Infringement
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            If you are a brand owner or copyright holder and believe a listing on MyAdsIndia infringes your intellectual property rights, email a takedown notice to <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>info@myadsindia.com</a> including the exact URL of the advertisement, proof of ownership or authorization, and your contact details.
                        </p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            3. Law Enforcement &amp; Regulatory Cooperation
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            MyAdsIndia cooperates fully with Indian law enforcement agencies and cyber crime cells in accordance with the Information Technology Act, 2000 and the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.
                        </p>
                    </section>

                    <section style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 850, margin: '0 0 0.5rem 0' }}>
                            Statutory Grievance Redressal Officer (IT Rules 2021 &amp; DPDP Act 2023)
                        </h2>
                        <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0' }}>
                            In accordance with Rule 3(2) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the Digital Personal Data Protection Act, 2023, formal abuse reports, IP notices, or unresolved complaints may be addressed to:
                        </p>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <div>🏢 <strong>Legal Operator:</strong> Biraja Infotech Pvt. Ltd. (operating MyAdsIndia – myadsindia.com)</div>
                            <div>📍 <strong>Registered Office:</strong> Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha, India</div>
                            <div>📞 <strong>Telephone:</strong> <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))' }}>0674 356 5833</a> (Mon–Sat, 9 AM – 6 PM IST)</div>
                            <div>📧 <strong>Grievance Email:</strong> <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))' }}>info@myadsindia.com</a></div>
                            <div>⏱️ <strong>Statutory SLA:</strong> Acknowledgment within 24 hours; resolution within 15 days (within 24–36 hours for emergency legal or non-consensual content takedowns under IT Rules).</div>
                            <div>🚨 <strong>National Cyber Fraud Emergency:</strong> Dial <strong>1930</strong> or file at <strong>cybercrime.gov.in</strong> for banking/UPI fraud.</div>
                        </div>
                    </section>

                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <Link href="/contact" className="btn btn-primary btn-sm">📬 Submit a Report via Contact Form</Link>
                        <Link href="/safety" className="btn btn-secondary btn-sm">🛡️ Safety Guidelines</Link>
                        <Link href="/prohibited-items" className="btn btn-secondary btn-sm">🚫 Prohibited Items</Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
