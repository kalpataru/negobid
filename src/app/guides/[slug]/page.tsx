import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BUYER_GUIDES, getBuyerGuideBySlug } from '@/lib/buyer-guides-data'
import { BASE_URL, getBreadcrumbSchema, getFaqSchema } from '@/lib/seo'
import AdPlacement from '@/components/ad-placement'

export function generateStaticParams() {
  return BUYER_GUIDES.map(guide => ({ slug: guide.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const guide = getBuyerGuideBySlug(slug)
  if (!guide) {
    return {
      title: 'Guide Not Found',
      robots: { index: false, follow: false },
    }
  }

  const canonicalUrl = `${BASE_URL}/guides/${guide.slug}`

  return {
    title: guide.title,
    description: guide.seoDescription,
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
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${guide.shortTitle} | MyAdsIndia`,
      description: guide.seoDescription,
      url: canonicalUrl,
      type: 'article',
      siteName: 'MyAdsIndia',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${guide.shortTitle} | MyAdsIndia`,
      description: guide.seoDescription,
    },
  }
}

export default async function BuyerGuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const guide = getBuyerGuideBySlug(slug)
  if (!guide) notFound()

  const canonicalUrl = `${BASE_URL}/guides/${guide.slug}`
  const otherGuides = BUYER_GUIDES.filter(g => g.slug !== guide.slug)

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Buyer Guides', item: `${BASE_URL}/guides` },
    { name: guide.shortTitle, item: canonicalUrl },
  ])

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.seoDescription,
    datePublished: `${guide.updatedDate}T00:00:00.000Z`,
    dateModified: `${guide.updatedDate}T00:00:00.000Z`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    author: {
      '@type': 'Organization',
      name: 'MyAdsIndia Trust & Safety Editorial Team',
      url: `${BASE_URL}/about`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'MyAdsIndia',
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/logo-icon.png`,
      },
    },
  }

  const faqSchema = getFaqSchema(guide.faqs)

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(var(--bg))', color: 'hsl(var(--text-primary))' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Article Header */}
      <header
        style={{
          padding: '2.5rem 1rem 2.25rem',
          background:
            'radial-gradient(ellipse at 50% -20%, hsl(var(--primary) / 0.12), transparent 70%), hsl(var(--bg-surface))',
          borderBottom: '1px solid hsl(var(--border))',
        }}
      >
        <div className="container" style={{ maxWidth: '880px' }}>
          <nav
            aria-label="Breadcrumb"
            style={{
              fontSize: '0.8rem',
              color: 'var(--muted)',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.35rem',
            }}
          >
            <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
              Home
            </Link>
            <span>&gt;</span>
            <Link href="/guides" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
              Buyer Guides
            </Link>
            <span>&gt;</span>
            <span style={{ color: 'hsl(var(--text-primary))', fontWeight: 700 }}>{guide.shortTitle}</span>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.28rem 0.75rem',
                borderRadius: '999px',
                background: 'hsl(var(--primary) / 0.12)',
                color: 'hsl(var(--primary))',
                fontSize: '0.76rem',
                fontWeight: 800,
              }}
            >
              <span>{guide.icon}</span>
              <span>{guide.category} Inspection Guide</span>
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>
              ⏱️ {guide.readTimeMinutes} min read · Reviewed by MyAdsIndia Trust &amp; Safety Team
            </span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.65rem, 3.8vw, 2.45rem)',
              fontWeight: 900,
              letterSpacing: '-0.025em',
              lineHeight: 1.22,
              margin: '0 0 0.9rem 0',
            }}
          >
            {guide.title}
          </h1>

          <p
            style={{
              fontSize: '1.02rem',
              color: 'hsl(var(--text-secondary))',
              lineHeight: 1.65,
              margin: 0,
            }}
          >
            {guide.excerpt}
          </p>
        </div>
      </header>

      <main className="container" style={{ maxWidth: '880px', padding: '2.5rem 1rem 4.5rem' }}>
        {/* Key Takeaways Box */}
        <section
          className="card"
          style={{
            padding: '1.5rem 1.65rem',
            marginBottom: '2.25rem',
            borderRadius: 'var(--radius-xl)',
            border: '1.5px solid hsl(var(--primary) / 0.25)',
            background: 'linear-gradient(135deg, hsl(var(--primary) / 0.07) 0%, hsl(var(--bg-card)) 100%)',
          }}
        >
          <h2 style={{ fontSize: '1.08rem', fontWeight: 850, margin: '0 0 0.85rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span>⚡</span>
            <span>Quick Pre-Purchase Summary</span>
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', lineHeight: 1.6, fontSize: '0.92rem' }}>
            {guide.keyTakeaways.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </section>

        {/* Detailed Editorial Sections */}
        <article
          className="card"
          style={{
            padding: 'clamp(1.35rem, 3.5vw, 2.35rem)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid hsl(var(--border))',
            display: 'flex',
            flexDirection: 'column',
            gap: '2.1rem',
            lineHeight: 1.78,
            fontSize: '0.97rem',
          }}
        >
          {guide.sections.map((section, idx) => (
            <section key={idx}>
              <h2
                style={{
                  fontSize: '1.3rem',
                  fontWeight: 850,
                  margin: '0 0 0.85rem 0',
                  letterSpacing: '-0.015em',
                  color: 'hsl(var(--text-primary))',
                }}
              >
                {section.heading}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', color: 'hsl(var(--text-secondary))' }}>
                {section.paragraphs.map((p, pIdx) => (
                  <p key={pIdx} style={{ margin: 0 }}>
                    {p}
                  </p>
                ))}
              </div>
              {section.checklist && section.checklist.length > 0 && (
                <div
                  style={{
                    marginTop: '1.1rem',
                    padding: '1.1rem 1.25rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border))',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'hsl(var(--primary))', marginBottom: '0.55rem' }}>
                    ✓ Field Verification Checklist
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.9rem', color: 'hsl(var(--text-primary))' }}>
                    {section.checklist.map((c, cIdx) => (
                      <li key={cIdx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          ))}

          {/* Red Flags Warning Box */}
          <section
            style={{
              padding: '1.35rem 1.5rem',
              borderRadius: 'var(--radius-lg)',
              background: 'hsl(0 84% 60% / 0.07)',
              border: '1.5px solid hsl(0 84% 60% / 0.28)',
            }}
          >
            <h2 style={{ fontSize: '1.12rem', fontWeight: 850, margin: '0 0 0.7rem 0', color: 'hsl(0 72% 45%)' }}>
              🚩 Walk Away Immediately If You Notice These Red Flags
            </h2>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'hsl(var(--text-primary))' }}>
              {guide.redFlags.map((flag, idx) => (
                <li key={idx}>{flag}</li>
              ))}
            </ul>
          </section>

          {/* FAQs */}
          <section>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 850, margin: '0 0 1rem 0' }}>
              Frequently Asked Questions
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {guide.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '1.1rem 1.25rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border))',
                  }}
                >
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 800, margin: '0 0 0.4rem 0' }}>{faq.q}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'hsl(var(--text-secondary))', margin: 0, lineHeight: 1.6 }}>
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </article>

        <AdPlacement type="horizontal" label="Advertisement" hasContent={true} />

        {/* Action Strip */}
        <section
          className="card"
          style={{
            marginTop: '1.75rem',
            padding: '1.5rem',
            borderRadius: 'var(--radius-xl)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 850, margin: '0 0 0.25rem 0' }}>
              Ready to browse local {guide.category} listings?
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', margin: 0 }}>
              Connect directly with local sellers via secure In-App Chat with 0% middleman commission.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Link href={`/ads/category/${guide.categorySlug}`} className="btn btn-primary btn-sm" style={{ fontWeight: 800 }}>
              Browse {guide.category} Ads &rarr;
            </Link>
            <Link href="/guides" className="btn btn-secondary btn-sm" style={{ fontWeight: 750 }}>
              All Buyer Guides
            </Link>
          </div>
        </section>

        {/* Related Buyer Guides */}
        <section style={{ marginTop: '2.5rem' }}>
          <h2 style={{ fontSize: '1.18rem', fontWeight: 850, margin: '0 0 1rem 0' }}>
            More Indian Buyer Safety &amp; Inspection Guides
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
              gap: '0.95rem',
            }}
          >
            {otherGuides.map(other => (
              <Link
                key={other.slug}
                href={`/guides/${other.slug}`}
                className="card"
                style={{
                  padding: '1.1rem',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid hsl(var(--border))',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                }}
              >
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'hsl(var(--primary))' }}>
                  {other.icon} {other.category} · {other.readTimeMinutes} min read
                </span>
                <span style={{ fontSize: '0.92rem', fontWeight: 800, lineHeight: 1.38 }}>
                  {other.shortTitle}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
