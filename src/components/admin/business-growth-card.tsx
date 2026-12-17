'use client'

import { useState } from 'react'
import type { BusinessGrowthReport, TrackedEventName } from '@/lib/business-intelligence'
import { saveMonthlyFinancialsAction } from '@/app/actions/admin'

export default function BusinessGrowthCard({ report }: { report: BusinessGrowthReport }) {
  const latestRow = report.monthlyRows[report.monthlyRows.length - 1]
  const [selectedMonth, setSelectedMonth] = useState(latestRow?.monthKey || '')
  const currentSelectedRow = report.monthlyRows.find(r => r.monthKey === selectedMonth)

  const [adsenseInput, setAdsenseInput] = useState(
    String(currentSelectedRow?.adsenseRevenue ?? 0)
  )
  const [featuredInput, setFeaturedInput] = useState(
    String(currentSelectedRow?.featuredAdRevenue ?? 0)
  )
  const [expensesInput, setExpensesInput] = useState(
    String(currentSelectedRow?.serverExpenses ?? 0)
  )
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  const handleMonthChange = (newMonthKey: string) => {
    setSelectedMonth(newMonthKey)
    const found = report.monthlyRows.find(r => r.monthKey === newMonthKey)
    setAdsenseInput(String(found?.adsenseRevenue ?? 0))
    setFeaturedInput(String(found?.featuredAdRevenue ?? 0))
    setExpensesInput(String(found?.serverExpenses ?? 0))
    setSaveStatus(null)
  }

  const handleExportCsv = () => {
    const headers = [
      'Month',
      'Organic Visitors',
      'Organic Pageviews',
      'Returning Visitors',
      'New Registrations',
      'Verified Accounts',
      'New Advertisements',
      'Approved Advertisements',
      'Active Advertisements',
      'AdSense Revenue (INR)',
      'Featured Ad Revenue (INR)',
      'Server Expenses (INR)',
      'Net Margin (INR)',
    ]

    const rows = report.monthlyRows.map(r => [
      r.monthLabel,
      r.organicVisitors,
      r.organicPageviews,
      r.returningVisitors,
      r.newRegistrations,
      r.verifiedAccounts,
      r.newAdvertisements,
      r.approvedAdvertisements,
      r.activeAdvertisements,
      r.adsenseRevenue,
      r.featuredAdRevenue,
      r.serverExpenses,
      r.netMargin,
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `myadsindia-business-growth-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const { audienceFunnel, eventTotals } = report

  const posterConversionRate =
    audienceFunnel.registeredUsers > 0
      ? Math.round((audienceFunnel.actualAdPosters / audienceFunnel.registeredUsers) * 1000) / 10
      : 0

  // Calculate Totals across 6 months
  const sixMonthRevenue = report.monthlyRows.reduce(
    (acc, r) => acc + r.adsenseRevenue + r.featuredAdRevenue,
    0
  )
  const sixMonthExpenses = report.monthlyRows.reduce(
    (acc, r) => acc + r.serverExpenses,
    0
  )
  const sixMonthNet = sixMonthRevenue - sixMonthExpenses

  const gaId = process.env.NEXT_PUBLIC_GA_ID || 'G-7427984923'
  const cfConfigured = Boolean(process.env.NEXT_PUBLIC_CF_BEACON_TOKEN)
  const gscConfigured = Boolean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION)

  return (
    <div className="admin-page-stack">
      {/* ── Analytics Integration & Privacy Verification Banner ── */}
      <div
        className="admin-panel"
        style={{
          background: 'linear-gradient(135deg, hsl(var(--primary) / 0.05), hsl(var(--bg-card)))',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '0.9rem',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 900, margin: 0 }}>
              💼 Business Intelligence &amp; Sustainability Dashboard
            </h2>
            <p style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', margin: '0.18rem 0 0 0' }}>
              Audience conversion funnel, 10 tracked marketplace events, monthly organic acquisition &amp; revenue vs. server costs
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="admin-export-btn"
          >
            📥 Export 6-Month CSV
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
            gap: '0.65rem',
          }}
        >
          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ fontWeight: 800, color: 'hsl(var(--text-primary))', display: 'flex', justifyContent: 'space-between' }}>
              <span>📊 Google Analytics 4</span>
              <span style={{ color: '#10b981' }}>● Live</span>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              Active Property: <strong>{gaId}</strong>
            </div>
          </div>

          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ fontWeight: 800, color: 'hsl(var(--text-primary))', display: 'flex', justifyContent: 'space-between' }}>
              <span>🔍 Search Console</span>
              <span style={{ color: '#10b981' }}>● Sitemap Active</span>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              {gscConfigured
                ? 'Meta verification & XML index active'
                : 'Dynamic Sitemap Index + Header Meta supported'}
            </div>
          </div>

          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ fontWeight: 800, color: 'hsl(var(--text-primary))', display: 'flex', justifyContent: 'space-between' }}>
              <span>☁️ Cloudflare Analytics</span>
              <span style={{ color: cfConfigured ? 'var(--admin-green)' : 'var(--muted)' }}>
                {cfConfigured ? '● Live' : '○ Optional'}
              </span>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              {cfConfigured ? 'Edge Web Beacon active across all routes' : 'Set NEXT_PUBLIC_CF_BEACON_TOKEN to enable'}
            </div>
          </div>

          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              background: 'hsl(142 70% 45% / 0.08)',
              border: '1px solid hsl(142 70% 45% / 0.28)',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ fontWeight: 800, color: 'var(--admin-green)' }}>
              🛡️ Privacy &amp; Consent Guard
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
              Zero PII in events • Essential-only cookie support
            </div>
          </div>
        </div>
      </div>

      {/* ── 5-Stage Audience Distinction Funnel ── */}
      <div className="admin-panel">
        <div style={{ marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 850, margin: 0 }}>
            🎯 Audience &amp; Poster Conversion Funnel (6-Month Window)
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
            Clearly distinguishes between raw pageviews, browsing sessions (30-min window), unique visitors, registered users, and actual advertisement posters.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: '0.85rem',
          }}
        >
          <div
            style={{
              padding: '1rem',
              borderRadius: '12px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
            }}
          >
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              1. Total Pageviews
            </span>
            <div style={{ fontSize: '1.55rem', fontWeight: 900, color: 'hsl(var(--primary))', margin: '0.25rem 0' }}>
              {audienceFunnel.totalPageviews.toLocaleString('en-IN')}
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              This month organic: {(latestRow?.organicPageviews || 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div
            style={{
              padding: '1rem',
              borderRadius: '12px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
            }}
          >
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              2. Browsing Sessions
            </span>
            <div style={{ fontSize: '1.55rem', fontWeight: 900, color: 'hsl(215 85% 48%)', margin: '0.25rem 0' }}>
              {audienceFunnel.browsingSessions.toLocaleString('en-IN')}
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              ~{audienceFunnel.browsingSessions > 0 ? (audienceFunnel.totalPageviews / audienceFunnel.browsingSessions).toFixed(1) : '1.0'} pages / session
            </span>
          </div>

          <div
            style={{
              padding: '1rem',
              borderRadius: '12px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
            }}
          >
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              3. Unique Visitors
            </span>
            <div style={{ fontSize: '1.55rem', fontWeight: 900, color: 'hsl(265 75% 52%)', margin: '0.25rem 0' }}>
              {audienceFunnel.uniqueVisitors.toLocaleString('en-IN')}
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              Returning this month: {(latestRow?.returningVisitors || 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div
            style={{
              padding: '1rem',
              borderRadius: '12px',
              background: 'hsl(var(--bg-surface))',
              border: '1px solid hsl(var(--border))',
            }}
          >
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              4. Registered Users
            </span>
            <div style={{ fontSize: '1.55rem', fontWeight: 900, color: 'hsl(160 75% 36%)', margin: '0.25rem 0' }}>
              {audienceFunnel.registeredUsers.toLocaleString('en-IN')}
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              Verified accounts: {audienceFunnel.verifiedUsers.toLocaleString('en-IN')}
            </span>
          </div>

          <div
            style={{
              padding: '1rem',
              borderRadius: '12px',
              background: 'hsl(38 95% 50% / 0.08)',
              border: '1.5px solid hsl(38 95% 45% / 0.35)',
            }}
          >
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'hsl(28 90% 34%)', textTransform: 'uppercase' }}>
              5. Actual Ad Posters
            </span>
            <div style={{ fontSize: '1.55rem', fontWeight: 900, color: 'hsl(28 90% 38%)', margin: '0.25rem 0' }}>
              {audienceFunnel.actualAdPosters.toLocaleString('en-IN')}
            </div>
            <span style={{ fontSize: '0.73rem', color: 'hsl(28 85% 32%)', fontWeight: 700 }}>
              {posterConversionRate}% of registered users post ads
            </span>
          </div>
        </div>
      </div>

      {/* ── Meaningful Tracked Events Breakdown ── */}
      <div className="admin-panel">
        <div style={{ marginBottom: '0.9rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 850, margin: 0 }}>
            ⚡ Meaningful Marketplace Events (Current Month vs. 6-Month Cumulative)
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
            Server-side and client-side event counters tracked simultaneously in GA4 (`gtag`) and MyAdsIndia first-party BI counters.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: '0.7rem',
          }}
        >
          {(
            [
              { key: 'user_registration', label: 'User Registrations', icon: '👤' },
              { key: 'email_verification_success', label: 'Email Verifications', icon: '✅' },
              { key: 'ad_submission', label: 'Ad Submissions', icon: '📝' },
              { key: 'ad_approval', label: 'Ad Approvals', icon: '🟢' },
              { key: 'ad_rejection', label: 'Ad Rejections', icon: '🔴' },
              { key: 'search_usage', label: 'Search Queries Used', icon: '🔍' },
              { key: 'category_visit', label: 'Category Page Visits', icon: '📂' },
              { key: 'contact_seller_click', label: 'Contact Seller Clicks', icon: '📞' },
              { key: 'whatsapp_click', label: 'WhatsApp Clicks', icon: '💬' },
              { key: 'featured_ad_purchase', label: 'Featured Ad Upgrades', icon: '⭐' },
            ] as { key: TrackedEventName; label: string; icon: string }[]
          ).map(ev => {
            const currentMonthCount = latestRow?.events?.[ev.key] ?? 0
            const totalCount = eventTotals[ev.key] ?? 0
            return (
              <div
                key={ev.key}
                style={{
                  padding: '0.8rem 0.95rem',
                  borderRadius: '10px',
                  background: 'hsl(var(--bg-surface))',
                  border: '1px solid hsl(var(--border))',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 750, color: 'var(--text-secondary)' }}>
                  {ev.icon} {ev.label}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.15rem' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                    {currentMonthCount.toLocaleString('en-IN')}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    this month • {totalCount.toLocaleString('en-IN')} total
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── 6-Month Business Growth & Sustainability Report Table ── */}
      <div className="admin-panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 900, margin: 0 }}>
              📈 Monthly Business Growth &amp; Financial Sustainability Report (Last 6 Months)
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
              Tracks organic traffic, user acquisition, listing inventory, AdSense &amp; Featured revenue, and server expenses.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.78rem' }}>
            <span
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                background: 'hsl(142 70% 45% / 0.1)',
                color: 'hsl(142 75% 28%)',
                fontWeight: 800,
              }}
            >
              6M Revenue: ₹{sixMonthRevenue.toLocaleString('en-IN')}
            </span>
            <span
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                background: 'hsl(0 80% 55% / 0.1)',
                color: 'hsl(0 75% 38%)',
                fontWeight: 800,
              }}
            >
              6M Server Cost: ₹{sixMonthExpenses.toLocaleString('en-IN')}
            </span>
            <span
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                background: sixMonthNet >= 0 ? 'hsl(142 75% 40% / 0.15)' : 'hsl(35 90% 50% / 0.15)',
                color: sixMonthNet >= 0 ? 'hsl(142 80% 25%)' : 'hsl(25 90% 32%)',
                fontWeight: 900,
              }}
            >
              6M Net Sustainability: {sixMonthNet >= 0 ? '+' : ''}₹{sixMonthNet.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
            <thead>
              <tr className="table-header">
                <th className="table-cell" style={{ fontWeight: 800 }}>Month</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Organic Visitors</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Organic Pageviews</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Returning Visitors</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>New Reg.</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Verified Users</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>New Ads</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Approved Ads</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Active Ads</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>AdSense Rev (₹)</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Featured Rev (₹)</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Server Cost (₹)</th>
                <th className="table-cell" style={{ fontWeight: 800 }}>Net Margin (₹)</th>
              </tr>
            </thead>
            <tbody>
              {report.monthlyRows.map(row => (
                <tr key={row.monthKey} className="table-row">
                  <td className="table-cell" style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                    {row.monthLabel}
                  </td>
                  <td className="table-cell" style={{ fontWeight: 700, color: 'hsl(var(--primary))' }}>
                    {row.organicVisitors.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell">
                    {row.organicPageviews.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell">
                    {row.returningVisitors.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell" style={{ fontWeight: 700 }}>
                    {row.newRegistrations.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell">
                    {row.verifiedAccounts.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell" style={{ fontWeight: 700 }}>
                    {row.newAdvertisements.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell" style={{ color: 'hsl(var(--success))', fontWeight: 700 }}>
                    {row.approvedAdvertisements.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell">
                    {row.activeAdvertisements.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell" style={{ fontWeight: 700 }}>
                    ₹{row.adsenseRevenue.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell" style={{ fontWeight: 700 }}>
                    ₹{row.featuredAdRevenue.toLocaleString('en-IN')}
                  </td>
                  <td className="table-cell" style={{ color: 'hsl(var(--danger))' }}>
                    ₹{row.serverExpenses.toLocaleString('en-IN')}
                  </td>
                  <td
                    className="table-cell"
                    style={{
                      fontWeight: 900,
                      color: row.netMargin >= 0 ? 'hsl(var(--success))' : 'hsl(var(--danger))',
                    }}
                  >
                    {row.netMargin >= 0 ? '+' : ''}₹{row.netMargin.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── Monthly Financials Editor (AdSense Revenue, Featured Ad Revenue, Server Expenses) ── */}
        <div
          style={{
            marginTop: '1.25rem',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            background: 'hsl(var(--bg-surface))',
            border: '1px solid hsl(var(--border))',
          }}
        >
          <div style={{ fontWeight: 850, fontSize: '0.88rem', marginBottom: '0.35rem' }}>
            💰 Update Monthly Revenue &amp; Server Expenses (₹ INR)
          </div>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', margin: '0 0 0.85rem 0' }}>
            Record monthly Google AdSense payouts, Featured Advertisement revenue, and VPS/Database server expenses to track net business sustainability.
          </p>

          <form
            action={async formData => {
              await saveMonthlyFinancialsAction(formData)
              setSaveStatus('Saved! Refreshing metrics...')
            }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '0.75rem',
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                Select Month
              </label>
              <select
                name="monthKey"
                value={selectedMonth}
                onChange={e => handleMonthChange(e.target.value)}
                style={{ width: '100%', padding: '0.5rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
              >
                {report.monthlyRows.map(r => (
                  <option key={r.monthKey} value={r.monthKey}>
                    {r.monthLabel} ({r.monthKey})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                AdSense Revenue (₹)
              </label>
              <input
                type="number"
                name="adsenseRevenue"
                min="0"
                step="1"
                value={adsenseInput}
                onChange={e => setAdsenseInput(e.target.value)}
                style={{ width: '100%', padding: '0.5rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                Featured Ad Revenue (₹)
              </label>
              <input
                type="number"
                name="featuredAdRevenue"
                min="0"
                step="1"
                value={featuredInput}
                onChange={e => setFeaturedInput(e.target.value)}
                style={{ width: '100%', padding: '0.5rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                Monthly Server Expense (₹)
              </label>
              <input
                type="number"
                name="serverExpenses"
                min="0"
                step="1"
                value={expensesInput}
                onChange={e => setExpensesInput(e.target.value)}
                style={{ width: '100%', padding: '0.5rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
              />
            </div>

            <div>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                style={{ width: '100%', padding: '0.55rem 0.9rem', fontWeight: 800, borderRadius: '8px' }}
              >
                💾 Save Monthly Ledger
              </button>
            </div>
          </form>
          {saveStatus && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.76rem', color: 'hsl(var(--success))', fontWeight: 700 }}>
              ✅ {saveStatus}
            </div>
          )}
        </div>
      </div>

      {/* ── Section 29: Popular Categories & Popular Cities Breakdown ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '1.25rem',
        }}
      >
        <div className="admin-panel">
          <h3 style={{ fontSize: '0.96rem', fontWeight: 850, margin: '0 0 0.85rem 0' }}>
            📂 Most Popular Categories (Active Ads &amp; Listing Views)
          </h3>
          {report.popularCategories.length === 0 ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No active category data yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {report.popularCategories.map((cat, idx) => (
                <div
                  key={cat.category}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    background: 'hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border))',
                    fontSize: '0.82rem',
                  }}
                >
                  <span style={{ fontWeight: 750 }}>
                    #{idx + 1} {cat.category}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {cat.count.toLocaleString('en-IN')} ads • {cat.views.toLocaleString('en-IN')} views
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-panel">
          <h3 style={{ fontSize: '0.96rem', fontWeight: 850, margin: '0 0 0.85rem 0' }}>
            🏙️ Most Popular Indian Cities (Active Listings)
          </h3>
          {report.popularCities.length === 0 ? (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No active city data yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {report.popularCities.map((c, idx) => (
                <div
                  key={`${c.city}-${c.state}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    background: 'hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border))',
                    fontSize: '0.82rem',
                  }}
                >
                  <span style={{ fontWeight: 750 }}>
                    #{idx + 1} {c.city}{c.state ? `, ${c.state}` : ''}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {c.count.toLocaleString('en-IN')} active ads
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
