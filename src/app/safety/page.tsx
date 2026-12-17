import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Buyer & Seller Safety Guidelines',
    description:
        'Stay safe while buying and selling on MyAdsIndia. Learn how to avoid UPI QR code scams, advance payment fraud, impersonation links, and inspect vehicles, electronics, and property safely.',
    alternates: {
        canonical: `${BASE_URL}/safety`,
    },
    openGraph: {
        title: 'Safety Guidelines | MyAdsIndia',
        description: 'Practical safety rules for buyers and sellers across India on MyAdsIndia.',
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
                        Buyer &amp; Seller <span style={{ color: 'hsl(var(--primary))' }}>Safety Guidelines</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Essential rules to protect yourself from online fraud and complete local transactions safely across India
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
                            1. Safety Tips for Buyers
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li><strong>Meet in a Safe Public Location:</strong> Always meet the seller during daylight hours in a busy, well-lit public venue such as a shopping mall, café, metro station, or bank branch.</li>
                            <li><strong>Inspect Before Paying:</strong> Physically inspect the item, test all features (IMEI, battery health, engine/RC papers, property title), and verify original invoices before paying.</li>
                            <li><strong>Reject Courier / Token Deposit Stories:</strong> Never pay &quot;booking tokens&quot;, &quot;airport customs clearance charges&quot;, or &quot;CISF/army transfer courier fees&quot; for goods you have not inspected in person.</li>
                            <li><strong>Job Seekers:</strong> Legitimate employers never demand registration fees, interview deposits, or laptop security charges. Report any job ad asking for money immediately.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            2. Safety Tips for Sellers
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li><strong>Confirm Bank Settlement Directly:</strong> Never rely on SMS screenshots or spoofed payment confirmation screens shown by a buyer. Open your own bank or UPI app to verify the balance credit before handing over the item.</li>
                            <li><strong>Protect Your OTPs &amp; Passwords:</strong> MyAdsIndia representatives will never call, WhatsApp, or email you asking for your login password, OTP, card CVV, or UPI PIN.</li>
                            <li><strong>Vehicle &amp; High-Value Sales:</strong> Complete official RTO ownership transfer documentation (Form 29/30) and retain a signed delivery note with verified government ID before handing over keys.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.6rem', color: 'hsl(var(--primary))' }}>
                            3. Official Platform Payments &amp; Anti-Impersonation Notice
                        </h2>
                        <ul style={{ paddingLeft: '1.25rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <li><strong>No Escrow for Physical Goods:</strong> MyAdsIndia does not offer buyer-protection courier shipping or escrow links for peer-to-peer items. Any external link claiming to be &quot;MyAdsIndia SafePay / Courier Delivery&quot; is fraudulent.</li>
                            <li><strong>Official Upgrades via Razorpay Only:</strong> Optional seller plans (<Link href="/pricing" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>Pro Seller ₹99/mo, Business Hub ₹1,499/mo, and ₹99 Featured Boosts</Link>) are purchased exclusively inside <strong>https://myadsindia.com</strong> through verified <strong>Razorpay Standard Checkout</strong>—never pay personal UPI IDs on WhatsApp or Telegram claiming to represent MyAdsIndia.</li>
                        </ul>
                    </section>

                    <section style={{ padding: '1.35rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.45rem 0' }}>
                            Report Suspicious Activity &amp; Cyber Crime Helpline
                        </h2>
                        <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0' }}>
                            If any user requests advance payment, sends a deceptive QR code, or violates marketplace rules, stop chatting and click <strong>&quot;🚩 Report This Advertisement&quot;</strong> on the listing page or email <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>info@myadsindia.com</a>. For active financial cyber fraud in India, immediately dial the National Cyber Crime Helpline at <strong>1930</strong> or report online at <strong>cybercrime.gov.in</strong>.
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
