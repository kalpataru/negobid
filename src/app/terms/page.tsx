import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Terms & Conditions',
    description: 'Read the NegoBid Terms & Conditions (operated by Biraja Infotech Pvt. Ltd.). Understand our free ad posting policy, Seller Plan & Boost Razorpay billing terms, Section 79 intermediary status, and safe trading rules.',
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
        canonical: 'https://negobid.com/terms',
    },
    openGraph: {
        title: 'Terms & Conditions | NegoBid',
        description: 'Read the NegoBid user agreement, seller plan billing terms, prohibited items policy, and safe trading rules.',
        url: 'https://negobid.com/terms',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Terms & Conditions | NegoBid',
        description: 'Read the NegoBid user agreement, seller plan billing terms, prohibited items policy, and safe trading rules.',
    },
}

const termsBreadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Terms & Conditions', item: `${BASE_URL}/terms` },
])

export default function TermsPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(termsBreadcrumbSchema) }}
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
                        <span>⚖️</span>
                        <span>Platform User Agreement &amp; Marketplace Guidelines</span>
                    </div>

                    <h1 style={{
                        fontSize: 'clamp(2rem, 4.5vw, 3rem)',
                        fontWeight: 900,
                        letterSpacing: '-0.03em',
                        marginBottom: '0.75rem'
                    }}>
                        Terms &amp; <span style={{ color: 'hsl(var(--primary))' }}>Conditions</span>
                    </h1>

                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Last Updated: <strong style={{ color: 'hsl(var(--text-primary))' }}>November 2026</strong> • Version 3.0 • Jurisdiction: Bhubaneswar, Odisha, India
                    </p>
                </div>
            </section>

            {/* ── Main Content Area ── */}
            <div className="container" style={{ maxWidth: '920px', padding: '3rem 1rem 5rem' }}>

                {/* ── Terms Summary Grid ── */}
                <div className="card" style={{
                    padding: '2rem',
                    marginBottom: '2.5rem',
                    background: 'linear-gradient(135deg, hsl(var(--primary) / 0.06) 0%, hsl(var(--secondary) / 0.04) 100%)',
                    border: '1px solid hsl(var(--primary) / 0.2)',
                    borderRadius: 'var(--radius-xl)'
                }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>📜</span> Essential Highlights
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem' }}>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>🤝 Section 79 Intermediary</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>NegoBid connects buyers and sellers directly; we take 0% commission and never hold physical inventory.</p>
                        </div>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>📢 Free Ad Posting</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>Starter Free includes up to 2 free ad posts per 30 days (up to 4 live ads), with optional ₹99 Boost &amp; Seller upgrades.</p>
                        </div>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>👀 In-Person Inspection</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>Buyers must inspect goods and verify documents in person before paying any seller directly.</p>
                        </div>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <div style={{ fontWeight: 750, fontSize: '0.88rem', color: 'hsl(var(--primary))', marginBottom: '0.25rem' }}>🚫 Zero Tolerance Abuse</div>
                            <p style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.5 }}>Illegal items, counterfeit goods, advance-fee QR scams, and impersonation result in immediate ban.</p>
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
                            Welcome to <strong>NegoBid</strong> (&quot;Platform&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), a two-way Buyer Requirement Bidding (RFQ) and Verified Seller Storefront marketplace owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong> These Terms and Conditions form a legally binding contract between you (&quot;User&quot;, &quot;Buyer&quot;, or &quot;Seller&quot;) and <strong>Biraja Infotech Pvt. Ltd.</strong> governing your access to <a href="https://negobid.com" style={{ color: 'hsl(var(--primary))', textDecoration: 'none', fontWeight: 700 }}>negobid.com</a>, including our web apps, negotiation tools, and optional seller plans &amp; bid credit packs.
                        </p>
                    </section>

                    <hr style={{ border: 0, borderTop: '1px solid hsl(var(--border))', margin: 0 }} />

                    {/* Section 1 */}
                    <section id="eligibility">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>1.</span> Acceptance &amp; User Eligibility
                        </h2>
                        <p>
                            By registering an account, browsing listings, sending offers, or publishing advertisements on NegoBid, you represent that you are at least 18 years of age and legally competent to contract under the <strong>Indian Contract Act, 1872</strong>. Signing in to a registered account is mandatory to publish ads, initiate in-app chats, or submit price counter-offers (&quot;Make an Offer&quot;).
                        </p>
                    </section>

                    {/* Section 2 */}
                    <section id="quotas-and-billing">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>2.</span> Listing Quotas, 90-Day Validity &amp; Optional Paid Services (Razorpay)
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', margin: 0 }}>
                            <li>
                                <strong>Starter Free Plan (₹0):</strong> Every user may post up to <strong>2 free classified advertisements every rolling 30 days</strong> (with a maximum of <strong>4 active listings</strong> live at once), upload <strong>1 to 6 original photographs</strong> per listing, and receive a <strong>90-day active display lifecycle</strong> (renewable free of charge from the user dashboard) plus free live ad view tracking and secure in-app buyer chat.
                            </li>
                            <li>
                                <strong>Optional Paid Plans, Privacy Shield &amp; Featured Boosts:</strong> Users seeking higher active quotas, extra HD photos, address/identity privacy controls, or top category placement may purchase optional digital upgrades as published on our <Link href="/pricing" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Pricing Plans</Link> page—including <strong>Single-Ad Featured Spotlight Boost (₹99)</strong>, <strong>Address &amp; Personal Details Privacy Shield (₹99 one-time pass, or included free in all paid plans)</strong>, <strong>Smart Seller Plan (₹149/month or ₹1,428/year at ₹119/mo)</strong>, <strong>Pro Seller Plan (₹299/month or ₹2,868/year at ₹239/mo)</strong>, and <strong>Business Hub Plan (₹499/month or ₹4,788/year at ₹399/mo)</strong>.
                            </li>
                            <li>
                                <strong>Payment Gateway &amp; Refunds:</strong> All fees for optional digital upgrades are quoted in Indian Rupees (INR) and processed securely via <strong>Razorpay</strong> (UPI, Cards, NetBanking, Wallets). Paid digital services are governed strictly by our <Link href="/refund-policy" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Refund &amp; Cancellation Policy</Link>. Listings removed due to violations of Indian law or our Prohibited Items Policy forfeit active promotional boosts without refund.
                            </li>
                        </ul>
                    </section>

                    {/* Section 3: Prohibited Items Matrix */}
                    <section id="prohibited-items">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>3.</span> Strictly Prohibited Content &amp; Illegal Goods
                        </h2>
                        <p>
                            In compliance with Rule 3(1)(b) of the IT Rules, 2021, Razorpay Acceptable Use Standards, and Google Publisher Policies, users must never host, list, or solicit any of the following (see full <Link href="/prohibited-items" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Prohibited Items Policy</Link>):
                        </p>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
                            gap: '1rem',
                            marginTop: '1rem'
                        }}>
                            <div style={{ background: 'hsl(var(--danger) / 0.08)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--danger) / 0.2)' }}>
                                <div style={{ fontWeight: 800, color: 'hsl(var(--danger))', fontSize: '0.9rem', marginBottom: '0.25rem' }}>🚫 Weapons &amp; Explosives</div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>Firearms, ammunition, tactical knives, explosives, fireworks, or unlawful combat equipment.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--danger) / 0.08)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--danger) / 0.2)' }}>
                                <div style={{ fontWeight: 800, color: 'hsl(var(--danger))', fontSize: '0.9rem', marginBottom: '0.25rem' }}>🚫 Drugs, Alcohol &amp; Tobacco</div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>Narcotics, prescription-only medicines, liquor, tobacco, gutkha, e-cigarettes, and vapes.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--danger) / 0.08)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--danger) / 0.2)' }}>
                                <div style={{ fontWeight: 800, color: 'hsl(var(--danger))', fontSize: '0.9rem', marginBottom: '0.25rem' }}>🚫 Counterfeit &amp; Forged IDs</div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>Replica branded goods, pirated software, fake Aadhaar/PAN/certificates, or stolen property.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--danger) / 0.08)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--danger) / 0.2)' }}>
                                <div style={{ fontWeight: 800, color: 'hsl(var(--danger))', fontSize: '0.9rem', marginBottom: '0.25rem' }}>🚫 Adult &amp; Obscene Services</div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>Pornography, escort/dating solicitation, adult novelties, or sexually explicit content.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--danger) / 0.08)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--danger) / 0.2)' }}>
                                <div style={{ fontWeight: 800, color: 'hsl(var(--danger))', fontSize: '0.9rem', marginBottom: '0.25rem' }}>🚫 Financial Scams &amp; Gambling</div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>QR advance-fee scams, job registration fees, pyramid/MLM schemes, betting, and crypto scams.</div>
                            </div>
                            <div style={{ background: 'hsl(var(--danger) / 0.08)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--danger) / 0.2)' }}>
                                <div style={{ fontWeight: 800, color: 'hsl(var(--danger))', fontSize: '0.9rem', marginBottom: '0.25rem' }}>🚫 Organs &amp; Wildlife</div>
                                <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>Human organs/body fluids, endangered species, ivory, or items banned under the Wildlife Protection Act.</div>
                            </div>
                        </div>
                    </section>

                    {/* Section 4 */}
                    <section id="content-license">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>4.</span> User Content, Truthful Representation &amp; IP License
                        </h2>
                        <p>
                            You retain ownership of photographs and descriptions you upload. You warrant that your listings are accurate, lawful, and do not infringe third-party trademarks or copyrights. By publishing an ad, you grant NegoBid a non-exclusive, royalty-free license to host, optimize, index, and display the listing across our marketplace and search engine feeds until you delete it.
                        </p>
                    </section>

                    {/* Section 5 */}
                    <section id="intermediary-role">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>5.</span> Intermediary Safe Harbour &amp; Peer-to-Peer Disclaimer
                        </h2>
                        <p>
                            NegoBid operates strictly as an online classifieds intermediary within the meaning of <strong>Section 79 of the Information Technology Act, 2000</strong> and applicable provisions of the <strong>Consumer Protection (E-Commerce) Rules, 2020</strong> for classified venues. NegoBid does not own, inspect, store, ship, or process buyer-to-seller payments for listed goods or services. Any sale or service contract is strictly bipartite between the independent Buyer and Seller.
                        </p>
                    </section>

                    {/* Section 6 */}
                    <section id="copyright-dmca">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>6.</span> Grievance Redressal &amp; Intellectual Property Takedowns
                        </h2>
                        <p>
                            Rights holders or users reporting copyright/trademark infringement, impersonation, or unlawful content may flag listings via the on-page report button or email <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>support@negobid.com</a> with the listing URL and supporting proof. Verified statutory takedowns are processed within 36 hours and general grievances within 15 days.
                        </p>
                    </section>

                    {/* Section 7 */}
                    <section id="liability">
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.75rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>7.</span> Limitation of Liability &amp; Governing Law
                        </h2>
                        <p style={{ marginBottom: '0.65rem' }}>
                            To the fullest extent permitted by Indian law, NegoBid and its officers shall not be liable for indirect, incidental, or consequential damages arising from offline peer-to-peer disputes, user misrepresentations, or third-party service interruptions. Our maximum aggregate liability relating to any optional paid promotional feature shall not exceed the amount actually paid by you to NegoBid for that specific feature.
                        </p>
                        <p style={{ margin: 0 }}>
                            These Terms are governed by the laws of the Republic of India, and any legal proceedings shall be subject to the exclusive jurisdiction of the competent courts in <strong>Bhubaneswar, Odisha, India</strong>.
                        </p>
                    </section>

                    <hr style={{ border: 0, borderTop: '1px solid hsl(var(--border))', margin: 0 }} />

                    {/* Support Contact */}
                    <section style={{
                        background: 'hsl(var(--bg-surface))',
                        padding: '1.75rem',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid hsl(var(--border))'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '1.75rem' }}>⚖️</span>
                            <div>
                                <h3 style={{ fontSize: '1.15rem', fontWeight: 850, margin: 0 }}>Registered Office &amp; Legal Compliance Desk</h3>
                                <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', margin: '0.2rem 0 0 0' }}>Reach our compliance, billing, or grievance team directly.</p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.86rem', fontWeight: 600, margin: '0.75rem 0 1rem' }}>
                            <div>🏢 <strong>Legal Entity &amp; Operator:</strong> Biraja Infotech Pvt. Ltd. (operating NegoBid – negobid.com)</div>
                            <div>📍 <strong>Registered Office:</strong> Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha, India</div>
                            <div>📞 <strong>Phone:</strong> <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))' }}>0674 356 5833</a> (Mon–Sat, 9 AM – 6 PM IST)</div>
                            <div>📧 <strong>Email:</strong> <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>support@negobid.com</a></div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <Link href="/privacy" className="btn btn-secondary btn-sm">
                                🔒 Privacy Policy
                            </Link>
                            <Link href="/refund-policy" className="btn btn-secondary btn-sm">
                                💳 Refund Policy
                            </Link>
                            <Link href="/pricing" className="btn btn-secondary btn-sm">
                                💎 Pricing Plans
                            </Link>
                            <Link href="/faq" className="btn btn-outline btn-sm">
                                ❓ FAQ
                            </Link>
                            <Link href="/contact" className="btn btn-primary btn-sm">
                                💬 Contact Support
                            </Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
