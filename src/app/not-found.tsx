import Link from 'next/link'

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-heading"
      style={{
        minHeight: '72vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2.5rem 1rem',
        background: 'hsl(var(--bg))',
      }}
    >
      <div
        style={{
          maxWidth: '560px',
          width: '100%',
          background: 'hsl(var(--bg-card))',
          border: '1.5px solid hsl(var(--border))',
          borderRadius: '18px',
          padding: '2.75rem 2rem',
          textAlign: 'center',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div
          aria-hidden="true"
          style={{ fontSize: '3.75rem', marginBottom: '0.6rem', lineHeight: 1 }}
        >
          🔍
        </div>
        <h1
          id="not-found-heading"
          style={{
            fontSize: 'clamp(1.5rem, 4vw, 1.9rem)',
            fontWeight: 850,
            color: 'hsl(var(--text-primary))',
            margin: '0.4rem 0 0.65rem',
            letterSpacing: '-0.02em',
          }}
        >
          Page or Listing Not Found (404)
        </h1>
        <p
          style={{
            fontSize: '0.95rem',
            color: 'hsl(var(--text-secondary))',
            lineHeight: 1.6,
            marginBottom: '1.75rem',
          }}
        >
          The advertisement or page you requested may have expired, been sold, or moved to a new location. Try browsing our active categories or searching for similar listings across India.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
            marginBottom: '1.75rem',
          }}
        >
          <Link
            href="/ads"
            className="btn btn-primary"
            style={{ padding: '0.7rem 1.4rem', fontWeight: 750 }}
          >
            Browse Active Ads
          </Link>
          <Link
            href="/"
            className="btn btn-secondary"
            style={{ padding: '0.7rem 1.4rem', fontWeight: 750 }}
          >
            Return to Homepage
          </Link>
        </div>

        <div
          style={{
            borderTop: '1px solid hsl(var(--border))',
            paddingTop: '1.15rem',
            fontSize: '0.82rem',
            color: 'hsl(var(--text-secondary))',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: '0.55rem' }}>
            Popular Categories:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'center' }}>
            {[
              { label: 'Real Estate', href: '/ads/category/real-estate' },
              { label: 'Vehicles', href: '/ads/category/vehicles' },
              { label: 'Mobiles & Tablets', href: '/ads/category/mobile-phones' },
              { label: 'Jobs', href: '/ads/category/jobs' },
              { label: 'Electronics', href: '/ads/category/electronics' },
            ].map(cat => (
              <Link
                key={cat.href}
                href={cat.href}
                style={{
                  padding: '0.3rem 0.7rem',
                  borderRadius: '999px',
                  background: 'hsl(var(--bg-surface))',
                  border: '1px solid hsl(var(--border))',
                  fontWeight: 650,
                  color: 'hsl(var(--text-primary))',
                }}
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
