import type { Metadata } from 'next'
import Link from 'next/link'
import { BUYER_GUIDES } from '@/lib/buyer-guides-data'
import { BASE_URL, getBreadcrumbSchema, getItemListSchema } from '@/lib/seo'
import AdPlacement from '@/components/ad-placement'

export const metadata: Metadata = {
  title: 'B2B Procurement, Supplier Verification & RFQ Negotiation Guides',
  description:
    'Actionable Indian & global B2B procurement playbooks: verify supplier GSTIN & MCA filings, write high-response Buyer RFQs, evaluate samples & MOQs, and structure safe commercial payment terms.',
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
    canonical: `${BASE_URL}/guides`,
  },
  openGraph: {
    title: 'B2B Procurement, Supplier Verification & RFQ Guides | NegoBid',
    description:
      'Step-by-step checklists for verifying Indian suppliers, comparing RFQ quotes, approving pilot samples, and closing zero-brokerage commercial deals.',
    url: `${BASE_URL}/guides`,
    type: 'website',
    siteName: 'NegoBid',
  },
}

const guidesBreadcrumbSchema = getBreadcrumbSchema([
  { name: 'Home', item: `${BASE_URL}/` },
  { name: 'Procurement & Deal Guides', item: `${BASE_URL}/guides` },
])

const guidesListSchema = getItemListSchema(
  BUYER_GUIDES.map(g => ({
    name: g.title,
    url: `${BASE_URL}/guides/${g.slug}`,
  }))
)

export default function BuyerGuidesIndexPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(guidesBreadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(guidesListSchema) }}
      />

      {/* Hero Header */}
      <section
        style={{
          padding: '3.25rem 1rem 2.75rem',
          background:
            'radial-gradient(ellipse at 50% -20%, hsl(var(--primary) / 0.14), transparent 70%), hsl(var(--bg-surface))',
          borderBottom: '1px solid hsl(var(--border))',
          textAlign: 'center',
        }}
      >
        <div className="container" style={{ maxWidth: '880px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.95rem',
              borderRadius: '999px',
              background: 'hsl(var(--primary) / 0.1)',
              border: '1px solid hsl(var(--primary) / 0.25)',
              color: 'hsl(var(--primary))',
              fontWeight: 800,
              fontSize: '0.8rem',
              marginBottom: '1rem',
            }}
          >
            <span>📘</span>
            <span>NegoBid Procurement &amp; Supplier Playbooks</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.9rem, 4.5vw, 2.9rem)',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 1.16,
              marginBottom: '0.9rem',
            }}
          >
            B2B Sourcing, RFQ Bidding &amp; <span style={{ color: 'hsl(var(--primary))' }}>Deal Verification Guides</span>
          </h1>

          <p
            style={{
              color: 'hsl(var(--text-secondary))',
              fontSize: '1rem',
              maxWidth: '760px',
              margin: '0 auto',
              lineHeight: 1.65,
            }}
          >
            Field-tested checklists for procurement managers, manufacturers, wholesalers, and exporters—covering 15-digit GSTIN &amp; MCA verification, structured RFQ specification writing, pilot sample sign-off, and milestone-linked commercial payment terms.
          </p>
        </div>
      </section>

      <div className="container" style={{ maxWidth: '1360px', padding: '2.75rem 1rem 4.5rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '1.35rem',
          }}
        >
          {BUYER_GUIDES.map(guide => (
            <article
              key={guide.slug}
              className="card"
              style={{
                padding: '1.5rem',
                borderRadius: 'var(--radius-xl)',
                border: '1.5px solid hsl(var(--border))',
                background: 'hsl(var(--bg-card))',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    marginBottom: '0.85rem',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.25rem 0.65rem',
                      borderRadius: '999px',
                      background: 'hsl(var(--primary) / 0.1)',
                      color: 'hsl(var(--primary))',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                    }}
                  >
                    <span>{guide.icon}</span>
                    <span>{guide.category}</span>
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
                    {guide.readTimeMinutes} min read
                  </span>
                </div>

                <h2
                  style={{
                    fontSize: '1.14rem',
                    fontWeight: 850,
                    lineHeight: 1.35,
                    margin: '0 0 0.65rem 0',
                    letterSpacing: '-0.015em',
                  }}
                >
                  <Link
                    href={`/guides/${guide.slug}`}
                    style={{ color: 'hsl(var(--text-primary))', textDecoration: 'none' }}
                  >
                    {guide.title}
                  </Link>
                </h2>

                <p
                  style={{
                    fontSize: '0.88rem',
                    color: 'hsl(var(--text-secondary))',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {guide.excerpt}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid hsl(var(--border))',
                  gap: '0.5rem',
                }}
              >
                <Link
                  href={`/guides/${guide.slug}`}
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    color: 'hsl(var(--primary))',
                    textDecoration: 'none',
                  }}
                >
                  Read Full Checklist &rarr;
                </Link>
                <Link
                  href={`/ads/category/${guide.categorySlug}`}
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: 'var(--muted)',
                    textDecoration: 'none',
                  }}
                >
                  Browse {guide.category}
                </Link>
              </div>
            </article>
          ))}
        </div>

        <AdPlacement type="horizontal" label="Advertisement" hasContent={true} />

        {/* Editorial Standards & Local Trade Safety Box */}
        <section
          className="card"
          style={{
            marginTop: '2.25rem',
            padding: '2rem',
            borderRadius: 'var(--radius-xl)',
            border: '1.5px solid hsl(var(--primary) / 0.22)',
            background:
              'linear-gradient(135deg, hsl(var(--primary) / 0.06) 0%, hsl(var(--bg-card)) 100%)',
          }}
        >
          <h2 style={{ fontSize: '1.25rem', fontWeight: 850, margin: '0 0 0.6rem 0' }}>
            Commercial Due Diligence &amp; Trade Verification Standards
          </h2>
          <p
            style={{
              fontSize: '0.92rem',
              color: 'hsl(var(--text-secondary))',
              lineHeight: 1.7,
              margin: '0 0 1.15rem 0',
            }}
          >
            Every playbook in the NegoBid Procurement Hub is tailored for Indian and cross-border B2B commerce—covering official GST Portal taxpayer status checks, MCA corporate registration lookup, pre-production sample approval, mill test certificates (MTC), and staged payment milestones. Always verify GST billing credentials and physical samples before releasing bulk advance payments.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link href="/businesses" className="btn btn-primary btn-sm" style={{ fontWeight: 800 }}>
              Browse Verified Suppliers &amp; Products
            </Link>
            <Link href="/safety" className="btn btn-secondary btn-sm" style={{ fontWeight: 750 }}>
              Trade Safety Policy
            </Link>
            <Link href="/report-abuse" className="btn btn-secondary btn-sm" style={{ fontWeight: 750 }}>
              Report Suspicious Activity
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
