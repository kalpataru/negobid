import Link from 'next/link'
import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'About Us',
    description: "Discover MyAdsIndia (owned and operated by Biraja Infotech Pvt. Ltd.) — powering local trade across India with a secure, transparent, and free classifieds marketplace.",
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
        canonical: 'https://myadsindia.com/about',
    },
    openGraph: {
        title: 'About Us | MyAdsIndia',
        description: 'Democratizing peer-to-peer commerce and free classifieds across India.',
        url: 'https://myadsindia.com/about',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'About Us | MyAdsIndia',
        description: 'Democratizing peer-to-peer commerce and free classifieds across India.',
    },
}

const aboutPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About MyAdsIndia (Biraja Infotech Pvt. Ltd.)',
    description: "India's free classifieds marketplace owned and operated by Biraja Infotech Pvt. Ltd., empowering local trade across 36 states and union territories.",
    url: `${BASE_URL}/about`,
}

const aboutBreadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'About Us', item: `${BASE_URL}/about` },
])

export default function AboutPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPageSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutBreadcrumbSchema) }}
            />
            {/* ── Hero Section ── */}
            <section style={{
                position: 'relative',
                padding: '4rem 1rem 3.5rem',
                background: 'radial-gradient(ellipse at 50% -20%, hsl(var(--primary) / 0.15), transparent 70%), hsl(var(--bg-surface))',
                borderBottom: '1px solid hsl(var(--border))',
                textAlign: 'center',
                overflow: 'hidden'
            }}>
                <div className="container" style={{ maxWidth: '900px', position: 'relative', zIndex: 2 }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.4rem 1rem',
                        borderRadius: 'var(--radius-full)',
                        background: 'hsl(var(--primary) / 0.1)',
                        border: '1px solid hsl(var(--primary) / 0.25)',
                        color: 'hsl(var(--primary))',
                        fontWeight: 750,
                        fontSize: '0.85rem',
                        marginBottom: '1.5rem',
                        letterSpacing: '0.02em'
                    }}>
                        <span>🇮🇳</span>
                        <span>India&apos;s Fastest Growing Free Classifieds Network</span>
                    </div>

                    <h1 style={{
                        fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
                        fontWeight: 900,
                        letterSpacing: '-0.03em',
                        lineHeight: 1.15,
                        marginBottom: '1.25rem'
                    }}>
                        Connecting Bharat: <span style={{ color: 'hsl(var(--primary))' }}>Empowering Local Trade</span>
                    </h1>

                    <p style={{
                        fontSize: 'clamp(1rem, 2vw, 1.2rem)',
                        color: 'hsl(var(--text-secondary))',
                        maxWidth: '750px',
                        margin: '0 auto 2.5rem',
                        lineHeight: 1.6
                    }}>
                        Built with passion to help millions of Indian buyers, sellers, shopkeepers, and freelancers trade freely, securely, and without middleman commissions across all 36 states and union territories.
                    </p>

                    {/* Stats Ribbon */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
                        gap: '1rem',
                        marginTop: '1.5rem'
                    }}>
                        {[
                            { value: '36 States', label: '200+ Cities Covered', icon: '🗺️' },
                            { value: '2 Free/30d', label: 'Up to 4 Live Ads · ₹0', icon: '💸' },
                            { value: '90 Days', label: 'Active Ad Validity', icon: '⚡' },
                            { value: '24/7', label: 'AI & Human Moderation', icon: '🛡️' }
                        ].map((stat, i) => (
                            <div key={i} className="card" style={{
                                padding: '1.25rem 1rem',
                                textAlign: 'center',
                                background: 'hsl(var(--bg-card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: 'var(--radius-lg)'
                            }}>
                                <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{stat.icon}</div>
                                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'hsl(var(--primary))', lineHeight: 1.2 }}>{stat.value}</div>
                                <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', fontWeight: 600, marginTop: '0.25rem' }}>{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Main Content Container ── */}
            <div className="container" style={{ maxWidth: '1000px', padding: '3.5rem 1rem 5rem' }}>
                
                {/* ── Our Story & Mission Grid ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '2rem', marginBottom: '3.5rem' }}>
                    <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '1.8rem', background: 'hsl(var(--primary) / 0.1)', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>📖</span>
                            <h2 style={{ fontSize: '1.45rem', fontWeight: 850, margin: 0 }}>Our Story</h2>
                        </div>
                        <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: 1.7, fontSize: '0.95rem' }}>
                            <strong>MyAdsIndia</strong> (<a href="https://myadsindia.com" style={{ color: 'hsl(var(--primary))', textDecoration: 'none', fontWeight: 700 }}>myadsindia.com</a>) is a digital marketplace owned and operated by <strong>Biraja Infotech Pvt. Ltd.</strong>, headquartered in Bhubaneswar, Odisha. It was founded with a singular conviction: every Indian—whether in a bustling metro like Mumbai or Bengaluru or in a growing tier-2/tier-3 town—deserves an intuitive, safe digital platform to trade locally.
                        </p>
                        <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: 1.7, fontSize: '0.95rem' }}>
                            High commission fees and complex platform rules shouldn&apos;t stand in the way of a student selling old textbooks, a small shopkeeper promoting local electronics, or a family finding an apartment to rent.
                        </p>
                    </div>

                    <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '1.8rem', background: 'hsl(var(--primary) / 0.1)', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>🎯</span>
                            <h2 style={{ fontSize: '1.45rem', fontWeight: 850, margin: 0 }}>Our Mission</h2>
                        </div>
                        <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: 1.7, fontSize: '0.95rem' }}>
                            Our mission is to democratize local commerce across India by providing a transparent, 100% free classifieds platform with state-of-the-art technology, real-time messaging, and strong community safety safeguards.
                        </p>
                        <p style={{ color: 'hsl(var(--text-secondary))', lineHeight: 1.7, fontSize: '0.95rem' }}>
                            We champion the circular economy—extending the lifespan of electronics, vehicles, furniture, and tools while empowering grassroots entrepreneurship.
                        </p>
                    </div>
                </div>

                {/* ── Core Platform Pillars ── */}
                <div style={{ marginBottom: '4rem' }}>
                    <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                        <h2 style={{ fontSize: '1.85rem', fontWeight: 850, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
                            Why Indian Buyers &amp; Sellers Choose <span style={{ color: 'hsl(var(--primary))' }}>MyAdsIndia</span>
                        </h2>
                        <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem' }}>
                            Designed from the ground up for modern Indian consumers and local businesses.
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
                        {[
                            {
                                icon: '💸',
                                title: 'Free Ad Posting (0% Commission)',
                                desc: 'Starter Free members can post up to 2 classified ads every 30 days (up to 4 live listings at once) with 90-day validity—plus optional ₹99 Spotlight boosts and Seller Plans (from ₹149/month) secured via Razorpay.'
                            },
                            {
                                icon: '📍',
                                title: 'Hyper-Local Pinpoint Search',
                                desc: 'Find deals within your specific city, neighborhood, or pincode. Buy and sell right in your local community.'
                            },
                            {
                                icon: '💬',
                                title: 'In-App Secure Messaging',
                                desc: 'Chat in real time directly on the platform without sharing private phone numbers until you are ready to meet.'
                            },
                            {
                                icon: '🛡️',
                                title: 'Multi-Layer Trust & Safety',
                                desc: 'Automated AI checks combined with active human moderation ensure listings stay genuine, legal, and scam-free.'
                            },
                            {
                                icon: '📱',
                                title: 'PWA Mobile Ready',
                                desc: 'Install MyAdsIndia directly from your browser as a fast, lightweight app with offline support and zero storage bloat.'
                            },
                            {
                                icon: '🌿',
                                title: 'Sustainable & Circular',
                                desc: 'Promote reuse and sustainability by giving pre-loved vehicles, gadgets, and furniture a productive second life.'
                            }
                        ].map((pillar, i) => (
                            <div key={i} className="card" style={{
                                padding: '1.5rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.75rem',
                                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                background: 'hsl(var(--bg-card))',
                                border: '1px solid hsl(var(--border))'
                            }}>
                                <span style={{ fontSize: '2rem' }}>{pillar.icon}</span>
                                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>{pillar.title}</h3>
                                <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.6, margin: 0 }}>
                                    {pillar.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Community Safety & Trust Banner ── */}
                <div className="card" style={{
                    padding: '2.5rem 2rem',
                    marginBottom: '4rem',
                    background: 'linear-gradient(135deg, hsl(var(--primary) / 0.07) 0%, hsl(var(--secondary) / 0.05) 100%)',
                    border: '1px solid hsl(var(--primary) / 0.2)',
                    borderRadius: 'var(--radius-xl)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '2.5rem' }}>🤝</span>
                        <div>
                            <h2 style={{ fontSize: '1.45rem', fontWeight: 850, margin: 0 }}>Our Commitment to Safety & Trust</h2>
                            <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-secondary))', margin: '0.25rem 0 0 0' }}>
                                A safe marketplace built on transparency and mutual respect.
                            </p>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1.25rem', marginTop: '1.5rem' }}>
                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 750, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span>👀</span> Inspect in Person
                            </h4>
                            <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5, margin: 0 }}>
                                Always meet in well-lit, public locations and verify the physical condition of the item before making payment.
                            </p>
                        </div>

                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 750, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span>🚫</span> Never Advance Pay
                            </h4>
                            <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5, margin: 0 }}>
                                Avoid sending advance deposits or courier fees to unverified parties. Complete transactions face-to-face.
                            </p>
                        </div>

                        <div style={{ background: 'hsl(var(--bg-card))', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid hsl(var(--border))' }}>
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 750, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span>🚩</span> 1-Click Reporting
                            </h4>
                            <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5, margin: 0 }}>
                                Spot suspicious pricing or fraudulent behavior? Use the report button on any listing for immediate moderator investigation.
                            </p>
                        </div>
                    </div>
                </div>

                {/* ── Corporate Office & Contact Details ── */}
                <div className="card" style={{
                    padding: '2rem',
                    marginBottom: '3rem',
                    borderRadius: 'var(--radius-xl)',
                    border: '1px solid hsl(var(--border))',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                    gap: '1.25rem'
                }}>
                    <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.35rem' }}>🏢 Corporate Owner &amp; Operator</div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 850, lineHeight: 1.45 }}>
                            Biraja Infotech Pvt. Ltd.
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>Parent Company of MyAdsIndia</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.35rem' }}>📍 Registered Office</div>
                        <div style={{ fontSize: '0.94rem', fontWeight: 700, lineHeight: 1.5 }}>
                            Plot No-N2/38, 2nd Floor, Lane-1,<br />
                            Baramunda, Bhubaneswar-751003
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.35rem' }}>📞 Telephone</div>
                        <a href="tel:06743565833" style={{ fontSize: '1rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}>
                            0674 356 5833
                        </a>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>Mon–Sat, 9 AM – 6 PM IST</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.35rem' }}>✉️ Official Email</div>
                        <a href="mailto:info@myadsindia.com" style={{ fontSize: '1rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}>
                            info@myadsindia.com
                        </a>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>Customer &amp; Business Support</div>
                    </div>
                </div>

                {/* ── Call to Action Card ── */}
                <div style={{
                    textAlign: 'center',
                    padding: '3rem 1.5rem',
                    borderRadius: 'var(--radius-xl)',
                    background: 'radial-gradient(circle at 50% 50%, hsl(var(--primary) / 0.12), transparent 75%), hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border))'
                }}>
                    <span style={{ fontSize: '2.8rem', display: 'inline-block', marginBottom: '0.75rem' }}>🇮🇳</span>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 900, letterSpacing: '-0.02em', marginBottom: '0.75rem' }}>
                        Ready to Start Buying &amp; Selling?
                    </h2>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', maxWidth: '550px', margin: '0 auto 1.75rem' }}>
                        Connect directly with local buyers and verified sellers across India. Post your free photo-verified listing in less than 2 minutes.
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link href="/dashboard/user/post" rel="nofollow" className="btn btn-primary btn-lg">
                            🚀 Post a Free Ad Now
                        </Link>
                        <Link href="/ads" className="btn btn-secondary btn-lg">
                            🔍 Explore Classifieds
                        </Link>
                        <Link href="/contact" className="btn btn-outline btn-lg">
                            💬 Contact Support
                        </Link>
                    </div>
                </div>

            </div>
        </div>
    )
}
