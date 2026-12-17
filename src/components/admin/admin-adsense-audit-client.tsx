'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export type FlagReasonCode =
  | 'EXTERNAL_URL'
  | 'SEO_SPAM'
  | 'SAFETY_RISK'
  | 'THIN_CONTENT'
  | 'NO_IMAGE'
  | 'DUPLICATE_TITLE'
  | 'RAW_PHONE'

export interface FlaggedAdAuditItem {
  id: string
  slug: string | null
  title: string
  category: string
  city: string | null
  state: string | null
  wordCount: number
  hasRealImage: boolean
  isFeatured: boolean
  createdAt: string
  sellerName: string
  sellerEmail: string
  snippet: string
  detectedMatches: string[]
  reasons: FlagReasonCode[]
  severity: 'HIGH' | 'MEDIUM'
}

export interface AdSenseReadinessSummary {
  totalActiveAds: number
  qualityActiveAds: number
  flaggedActiveAds: number
  highSeverityCount: number
  activeCategoriesCount: number
  activeCitiesCount: number
  publishedGuidesCount: number
  readinessScore: number
}

const REASON_LABELS: Record<FlagReasonCode, { label: string; bg: string; color: string }> = {
  EXTERNAL_URL: { label: '🔗 External URL / Backlink', bg: 'rgba(239, 68, 68, 0.14)', color: '#dc2626' },
  SEO_SPAM: { label: '🚫 SEO / Guest-Post Blog Spam', bg: 'rgba(239, 68, 68, 0.14)', color: '#dc2626' },
  SAFETY_RISK: { label: '⚠️ Scam / Restricted Keyword', bg: 'rgba(239, 68, 68, 0.16)', color: '#b91c1c' },
  NO_IMAGE: { label: '🖼️ Missing Real Photo', bg: 'rgba(245, 158, 11, 0.16)', color: '#d97706' },
  THIN_CONTENT: { label: '📝 Thin (<25 Words)', bg: 'rgba(245, 158, 11, 0.16)', color: '#b45309' },
  DUPLICATE_TITLE: { label: '👯 Duplicate Title', bg: 'rgba(139, 92, 246, 0.14)', color: '#7c3aed' },
  RAW_PHONE: { label: '📞 Raw Phone in Text', bg: 'rgba(59, 130, 246, 0.14)', color: '#2563eb' },
}

export default function AdminAdSenseAuditClient({
  summary,
  initialItems,
}: {
  summary: AdSenseReadinessSummary
  initialItems: FlaggedAdAuditItem[]
}) {
  const router = useRouter()
  const [items, setItems] = useState<FlaggedAdAuditItem[]>(initialItems)
  const [filter, setFilter] = useState<'ALL' | FlagReasonCode>('ALL')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const filteredItems = useMemo(() => {
    if (filter === 'ALL') return items
    return items.filter(item => item.reasons.includes(filter))
  }, [items, filter])

  const allVisibleSelected =
    filteredItems.length > 0 && filteredItems.every(item => selectedIds.includes(item.id))

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredItems.map(i => i.id))
      setSelectedIds(prev => prev.filter(id => !visibleSet.has(id)))
    } else {
      const merged = new Set([...selectedIds, ...filteredItems.map(i => i.id)])
      setSelectedIds(Array.from(merged))
    }
  }

  const toggleOne = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  async function runCleanupAction(
    action: 'unpublish' | 'reject_delete' | 'strip_links_phones',
    targetIds: string[]
  ) {
    if (targetIds.length === 0 || busy) return
    if (
      action === 'reject_delete' &&
      !window.confirm(
        `Reject & delete ${targetIds.length} selected listing(s)? Their public URLs will immediately return HTTP 404 so Google drops them from its index.`
      )
    ) {
      return
    }

    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/adsense-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, adIds: targetIds }),
      })
      const data = await res.json()
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error || 'Action failed.' })
        return
      }

      if (action === 'unpublish' || action === 'reject_delete') {
        const removed = new Set(targetIds)
        setItems(prev => prev.filter(item => !removed.has(item.id)))
        setSelectedIds(prev => prev.filter(id => !removed.has(id)))
        setNotice({
          type: 'ok',
          text:
            action === 'unpublish'
              ? `Unpublished ${data.affected} listing(s). They now return HTTP 404 to public bots and are excluded from sitemap.xml.`
              : `Rejected & removed ${data.affected} spam listing(s). Public URLs now return HTTP 404.`,
        })
      } else {
        setSelectedIds([])
        setNotice({
          type: 'ok',
          text: `Stripped raw URLs & phone numbers from ${data.affected} listing(s). Refreshing scan...`,
        })
        router.refresh()
      }
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Network error while running cleanup.' })
    } finally {
      setBusy(false)
    }
  }

  const scoreColor =
    summary.readinessScore >= 85
      ? '#16a34a'
      : summary.readinessScore >= 65
        ? '#d97706'
        : '#dc2626'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Scorecard & Technical Checklist */}
      <div
        className="card"
        style={{
          padding: '1.4rem 1.5rem',
          borderRadius: '18px',
          border: '1.5px solid hsl(var(--primary) / 0.25)',
          background:
            'linear-gradient(135deg, hsl(var(--bg-card)) 0%, hsl(var(--primary) / 0.05) 100%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.15rem',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                padding: '0.22rem 0.68rem',
                borderRadius: '999px',
                background: 'hsl(var(--primary) / 0.14)',
                color: 'hsl(var(--primary))',
                fontSize: '0.72rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '0.4rem',
              }}
            >
              🛡️ Google AdSense Approval Readiness Scanner
            </span>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 900, margin: 0 }}>
              Content Quality &amp; Legacy Spam Audit
            </h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--muted)', margin: '0.2rem 0 0 0' }}>
              Clean pre-filter spam, external backlinks, and ultra-thin (&lt;25 word) ads before requesting AdSense review.
            </p>
          </div>

          <div
            style={{
              padding: '0.8rem 1.2rem',
              borderRadius: '14px',
              background: 'hsl(var(--bg-card))',
              border: `2px solid ${scoreColor}`,
              textAlign: 'center',
              minWidth: '140px',
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--muted)' }}>
              Readiness Score
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 900, color: scoreColor, lineHeight: 1.15 }}>
              {summary.readinessScore}/100
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))',
            gap: '0.75rem',
            marginBottom: '1.1rem',
          }}
        >
          <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 700 }}>Quality Active Ads</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#16a34a' }}>
              {summary.qualityActiveAds} <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>/ 50+ target</span>
            </div>
          </div>
          <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 700 }}>Flagged Active Ads</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: items.length > 0 ? '#dc2626' : '#16a34a' }}>
              {items.length} <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>(target: 0)</span>
            </div>
          </div>
          <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 700 }}>Indexed Active Categories</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>{summary.activeCategoriesCount}</div>
          </div>
          <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 700 }}>Indexed Active Cities</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>{summary.activeCitiesCount}</div>
          </div>
          <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', background: 'hsl(var(--bg-card))', border: '1px solid hsl(var(--border))' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--muted)', fontWeight: 700 }}>Editorial Buyer Guides</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#16a34a' }}>
              {summary.publishedGuidesCount} Live
            </div>
          </div>
        </div>

        {/* Verified Code Safeguards Strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.45rem',
            fontSize: '0.74rem',
            fontWeight: 750,
          }}
        >
          {[
            '✅ ads.txt DIRECT Record Active',
            '✅ Auto-Ads Blocked on /auth, /dashboard & 0-Ad Pages',
            '✅ 0-Listing Categories & Cities Set to noindex + Excluded from Sitemap',
            '✅ Deleted/Unpublished Spam Returns HTTP 404',
            '✅ Free-Ad JSON-LD Scrubbed of Links/Phones',
            '✅ Consent Mode v2 Initialized & Legacy Trackers Removed',
          ].map(check => (
            <span
              key={check}
              style={{
                padding: '0.28rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(22, 163, 74, 0.1)',
                color: '#15803d',
                border: '1px solid rgba(22, 163, 74, 0.25)',
              }}
            >
              {check}
            </span>
          ))}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          style={{
            padding: '0.85rem 1.1rem',
            borderRadius: '12px',
            fontWeight: 750,
            fontSize: '0.86rem',
            background: notice.type === 'ok' ? 'rgba(22, 163, 74, 0.12)' : 'rgba(220, 38, 38, 0.12)',
            color: notice.type === 'ok' ? '#15803d' : '#b91c1c',
            border: `1px solid ${notice.type === 'ok' ? 'rgba(22, 163, 74, 0.3)' : 'rgba(220, 38, 38, 0.3)'}`,
          }}
        >
          {notice.type === 'ok' ? '✅ ' : '⚠️ '}
          {notice.text}
        </div>
      )}

      {/* Filter Pills + Bulk Action Bar */}
      <div
        className="card"
        style={{
          padding: '1rem 1.2rem',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
          {(
            [
              ['ALL', `All Flagged (${items.length})`],
              ['EXTERNAL_URL', '🔗 URLs / Backlinks'],
              ['SEO_SPAM', '🚫 SEO / Promo Spam'],
              ['SAFETY_RISK', '⚠️ Scam Keywords'],
              ['THIN_CONTENT', '📝 Thin (<25 Words)'],
              ['NO_IMAGE', '🖼️ No Photo'],
              ['DUPLICATE_TITLE', '👯 Duplicates'],
              ['RAW_PHONE', '📞 Raw Phone'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setFilter(code)}
              className="btn btn-sm"
              style={{
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: 800,
                padding: '0.35rem 0.75rem',
                background: filter === code ? 'hsl(var(--primary))' : 'hsl(var(--bg-surface))',
                color: filter === code ? '#fff' : 'hsl(var(--text-primary))',
                border: filter === code ? 'none' : '1px solid hsl(var(--border))',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredItems.length > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.6rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid hsl(var(--border))',
            }}
          >
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', fontWeight: 750, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAllVisible}
              />
              <span>
                Select All Visible ({selectedIds.length} selected)
              </span>
            </label>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const highRiskIds = items
                    .filter(
                      i =>
                        i.reasons.includes('SEO_SPAM') ||
                        i.reasons.includes('EXTERNAL_URL') ||
                        i.reasons.includes('SAFETY_RISK')
                    )
                    .map(i => i.id)
                  setSelectedIds(highRiskIds)
                }}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.76rem', fontWeight: 800 }}
              >
                ⚡ Select All SEO &amp; Link Spam
              </button>
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={() => runCleanupAction('strip_links_phones', selectedIds)}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.76rem', fontWeight: 800 }}
              >
                🧹 Strip URLs &amp; Phones ({selectedIds.length})
              </button>
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={() => runCleanupAction('unpublish', selectedIds)}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.76rem', fontWeight: 800, color: '#b45309' }}
              >
                ⏸️ Unpublish Selected ({selectedIds.length})
              </button>
              <button
                type="button"
                disabled={busy || selectedIds.length === 0}
                onClick={() => runCleanupAction('reject_delete', selectedIds)}
                className="btn btn-sm"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  background: '#dc2626',
                  color: '#fff',
                  border: 'none',
                }}
              >
                🗑️ Reject &amp; Delete Spam ({selectedIds.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results List */}
      {filteredItems.length === 0 ? (
        <div
          className="card"
          style={{
            padding: '3rem 1.5rem',
            textAlign: 'center',
            borderRadius: '18px',
          }}
        >
          <div style={{ fontSize: '2.6rem', marginBottom: '0.5rem' }}>🎉</div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 850, margin: '0 0 0.35rem 0' }}>
            Zero Flagged Active Listings in This Filter!
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--muted)', maxWidth: '520px', margin: '0 auto' }}>
            All active listings pass this AdSense content check. Remember to resubmit <code>sitemap.xml</code> in Google Search Console and allow 10–14 days for re-indexing before requesting AdSense review.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredItems.map(item => {
            const isChecked = selectedIds.includes(item.id)
            return (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: '1.05rem 1.2rem',
                  borderRadius: '14px',
                  border:
                    item.severity === 'HIGH'
                      ? '1.5px solid rgba(220, 38, 38, 0.35)'
                      : '1px solid hsl(var(--border))',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', flex: 1, minWidth: '240px' }}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleOne(item.id)}
                      style={{ marginTop: '0.28rem' }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.35rem' }}>
                        {item.reasons.map(r => (
                          <span
                            key={r}
                            style={{
                              padding: '0.16rem 0.52rem',
                              borderRadius: '999px',
                              fontSize: '0.69rem',
                              fontWeight: 800,
                              background: REASON_LABELS[r].bg,
                              color: REASON_LABELS[r].color,
                            }}
                          >
                            {REASON_LABELS[r].label}
                          </span>
                        ))}
                        <span style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 700 }}>
                          · {item.wordCount} words · {item.category}
                          {item.city ? ` · ${item.city}` : ''}
                        </span>
                      </div>

                      <Link
                        href={`/ads/${item.slug || item.id}`}
                        target="_blank"
                        style={{
                          fontSize: '0.98rem',
                          fontWeight: 850,
                          color: 'hsl(var(--text-primary))',
                          textDecoration: 'none',
                        }}
                      >
                        {item.title} ↗
                      </Link>

                      <p
                        style={{
                          fontSize: '0.82rem',
                          color: 'hsl(var(--text-secondary))',
                          margin: '0.3rem 0 0 0',
                          lineHeight: 1.5,
                          wordBreak: 'break-word',
                        }}
                      >
                        {item.snippet || '(Empty description)'}
                      </p>

                      {item.detectedMatches.length > 0 && (
                        <div style={{ fontSize: '0.74rem', color: '#dc2626', fontWeight: 700, marginTop: '0.25rem' }}>
                          Matched: {item.detectedMatches.slice(0, 5).join(', ')}
                        </div>
                      )}

                      <div style={{ fontSize: '0.73rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                        Seller: <strong>{item.sellerName}</strong> ({item.sellerEmail}) · Posted{' '}
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {(item.reasons.includes('EXTERNAL_URL') || item.reasons.includes('RAW_PHONE')) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runCleanupAction('strip_links_phones', [item.id])}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.73rem', fontWeight: 800 }}
                      >
                        🧹 Strip Link/Phone
                      </button>
                    )}
                    <Link
                      href={`/dashboard/user/ads/${item.id}/edit`}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.73rem', fontWeight: 750 }}
                    >
                      ✏️ Edit
                    </Link>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runCleanupAction('unpublish', [item.id])}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.73rem', fontWeight: 800, color: '#b45309' }}
                    >
                      ⏸️ Unpublish
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runCleanupAction('reject_delete', [item.id])}
                      className="btn btn-sm"
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: 800,
                        background: '#dc2626',
                        color: '#fff',
                        border: 'none',
                      }}
                    >
                      🗑️ Delete Spam
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
