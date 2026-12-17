import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'B2B Trade Verification & Payment Safety Guidelines',
    description:
        'Commercial safety best practices on NegoBid: verify 15-digit supplier GSTINs, approve pilot samples before bulk production, avoid UPI collect-request fraud, and structure safe milestone settlements.',
    alternates: {
        canonical: `${BASE_URL}/safety`,
    },
    openGraph: {
        title: 'Safety Guidelines | NegoBid',
        description: 'Practical safety rules for buyers and sellers across India on NegoBid.',
        url: `${BASE_URL}/safety`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Safety Guidelines', item: `${BASE_URL}/safety` },
])

export default function SafetyGuidelinesPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            <section
                style={{
                    padding: '3.25rem 1rem 2.75rem',
                    background: 'radial-gradient(ellipse at 50% -20%, hsl(38 92% 50% / 0.14), transparent 70%), hsl(var(--bg-surface))',
                    borderBottom: '1px solid hsl(var(--border))',
                    textAlign: 'center',
                }}
            >
                <div className="container" style={{ maxWidth: '850px' }}>
                    <h1 style={{ fontSize: 'clamp(1.9rem, 4.5vw, 2.75rem)', fontWeight: 900, letterSpacing: '-0.03em', marginBottom: '0.6rem' }}>
                        B2B Trade &amp; Payment <span style={{ color: 'hsl(var(--primary))' }}>Safety Guidelines</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Practical commercial due-diligence rules for procurement buyers, manufacturers, wholesalers, and agencies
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
                    <section
                        style={{
                            padding: '1.25rem 1.35rem',
                            borderRadius: 'var(--radius-md)',
                            background: 'hsl(38 92% 50% / 0.1)',
                            border: '1.5px solid hsl(38 92% 50% / 0.35)',
                        }}
                    >
                        <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', fontWeight: 850, color: 'hsl(35 90% 34%)' }}>
                            ⚠️ Golden Rule: Never Pay in Advance &amp; Never Scan QR Codes to &quot;Receive&quot; Money
                        </h2>
                        <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>
                            In UPI (Google Pay, PhonePe, Paytm, BHIM), <strong>you never need to scan a QR code or enter your UPI PIN to receive money</strong>. Anyone sending you a QR code or &quot;Collect Request&quot; asking you to enter your PIN to &quot;receive an advance payment&quot; is attempting to debit money from your bank account.
                        </p>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            1. Due Diligence Checklist for Procurement Buyers
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li><strong>Verify Active GSTIN &amp; Legal Entity:</strong> Match the supplier&apos;s 15-digit GSTIN legal trade name on the official GST Portal with their bank current-account beneficiary name before releasing any advance.</li>
                            <li><strong>Approve a Pilot Sample First:</strong> For custom packaging, CNC parts, bulk garments, or raw materials, request a physical sample or mill test certificate (MTC) via NegoBid before committing to full-lot production.</li>
                            <li><strong>Use Milestone-Linked Commercial Terms:</strong> Structure high-value orders using staged milestones (e.g., 30% against proforma PO, balance post pre-dispatch inspection or lorry receipt verification).</li>
                            <li><strong>Keep Deal Terms Recorded in NegoBid Chat:</strong> Use NegoBid Counter-Offer Deal Cards and Proforma PO memos so agreed unit rates, GST%, MOQ, and delivery dates are documented clearly.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            2. Safety Tips for Sellers
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li><strong>Confirm Bank Settlement Directly:</strong> Never rely on SMS screenshots or spoofed payment confirmation screens shown by a buyer. Open your own bank or UPI app to verify the balance credit before handing over the item.</li>
                            <li><strong>Protect Your OTPs &amp; Passwords:</strong> NegoBid representatives will never call, WhatsApp, or email you asking for your login password, OTP, card CVV, or UPI PIN.</li>
                            <li><strong>Vehicle &amp; High-Value Sales:</strong> Complete official RTO ownership transfer documentation (Form 29/30) and retain a signed delivery note with verified government ID before handing over keys.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            3. Official Platform Payments &amp; Anti-Impersonation Notice
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li><strong>No Escrow for Physical Goods:</strong> NegoBid does not offer buyer-protection courier shipping or escrow links for peer-to-peer items. Any external link claiming to be &quot;NegoBid SafePay / Courier Delivery&quot; is fraudulent.</li>
                            <li><strong>Official Upgrades via Razorpay Only:</strong> Optional seller plans (<Link href="/pricing" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Pro Seller ₹99/mo, Business Hub ₹1,499/mo, and ₹99 Featured Boosts</Link>) are purchased exclusively inside <strong>https://negobid.com</strong> through verified <strong>Razorpay Standard Checkout</strong>—never pay personal UPI IDs on WhatsApp or Telegram claiming to represent NegoBid.</li>
                        </ul>
                    </section>

                    <section style={{ padding: '1.35rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.45rem 0' }}>
                            Report Suspicious Activity &amp; Cyber Crime Helpline
                        </h2>
                        <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0' }}>
                            If any user requests advance payment, sends a deceptive QR code, or violates marketplace rules, stop chatting and click <strong>&quot;🚩 Report This Advertisement&quot;</strong> on the listing page or email <a href="mailto:support@negobid.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>support@negobid.com</a>. For active financial cyber fraud in India, immediately dial the National Cyber Crime Helpline at <strong>1930</strong> or report online at <strong>cybercrime.gov.in</strong>.
                        </p>
                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <Link href="/report-abuse" className="btn btn-primary btn-sm">🚩 Report Abuse Policy</Link>
                            <Link href="/prohibited-items" className="btn btn-secondary btn-sm">🚫 Prohibited Items</Link>
                            <Link href="/contact" className="btn btn-secondary btn-sm">📬 Contact Support</Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
