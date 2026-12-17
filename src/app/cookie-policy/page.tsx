import Link from 'next/link'
import type { Metadata } from 'next'
import CookieTriggerBtn from '@/components/cookie-trigger-btn'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Cookie Policy',
    description:
        'Read the MyAdsIndia Cookie Policy. Understand how we use essential, Razorpay payment security, analytics, and Google AdSense cookies, and manage your consent preferences.',
    alternates: {
        canonical: `${BASE_URL}/cookie-policy`,
    },
    openGraph: {
        title: 'Cookie Policy | MyAdsIndia',
        description: 'Transparent information about cookies, local storage, payment security, analytics, and Google AdSense technologies used on MyAdsIndia.',
        url: `${BASE_URL}/cookie-policy`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Cookie Policy', item: `${BASE_URL}/cookie-policy` },
])

export default function CookiePolicyPage() {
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
                        Cookie <span style={{ color: 'hsl(var(--primary))' }}>Policy</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Last Updated: <strong style={{ color: 'hsl(var(--text-primary))' }}>November 2026</strong> • Version 3.0 • Google Consent Mode v2 &amp; DPDP Act 2023 Compliant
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
                            1. What Are Cookies &amp; Local Storage?
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            Cookies are small text files stored by your browser when you visit a website. Browser <code>localStorage</code> saves non-sensitive interface preferences (such as dark/light theme, recently viewed ads, and your cookie consent status) directly on your device. MyAdsIndia uses these technologies to keep your account secure, process optional upgrades safely, remember your preferences, and measure website performance.
                        </p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))' }}>
                            2. Categories of Cookies &amp; Storage We Use
                        </h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-md)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 800 }}>
                                    🔒 Strictly Necessary &amp; Authentication Cookies (Always Active)
                                </h3>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>
                                    Required for encrypted session login (HTTP-only JWT session cookies), CSRF protection, abuse rate-limiting, and core member features such as posting ads, sending offers, saving favorites, and messaging sellers.
                                </p>
                            </div>

                            <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-md)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 800 }}>
                                    💳 Payment Gateway &amp; Fraud-Prevention Cookies (Razorpay)
                                </h3>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>
                                    Loaded strictly when you initiate an optional paid upgrade (such as a ₹99 Featured Spotlight Boost, ₹99 Privacy Shield, Smart Seller ₹149/mo, Pro Seller ₹299/mo, or Business Hub ₹499/mo plan). Razorpay (<code>checkout.razorpay.com</code>) sets security and device-risk identifiers required for PCI-DSS Level 1 payment authentication and RBI two-factor compliance.
                                </p>
                            </div>

                            <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-md)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 800 }}>
                                    ⚙️ Functional &amp; Preference Storage
                                </h3>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>
                                    Stores your display theme (<code>light</code> or <code>dark</code>), cookie consent choice (<code>cookie_consent</code>), and your last 10 viewed listings (<code>recently_viewed_ads</code>) in browser <code>localStorage</code>.
                                </p>
                            </div>

                            <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-md)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 800 }}>
                                    📊 Analytics &amp; Performance Measurement
                                </h3>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>
                                    We use Google Analytics 4 (GA4) and Cloudflare Web Analytics to measure aggregated visitor counts, popular categories, and Core Web Vitals. Selecting <strong>&quot;Essential Only&quot;</strong> updates Google Consent Mode v2 (<code>analytics_storage: denied</code>) to restrict optional analytics cookies.
                                </p>
                            </div>

                            <div style={{ padding: '1.15rem', borderRadius: 'var(--radius-md)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 800 }}>
                                    🎯 Third-Party Advertising Cookies (Google AdSense &amp; DoubleClick)
                                </h3>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>
                                    Third-party vendors, including Google, use cookies (such as the DoubleClick DART cookie) to serve ads based on a user&apos;s prior visits to MyAdsIndia or other websites on the internet. Google&apos;s use of advertising cookies enables it and its partners to serve relevant ads while keeping our standard classifieds free. You may opt out of personalized advertising at any time by choosing &quot;Essential Only&quot; below, visiting{' '}
                                    <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                                        Google Ads Settings
                                    </a>,{' '}
                                    <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                                        Google Advertising Privacy &amp; Terms
                                    </a>, or{' '}
                                    <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                                        www.aboutads.info/choices
                                    </a>.
                                </p>
                            </div>
                        </div>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            3. Managing Your Cookie Consent Preferences
                        </h2>
                        <p style={{ margin: '0 0 1rem 0', color: 'hsl(var(--text-secondary))' }}>
                            You can review, grant, or withdraw your optional cookie consent on MyAdsIndia at any time using the button below (or via the &quot;Cookie Preferences&quot; link in our website footer), or by clearing cookies in your browser settings.
                        </p>
                        <CookieTriggerBtn
                            label="🍪 Open Cookie Consent Preferences"
                            style={{
                                display: 'inline-block',
                                background: 'linear-gradient(135deg, hsl(25 95% 53%), hsl(15 90% 50%))',
                                color: '#ffffff',
                                padding: '0.65rem 1.35rem',
                                borderRadius: '10px',
                                fontWeight: 800,
                                fontSize: '0.88rem',
                                boxShadow: '0 4px 12px rgba(255, 107, 0, 0.25)',
                            }}
                        />
                    </section>

                    <section style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.5rem 0' }}>Contact Our Privacy &amp; Grievance Team</h2>
                        <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0' }}>
                            If you have questions about how cookies, consent signals, or local storage are used on MyAdsIndia, contact us:
                        </p>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                            <div>🏢 <strong>Legal Operator:</strong> Biraja Infotech Pvt. Ltd. (operating MyAdsIndia – myadsindia.com)</div>
                            <div>📍 <strong>Registered Office:</strong> Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha, India</div>
                            <div>📞 <strong>Phone:</strong> <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))' }}>0674 356 5833</a></div>
                            <div>📧 <strong>Email:</strong> <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))' }}>info@myadsindia.com</a></div>
                        </div>
                    </section>

                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <Link href="/privacy" className="btn btn-secondary btn-sm">🔒 Privacy Policy</Link>
                        <Link href="/terms" className="btn btn-secondary btn-sm">⚖️ Terms &amp; Conditions</Link>
                        <Link href="/refund-policy" className="btn btn-secondary btn-sm">💳 Refund Policy</Link>
                        <Link href="/contact" className="btn btn-secondary btn-sm">📬 Contact Us</Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
