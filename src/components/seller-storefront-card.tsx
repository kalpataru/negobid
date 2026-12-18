import Link from 'next/link'
import { getBusinessTypeLabel, maskGstinForPublic } from '@/lib/negobid-meta'

export interface SellerStorefrontSummary {
  sellerId: string
  handle: string
  companyName: string
  businessType: string | null
  gstin?: string | null
  gstVerified?: boolean
  cityState: string
  primaryCategory?: string
  serviceCoverage?: string | null
  productCount: number
  sampleTitles: string[]
}

function getCompanyInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return 'NB'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

function getCoverageBadge(coverage?: string | null): string {
  if (coverage === 'GLOBAL_EXPORT') return 'Pan-India & Export'
  if (coverage === 'STATE') return 'State-Wide Supply'
  if (coverage === 'LOCAL') return 'Regional Supply'
  return 'Pan-India Supply'
}

export default function SellerStorefrontCard({
  seller,
}: {
  seller: SellerStorefrontSummary
}) {
  const maskedGst = maskGstinForPublic(seller.gstin)
  const initials = getCompanyInitials(seller.companyName)
  const roleLabel = getBusinessTypeLabel(seller.businessType)

  return (
    <article
      className="card"
      style={{
        padding: '1.15rem 1.2rem',
        borderRadius: '18px',
        border: '1px solid hsl(var(--border))',
        borderTop: '3.5px solid hsl(var(--primary))',
        background: 'hsl(var(--bg-card))',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.8rem',
        minWidth: 0,
        height: '100%',
      }}
    >
      {/* Top Identity Row: Monogram Avatar + Role & GST Badges */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', minWidth: 0 }}>
        <div
          aria-hidden="true"
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
            color: '#ffffff',
            fontWeight: 900,
            fontSize: '0.92rem',
            letterSpacing: '0.02em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.16)',
            border: '1px solid rgba(255, 138, 0, 0.35)',
          }}
        >
          {initials}
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.35rem',
              marginBottom: '0.28rem',
            }}
          >
            <span
              style={{
                fontSize: '0.66rem',
                fontWeight: 850,
                padding: '0.15rem 0.52rem',
                borderRadius: '999px',
                background: 'hsl(var(--primary) / 0.12)',
                color: '#c2410c',
                whiteSpace: 'nowrap',
              }}
            >
              {roleLabel.split('/')[0].trim()}
            </span>

            {(maskedGst || seller.gstVerified) && (
              <span
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 850,
                  padding: '0.15rem 0.48rem',
                  borderRadius: '999px',
                  background: 'rgba(16, 185, 129, 0.13)',
                  color: '#047857',
                  whiteSpace: 'nowrap',
                }}
                title={maskedGst ? `GSTIN: ${maskedGst}` : 'GST Verified Business'}
              >
                ✓ GST Verified
              </span>
            )}
          </div>

          <h3
            title={seller.companyName}
            style={{
              margin: 0,
              fontSize: '0.98rem',
              fontWeight: 850,
              lineHeight: 1.28,
              color: 'hsl(var(--text-primary))',
              display: '-webkit-box',
              WebkitLineClamp: 1,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            <Link
              href={`/seller/${seller.handle}`}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              {seller.companyName}
            </Link>
          </h3>

          <div
            style={{
              fontSize: '0.75rem',
              color: 'hsl(var(--text-muted))',
              marginTop: '0.16rem',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {seller.cityState} · {seller.productCount}{' '}
            {seller.productCount === 1 ? 'Catalog Item' : 'Catalog Items'}
          </div>
        </div>
      </div>

      {/* Specialties / Products Summary */}
      <div
        style={{
          background: 'hsl(var(--bg-surface) / 0.7)',
          border: '1px solid hsl(var(--border) / 0.75)',
          borderRadius: '11px',
          padding: '0.52rem 0.7rem',
          minHeight: '3.35rem',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            fontSize: '0.8rem',
            color: 'hsl(var(--text-secondary))',
            lineHeight: 1.48,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          <strong style={{ color: 'hsl(var(--text-primary))' }}>Supplies:</strong>{' '}
          {seller.sampleTitles.join(' • ')}
        </div>
      </div>

      {/* Meta Chips Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
        {seller.primaryCategory && (
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              padding: '0.16rem 0.52rem',
              borderRadius: '6px',
              background: 'hsl(220 85% 50% / 0.08)',
              color: 'hsl(var(--secondary))',
              maxWidth: '100%',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {seller.primaryCategory}
          </span>
        )}
        <span
          style={{
            fontSize: '0.68rem',
            fontWeight: 700,
            padding: '0.16rem 0.52rem',
            borderRadius: '6px',
            background: 'hsl(var(--bg-surface))',
            color: 'hsl(var(--text-muted))',
            whiteSpace: 'nowrap',
          }}
        >
          {getCoverageBadge(seller.serviceCoverage)}
        </span>
      </div>

      {/* Non-Overlapping 2-Button Action Footer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.18fr) minmax(0, 0.82fr)',
          gap: '0.5rem',
          marginTop: 'auto',
          paddingTop: '0.2rem',
        }}
      >
        <Link
          href={`/seller/${seller.handle}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.28rem',
            minWidth: 0,
            padding: '0.54rem 0.65rem',
            borderRadius: '10px',
            fontSize: '0.77rem',
            fontWeight: 800,
            textDecoration: 'none',
            color: '#ffffff',
            background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)',
            boxShadow: '0 3px 10px hsl(var(--primary) / 0.24)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          <span>View Store</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>

        <Link
          href={`/dashboard/messages?create=${seller.sellerId}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 0,
            padding: '0.54rem 0.55rem',
            borderRadius: '10px',
            fontSize: '0.77rem',
            fontWeight: 800,
            textDecoration: 'none',
            color: 'hsl(var(--text-primary))',
            background: 'hsl(var(--bg-card))',
            border: '1.5px solid hsl(var(--border))',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Negotiate
        </Link>
      </div>
    </article>
  )
}
