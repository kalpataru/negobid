import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Refund & Cancellation Policy',
    description:
        'Read the NegoBid Refund and Cancellation Policy for optional paid services processed via Razorpay, including ₹99 Featured Spotlight Boosts, ₹99 Privacy Shield, ₹149/mo Smart Seller, ₹299/mo Pro Seller, and ₹499/mo Business Hub plans.',
    alternates: {
        canonical: `${BASE_URL}/refund-policy`,
    },
    openGraph: {
        title: 'Refund & Cancellation Policy | NegoBid',
        description: 'Refund eligibility, Razorpay payment reversal timelines (5–7 business days), and subscription cancellation terms on NegoBid.',
        url: `${BASE_URL}/refund-policy`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Refund Policy', item: `${BASE_URL}/refund-policy` },
])

export default function RefundPolicyPage() {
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
                        Refund &amp; Cancellation <span style={{ color: 'hsl(var(--primary))' }}>Policy</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Last Updated: <strong style={{ color: 'hsl(var(--text-primary))' }}>November 2026</strong> • Version 3.0 • Transparent Razorpay Billing &amp; Refund Governance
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
                            1. Scope of Services &amp; Free Marketplace Tier
                        </h2>
                        <p style={{ margin: '0 0 0.65rem 0', color: 'hsl(var(--text-secondary))' }}>
                            <strong>NegoBid</strong> (<a href="https://negobid.com" style={{ color: 'hsl(var(--primary))', textDecoration: 'none', fontWeight: 700 }}>negobid.com</a>) is owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong> Browsing verified sellers &amp; products, posting Buyer Requirements (RFQs), receiving 25 Starter Bid Credits, buyer–seller negotiation messaging, and publishing up to <strong>2 product/RFQ listings every 30 days (up to 4 live listings)</strong> are completely free of charge on NegoBid. Because NegoBid acts strictly as an online B2B negotiation &amp; bidding venue and never collects or escrows money for goods or services sold between users, direct commercial transactions between buyers and sellers are outside the scope of platform refunds.
                        </p>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            This Refund &amp; Cancellation Policy applies to optional digital visibility services billed in Indian Rupees (INR) via <strong>Razorpay Standard Checkout</strong> on <Link href="/pricing" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>negobid.com/pricing</Link> and Seller Dashboard cards:
                        </p>
                        <ul style={{ paddingLeft: '1.25rem', marginTop: '0.5rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <li><strong>25 RFQ Bid Credits Top-Up Pack:</strong> ₹299 one-time digital bidding credit pack</li>
                            <li><strong>Single-Post Featured Spotlight Boost:</strong> ₹99 per listing (one-time digital promotion)</li>
                            <li><strong>Address &amp; Personal Details Privacy Shield:</strong> ₹99 one-time privacy pass (or included free in all paid seller plans)</li>
                            <li><strong>Smart Seller Plan:</strong> ₹149/month (or ₹1,428/year billed annually at ₹119/month — 20% off)</li>
                            <li><strong>Pro Seller Plan:</strong> ₹299/month (or ₹2,868/year billed annually at ₹239/month — 20% off)</li>
                            <li><strong>Business Hub Plan:</strong> ₹499/month (or ₹4,788/year billed annually at ₹399/month — 20% off)</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            2. 100% Refund Eligibility Criteria
                        </h2>
                        <p style={{ margin: '0 0 0.65rem 0', color: 'hsl(var(--text-secondary))' }}>
                            A full 100% refund is approved and issued under any of the following verified circumstances:
                        </p>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                            <li><strong>Duplicate / Erroneous Deduction:</strong> You were charged more than once for the same boost or membership order due to a network timeout or bank/UPI retry.</li>
                            <li><strong>Non-Activation of Digital Benefit:</strong> Funds were debited from your bank/UPI/card account, yet the Featured Spotlight badge or Pro/Business Seller plan benefits were not activated within 24 hours.</li>
                            <li><strong>Technical Pre-Publication Rejection:</strong> You purchased a boost for a listing that could not be published due to a technical system error (excluding listings violating our <Link href="/prohibited-items" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Prohibited Items Policy</Link> or <Link href="/terms" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Terms &amp; Conditions</Link>).</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            3. Non-Refundable Situations
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                            <li>Once a Featured Spotlight Boost or Seller Plan has been duly activated and delivered, and you voluntarily mark the item as SOLD, unpublish/delete the ad early, or choose not to utilize remaining monthly credits.</li>
                            <li>Where an advertisement or user account is suspended or removed due to fraud, impersonation, spam, or violation of our <Link href="/prohibited-items" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Prohibited Items Policy</Link>.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem', color: 'hsl(var(--primary))' }}>
                            4. Plan Cancellation &amp; Razorpay Refund Timeline (5–7 Business Days)
                        </h2>
                        <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            You may cancel a Pro Seller or Business Hub membership at any time before the next renewal date from your account settings or by emailing <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>support@negobid.com</a>; upon cancellation, your current paid period remains active until its scheduled expiry with zero cancellation penalty. All approved refunds are initiated via <strong>Razorpay</strong> with zero deduction and credited directly back to your <strong>original payment source</strong> (UPI ID, Bank Account, or Credit/Debit Card) within <strong>5 to 7 business days</strong> depending on your issuing bank&apos;s settlement schedule.
                        </p>
                    </section>

                    <section style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.45rem 0' }}>
                            Billing &amp; Refund Support Desk
                        </h2>
                        <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0' }}>
                            To request a refund or billing review within 7 days of transaction, contact us with your registered email address and Razorpay Payment/Order ID (e.g., <code>pay_...</code> or <code>order_...</code>):
                        </p>
                        <div style={{ fontSize: '0.86rem', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: '0.3rem', marginBottom: '1rem' }}>
                            <div>🏢 <strong>Merchant Legal Entity:</strong> Biraja Infotech Pvt. Ltd. (operating NegoBid – negobid.com)</div>
                            <div>📍 <strong>Registered Office:</strong> Plot No-N2/38, 2nd Floor, Lane-1, Baramunda, Bhubaneswar-751003, Odisha, India</div>
                            <div>📞 <strong>Phone:</strong> <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))' }}>0674 356 5833</a> (Mon–Sat, 9 AM – 6 PM IST)</div>
                            <div>📧 <strong>Email:</strong> <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))' }}>support@negobid.com</a> (24-Hour Acknowledgment)</div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <Link href="/pricing" className="btn btn-secondary btn-sm">💎 View Pricing Plans</Link>
                            <Link href="/terms" className="btn btn-secondary btn-sm">⚖️ Terms &amp; Conditions</Link>
                            <Link href="/contact" className="btn btn-primary btn-sm">📬 Contact Billing Support</Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
