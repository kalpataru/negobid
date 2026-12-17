import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Prohibited Items & Restricted Content Policy',
    description:
        'Review the list of strictly prohibited items, illegal goods, and restricted services on MyAdsIndia. Ensure your classified listings comply with Indian law.',
    alternates: {
        canonical: `${BASE_URL}/prohibited-items`,
    },
    openGraph: {
        title: 'Prohibited Items Policy | MyAdsIndia',
        description: 'Items and services that cannot be listed or advertised on MyAdsIndia.',
        url: `${BASE_URL}/prohibited-items`,
        type: 'website',
    },
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Prohibited Items Policy', item: `${BASE_URL}/prohibited-items` },
])

const PROHIBITED_CATEGORIES = [
    {
        title: '1. Weapons, Firearms, Ammunition & Explosives',
        desc: 'Firearms, air guns exceeding legal limits, country-made weapons, ammunition, explosives, fireworks, stun guns, tasers, switchblades, and military/tactical weaponry.',
    },
    {
        title: '2. Illegal Drugs, Narcotics & Prescription Medicines',
        desc: 'Controlled narcotics, psychotropic substances, cannabis/ganja, drug paraphernalia, prescription-only pharmaceuticals, unapproved medical claims, and steroids.',
    },
    {
        title: '3. Alcohol, Tobacco & Vaping Products',
        desc: 'Liquor, alcoholic beverages, cigarettes, bidis, gutkha, pan masala containing tobacco, e-cigarettes, vapes, and nicotine pouches.',
    },
    {
        title: '4. Forged Documents, Fake Certificates & Counterfeit Currency',
        desc: 'Fake government IDs (Aadhaar, PAN, Passport, Driving License), backdated or fake academic degrees/certificates, counterfeit currency notes, and cloned payment cards.',
    },
    {
        title: '5. Financial Scams, QR Code Fraud & Advance-Fee Schemes',
        desc: 'Listings asking buyers to scan QR codes to receive payment, advance courier/customs/army transfer fee scams, multi-level marketing (MLM)/pyramid schemes, and job listings demanding registration or interview kit fees.',
    },
    {
        title: '6. Adult, Escort & Sexually Explicit Content',
        desc: 'Pornography, escort or dating services for money, prostitution, sexually explicit imagery, adult novelties, or any content involving the exploitation of minors.',
    },
    {
        title: '7. Human Organs, Body Parts & Protected Wildlife',
        desc: 'Sale or solicitation of human organs (such as kidneys), blood, bodily fluids, endangered animals, wildlife products protected under the Wildlife Protection Act, 1972, ivory, or animal pelts.',
    },
    {
        title: '8. Stolen Property, Counterfeit Goods & Pirated Software',
        desc: 'Stolen phones/vehicles, first-copy/replica luxury goods infringing registered trademarks, pirated software/movies, hacking tools, and unauthorized database dumps.',
    },
    {
        title: '9. Gambling, Betting & Lottery',
        desc: 'Online casinos, sports betting tips, satta matka, fixed match claims, and unauthorized lottery tickets.',
    },
    {
        title: '10. Unregulated Financial Services, Crypto Schemes & Payment Laundering',
        desc: 'Unlicensed money lending, instant loan app solicitation without RBI NBFC registration, cryptocurrency giveaways/ponzi schemes, hawala or money-mule account recruitment, and any misuse of payment gateways.',
    },
]

export default function ProhibitedItemsPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            <section
                style={{
                    padding: '3.25rem 1rem 2.75rem',
                    background: 'radial-gradient(ellipse at 50% -20%, hsl(var(--danger) / 0.1), transparent 70%), hsl(var(--bg-surface))',
                    borderBottom: '1px solid hsl(var(--border))',
                    textAlign: 'center',
                }}
            >
                <div className="container" style={{ maxWidth: '850px' }}>
                    <h1 style={{ fontSize: 'clamp(1.9rem, 4.5vw, 2.75rem)', fontWeight: 900, letterSpacing: '-0.03em', marginBottom: '0.6rem' }}>
                        Prohibited Items <span style={{ color: 'hsl(var(--primary))' }}>Policy</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', margin: 0 }}>
                        Goods, services, and content strictly banned from being listed or traded on MyAdsIndia.com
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
                        gap: '1.5rem',
                        lineHeight: 1.7,
                        fontSize: '0.94rem',
                        borderRadius: 'var(--radius-xl)',
                    }}
                >
                    <p style={{ margin: 0, color: 'hsl(var(--text-secondary))' }}>
                        To protect buyers and sellers and comply with the laws of the Republic of India, MyAdsIndia maintains a zero-tolerance policy against the items and services listed below. Attempting to post any prohibited item results in automated rejection, listing removal, and account suspension.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {PROHIBITED_CATEGORIES.map(item => (
                            <div
                                key={item.title}
                                style={{
                                    padding: '1.15rem 1.25rem',
                                    borderRadius: 'var(--radius-md)',
                                    background: 'hsl(var(--danger) / 0.05)',
                                    border: '1px solid hsl(var(--danger) / 0.2)',
                                }}
                            >
                                <h2 style={{ margin: '0 0 0.35rem 0', fontSize: '1.05rem', fontWeight: 800, color: 'hsl(var(--danger))' }}>
                                    🚫 {item.title}
                                </h2>
                                <p style={{ margin: 0, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))' }}>{item.desc}</p>
                            </div>
                        ))}
                    </div>

                    <section style={{ padding: '1.35rem', borderRadius: 'var(--radius-lg)', background: 'hsl(var(--bg-surface))', border: '1px solid hsl(var(--border))' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 850, margin: '0 0 0.45rem 0' }}>
                            Reporting Violations
                        </h2>
                        <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0' }}>
                            If you encounter any advertisement that violates this Prohibited Items Policy, click the <strong>&quot;🚩 Report This Advertisement&quot;</strong> button on the listing page or report it directly to our compliance team at{' '}
                            <a href="mailto:info@myadsindia.com" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>
                                info@myadsindia.com
                            </a>{' '}
                            or call <a href="tel:06743565833" style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}>0674 356 5833</a>.
                        </p>
                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <Link href="/report-abuse" className="btn btn-primary btn-sm">🚩 Report Abuse Policy</Link>
                            <Link href="/guidelines" className="btn btn-secondary btn-sm">📘 Posting Guidelines</Link>
                            <Link href="/moderation-policy" className="btn btn-secondary btn-sm">🛡️ Content Moderation Policy</Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}
