import Link from 'next/link'
import type { Metadata } from 'next'
import CookieTriggerBtn from '@/components/cookie-trigger-btn'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Privacy Policy',
    description: 'Read the NegoBid Privacy Policy. Learn how we safeguard your personal data, Razorpay payment security, and Google AdSense privacy in compliance with the DPDP Act 2023 and IT Rules 2021.',
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    alternates: {
        canonical: 'https://negobid.com/privacy',
    },
    openGraph: {
        title: 'Privacy Policy | NegoBid',
        description: 'Learn how NegoBid safeguards your personal data, payment security, and privacy.',
        url: 'https://negobid.com/privacy',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Privacy Policy | NegoBid',
        description: 'Learn how NegoBid safeguards your personal data, payment security, and privacy.',
    },
}

const privacyBreadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Privacy Policy', item: `${BASE_URL}/privacy` },
])

export default function PrivacyPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(privacyBreadcrumbSchema) }}
            />
            {/* ── Page Header ── */}
            <section style={{
                padding: '3.5rem 1rem 3rem',
                background: 'radial-gradient(ellipse at 50% -20%, hsl(var(--primary) / 0.12), transparent 70%), hsl(var(--bg-surface))',
                borderBottom: '1px solid hsl(var(--border))',
                textAlign: 'center'
            }}>
                <div className="container" style={{ maxWidth: '850px' }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.35rem 0.9rem',
                        borderRadius: 'var(--radius-full)',
                        background: 'hsl(var(--primary) / 0.1)',
                        border: '1px solid hsl(var(--primary) / 0.25)',
                        color: 'hsl(var(--primary))',
                        fontWeight: 750,
                        fontSize: '0.82rem',
                        marginBottom: '1rem'
                    }}>
                        <span>🔒</span>
                        <span>Data Protection &amp; Privacy Governance</span>
                    </div>

                    <h1 style={{
                        fontSize: 'clamp(2rem, 4.5vw, 3rem)',
                        fontWeight: 900,
                        letterSpacing: '-0.03em',
                        marginBottom: '0.75rem'
                    }}>
                        Privacy <span style={{ color: 'hsl(var(--primary))' }}>Policy</span>
                    </h1>

                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Last Updated: <strong style={{ color: 'hsl(var(--text-primary))' }}>November 2026</strong> • Version 3.0 • Compliant with Indian DPDP Act 2023, IT Rules 2021 &amp; Google Consent Mode v2
                    </p>
                </div>
            </section>

            {/* ── Main Content Area ── */}
            <div className="container" style={{ maxWidth: '920px', padding: '3rem 1rem 5rem' }}>

                {/* ── Privacy At A Glance Box ── */}
                <div className="card" style={{
                    padding: '2rem',
                    marginBottom: '2.5rem',
                    background: 'linear-gradient(135deg, hsl(var(--primary) / 0.06) 0%, hsl(var(--secondary) / 0.04) 100%)',
                    border: '1px solid hsl(var(--primary) / 0.2)',
                    borderRadius: 'var(--radius-xl)'
                }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>⚡</span> Privacy At A Glance
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem' }}>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>🚫 Zero Data Selling</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>We never sell or rent your personal identity, email, or phone number to data brokers.</p>
                        </div>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>💳 PCI-DSS Payment Safety</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>Payments run via Razorpay; NegoBid never sees or stores card numbers, CVVs, or UPI PINs.</p>
                        </div>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>🗑️ Right To Erasure</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>Control phone visibility, edit or delete your ads anytime, or request full account erasure.</p>
                        </div>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>⚖️ Statutory Compliance</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>Aligned with India&apos;s DPDP Act 2023, IT Act Section 79, and Google Publisher Policies.</p>
                        </div>
                    </div>
                </div>

                {/* ── Document Body ── */}
                <div className="card" style={{
                    padding: 'clamp(1.5rem, 4vw, 3rem)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2.25rem',
                    lineHeight: '1.75',
                    fontSize: '0.95rem',
                    color: 'hsl(var(--text-primary))',
                    borderRadius: 'var(--radius-xl)'
                }}>
                    <section>
                        <p style={{ fontSize: '1.02rem', fontWeight: 500, color: 'hsl(var(--text-secondary))', margin: 0 }}>
                            At <strong>NegoBid</strong> (accessible at <a href="https://negobid.com" style={{ color: 'hsl(var(--primary))', textDecoration: 'none', fontWeight: 700 }}>negobid.com</a>, a two-way B2B Buyer Requirement Bidding &amp; Verified Seller Storefront marketplace owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong>), your privacy and data sovereignty are paramount. This Privacy Policy explains what personal and business data we collect, why we process it, how optional Razorpay payments and Google AdSense advertising operate on our website, and how you can exercise your statutory rights.
                        </p>
                    </section>

                    <hr style={{ border: 0, borderTop: '1px solid hsl(var(--border))', margin: 0 }} />

                    {/* Section 1 */}
                    <section id="consent">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>1.</span> Consent &amp; Legal Framework
                        </h2>
                        <p>
                            By registering an account, publishing a classified advertisement, sending an offer or message, purchasing an optional promotional plan, or browsing NegoBid, you acknowledge and consent to the collection and processing of your information in accordance with India&apos;s <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>, the <strong>Information Technology Act, 2000</strong>, the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>, and the <strong>IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021</strong>.
                        </p>
                    </section>

                    {/* Section 2 */}
                    <section id="info-collected">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>2.</span> Information We Collect
                        </h2>
                        <p>We collect only the minimum data necessary to operate a trustworthy two-way B2B negotiation &amp; RFQ bidding marketplace:</p>
                        <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
                            <li>
                                <strong>Account &amp; Profile Information:</strong> Your name, verified email address, salted Bcrypt password hash (or Google OAuth identifier), optional avatar, city/state, and optional phone number.
                            </li>
                            <li>
                                <strong>Classified Ad Content (Public Listings) &amp; Seller Privacy Shield:</strong> Listing title, category, price, item description, up to 5 uploaded product photos on Starter Free (up to 6–10 HD photos on paid plans), compulsory State and City, and optional locality. Approved listings are publicly accessible and indexed by search engines so buyers can find your ad. Sellers who wish to hide their exact street/locality address, phone/WhatsApp number, real name, or public profile link on specific ads or account-wide can unlock the <strong>Address &amp; Identity Privacy Shield (₹99 one-time pass, or included free in Smart Seller, Pro Seller, and Business Hub plans)</strong>.
                            </li>
                            <li>
                                <strong>Authenticated Offers &amp; In-App Messaging:</strong> Messages and price counter-offers exchanged between signed-in buyers and sellers are stored securely so both parties can track negotiations across devices and our Trust &amp; Safety team can investigate reported fraud.
                            </li>
                            <li>
                                <strong>Payment &amp; Billing Records (Razorpay Gateway):</strong> When you purchase an optional upgrade (such as Featured Spotlight Boost at ₹99, Address &amp; Identity Privacy Shield at ₹99, Smart Seller at ₹149/month, Pro Seller at ₹299/month, or Business Hub at ₹499/month), checkout is handled directly by <strong>Razorpay Software Private Limited</strong> (an RBI-authorized Payment Aggregator certified to PCI-DSS Level 1). <strong>NegoBid never collects, processes, or stores your Credit/Debit card number, CVV, NetBanking password, or UPI PIN.</strong> We store only non-sensitive transaction verification records (<code>razorpay_order_id</code>, <code>razorpay_payment_id</code>, HMAC signature verification status, amount paid in INR, and plan activation timestamps) for accounting and customer support.
                            </li>
                            <li>
                                <strong>Security, Device &amp; Server Logs:</strong> IP address, browser user-agent, timestamp, HTTP referrer, and approximate city/state geolocation for spam prevention, rate-limiting, and statutory compliance under Indian cyber law.
                            </li>
                        </ul>
                    </section>

                    {/* Section 3 */}
                    <section id="usage">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>3.</span> How We Use &amp; Share Information
                        </h2>
                        <p>We process your information strictly for legitimate marketplace operations:</p>
                        <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
                            <li>To publish, moderate, index, and display classified listings across 36 Indian states and union territories.</li>
                            <li>To enable authenticated buyer–seller chat, counter-offers, email verification, and password recovery.</li>
                            <li>To verify Razorpay payment signatures and activate optional Featured Boosts or Pro/Business Seller subscriptions.</li>
                            <li>To detect, block, and investigate scams, duplicate spam, prohibited items, and unauthorized access attempts.</li>
                            <li>To comply with lawful requests from Indian courts, cyber crime units, or statutory authorities under the IT Act, 2000.</li>
                        </ul>
                    </section>

                    {/* Section 4 */}
                    <section id="cookies-adsense">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>4.</span> Cookies, Analytics &amp; Google AdSense Disclosure
                        </h2>
                        <p>
                            We use essential cookies for login security and browser <code>localStorage</code> for interface preferences, alongside optional analytics and display advertising technologies governed by <strong>Google Consent Mode v2</strong>.
                        </p>
                        <div style={{ background: 'hsl(var(--bg-surface))', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))', marginTop: '0.75rem' }}>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 750, marginBottom: '0.5rem' }}>Google AdSense, DoubleClick DART Cookies &amp; Personalized Ads Opt-Out:</h4>
                            <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.6, margin: '0 0 0.85rem 0' }}>
                                Third-party vendors, including Google, use cookies (such as DoubleClick DART cookies) to serve ads based on a user&apos;s prior visits to NegoBid or other websites on the internet. Google&apos;s use of advertising cookies enables it and its partners to serve advertisements to our visitors while keeping standard classified listings free. Users may opt out of personalized advertising by selecting <strong>&quot;Essential Only&quot;</strong> in our cookie banner, visiting <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Google Ads Settings</a>, reviewing <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>How Google Uses Information from Sites or Apps That Use Our Services</a>, or visiting <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>www.aboutads.info/choices</a>.
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                <CookieTriggerBtn
                                    label="🍪 Manage Cookie Preferences"
                                    style={{
                                        display: 'inline-block',
                                        background: 'linear-gradient(135deg, hsl(25 95% 53%), hsl(15 90% 50%))',
                                        color: '#ffffff',
                                        padding: '0.55rem 1.25rem',
                                        borderRadius: '8px',
                                        fontWeight: 750,
                                        fontSize: '0.84rem',
                                        boxShadow: '0 2px 8px rgba(255, 107, 0, 0.25)',
                                    }}
                                />
                                <Link href="/cookie-policy" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                                    Read Full Cookie Policy &rarr;
                                </Link>
                            </div>
                        </div>
                    </section>

                    {/* Section 5 */}
                    <section id="rights">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>5.</span> Your Data Principal Rights (DPDP Act 2023 &amp; GDPR)
                        </h2>
                        <p>As a Data Principal under India&apos;s DPDP Act 2023, you have the following rights at zero cost:</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '1rem', marginTop: '0.75rem' }}>
                            <div style={{ background: 'hsl(var(--bg-surface))', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ fontWeight: 750, fontSize: '0.9rem' }}>📂 Right to Access Summary</div>
                                <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginTop: '0.25rem' }}>Request a summary of personal data and active/archived listings linked to your account.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--bg-surface))', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ fontWeight: 750, fontSize: '0.9rem' }}>✏️ Correction &amp; Consent Withdrawal</div>
                                <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginTop: '0.25rem' }}>Update your profile, hide your phone number, or withdraw optional cookie consent anytime.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--bg-surface))', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ fontWeight: 750, fontSize: '0.9rem' }}>🗑️ Erasure &amp; Grievance Redressal</div>
                                <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginTop: '0.25rem' }}>Delete individual ads immediately or request complete permanent erasure of your account.</div>
                            </div>
                        </div>
                    </section>

                    {/* Section 6 */}
                    <section id="retention-security">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>6.</span> Data Security, Retention &amp; Protection of Minors
                        </h2>
                        <p style={{ marginBottom: '0.65rem' }}>
                            All traffic on NegoBid is encrypted via HTTPS/TLS, passwords are hashed using Bcrypt, session tokens are stored in HTTP-only cookies, and Razorpay webhook/order signatures are verified using HMAC-SHA256. Standard classified listings expire automatically after 90 days unless renewed, and deleted accounts are purged except where transaction records must be retained under Indian tax or cyber laws.
                        </p>
                        <p style={{ margin: 0 }}>
                            <strong>Protection of Minors:</strong> NegoBid is intended for individuals aged 18 years and older. We do not knowingly collect personal data from children under 18 without verifiable parental/guardian consent.
                        </p>
                    </section>

                    <hr style={{ border: 0, borderTop: '1px solid hsl(var(--border))', margin: 0 }} />

                    {/* Section 7: Grievance Officer */}
                    <section id="grievance" style={{
                        background: 'hsl(var(--bg-surface))',
                        padding: '1.75rem',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid hsl(var(--border))'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                            <span style={{ fontSize: '1.75rem' }}>🛡️</span>
                            <div>
                                <h3 style={{ fontSize: '1.15rem', fontWeight: 850, margin: 0 }}>Grievance Officer &amp; Data Protection Contact</h3>
                                <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', margin: '0.2rem 0 0 0' }}>
                                    Appointed under Rule 3(2) of the IT Rules, 2021 &amp; Digital Personal Data Protection Act, 2023
                                </p>
                            </div>
                        </div>

                        <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.6, margin: '0 0 1rem 0' }}>
                            For privacy inquiries, personal data access/erasure requests, or platform grievances, contact our Grievance Officer:
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.88rem', fontWeight: 600 }}>
                            <div>🏢 <strong>Data Fiduciary &amp; Legal Operator:</strong> Biraja Infotech Pvt. Ltd. (operating NegoBid – negobid.com)</div>
                            <div>📍 <strong>Registered Office:</strong> Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha, India</div>
                            <div>📞 <strong>Phone:</strong> <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))' }}>0674 356 5833</a> (Mon–Sat, 9 AM – 6 PM IST)</div>
                            <div>📧 <strong>Email:</strong> <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))' }}>support@negobid.com</a></div>
                            <div>⚡ <strong>Statutory SLA:</strong> Acknowledgment within 24 hours; complete resolution within 15 days.</div>
                        </div>
                    </section>

                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                        <Link href="/cookie-policy" className="btn btn-secondary btn-sm">
                            🍪 Cookie Policy
                        </Link>
                        <Link href="/terms" className="btn btn-secondary btn-sm">
                            ⚖️ Terms &amp; Conditions
                        </Link>
                        <Link href="/refund-policy" className="btn btn-secondary btn-sm">
                            💳 Refund Policy
                        </Link>
                        <Link href="/safety" className="btn btn-secondary btn-sm">
                            🛡️ Safety Guidelines
                        </Link>
                        <Link href="/contact" className="btn btn-outline btn-sm">
                            💬 Contact Support Team
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
