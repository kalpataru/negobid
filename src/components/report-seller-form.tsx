'use client'

import { useState } from 'react'
import Link from 'next/link'
import { reportSeller } from '@/app/actions/user'

const SELLER_REPORT_REASONS = [
    'Asking for Advance Payment or Sending QR Code to Scan',
    'Suspected Fake Identity or Impersonation (e.g. Army/CISF Transfer)',
    'Posting Multiple Spam or Duplicate Listings',
    'Selling Prohibited, Counterfeit, or Illegal Goods',
    'Abusive, Harassing, or Unprofessional Behavior',
    'Other Trust or Safety Concern',
]

export default function ReportSellerForm({
    sellerId,
    sellerName = 'Seller',
    isLoggedIn = false,
    compact = false,
}: {
    sellerId: string
    sellerName?: string
    isLoggedIn?: boolean
    compact?: boolean
}) {
    const [reported, setReported] = useState(false)
    const [open, setOpen] = useState(false)
    const [category, setCategory] = useState(SELLER_REPORT_REASONS[0])
    const [details, setDetails] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [submitting, setSubmitting] = useState(false)

    if (reported) {
        return (
            <div
                style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'hsl(142 70% 45% / 0.1)',
                    border: '1px solid hsl(142 70% 45% / 0.3)',
                    color: 'hsl(142 72% 28%)',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    textAlign: 'center',
                }}
            >
                ✓ Seller report submitted
            </div>
        )
    }

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                style={{
                    color: 'hsl(var(--text-secondary))',
                    fontSize: compact ? '0.73rem' : '0.78rem',
                    fontWeight: 700,
                    border: '1px solid hsl(var(--border))',
                    background: 'hsl(var(--bg-surface))',
                    borderRadius: '999px',
                    cursor: 'pointer',
                    padding: compact ? '0.3rem 0.7rem' : '0.42rem 0.85rem',
                    width: compact ? 'auto' : '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.3rem',
                    whiteSpace: 'nowrap',
                }}
            >
                <span>🛡️</span>
                <span>{compact ? 'Report Seller' : `Report Seller (${sellerName})`}</span>
            </button>
        )
    }

    if (!isLoggedIn) {
        return (
            <div
                style={{
                    marginTop: '0.5rem',
                    padding: '0.85rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    background: 'hsl(var(--bg-surface))',
                    fontSize: '0.8rem',
                }}
            >
                <p style={{ margin: '0 0 0.6rem 0', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                    Please sign in to report a seller account to our moderation team.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Link href="/auth/login" className="btn btn-primary btn-sm" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
                        Sign In to Report Seller
                    </Link>
                    <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary btn-sm" style={{ fontSize: '0.76rem' }}>
                        Cancel
                    </button>
                </div>
            </div>
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)
        setSubmitting(true)
        try {
            const fullReason = details.trim() ? `${category} — ${details.trim()}` : category
            const res = await reportSeller(sellerId, fullReason)
            if (res?.error) {
                setError(res.error)
            } else {
                setReported(true)
            }
        } catch {
            setError('Failed to submit seller report. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            style={{
                marginTop: '0.5rem',
                padding: '0.9rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                background: 'hsl(var(--bg-surface))',
            }}
        >
            <h4 style={{ margin: '0 0 0.55rem 0', fontSize: '0.85rem', fontWeight: 800 }}>
                🛡️ Report Seller: {sellerName}
            </h4>

            {error && (
                <p
                    role="alert"
                    aria-live="assertive"
                    style={{
                        margin: '0 0 0.55rem 0',
                        padding: '0.4rem 0.6rem',
                        borderRadius: '6px',
                        background: 'hsl(var(--danger) / 0.1)',
                        color: 'hsl(var(--danger))',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                    }}
                >
                    {error}
                </p>
            )}

            <label
                htmlFor={`seller-report-reason-${sellerId}`}
                style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: 'var(--muted)', marginBottom: '0.25rem' }}
            >
                Concern / Violation
            </label>
            <select
                id={`seller-report-reason-${sellerId}`}
                value={category}
                onChange={e => setCategory(e.target.value)}
                style={{
                    width: '100%',
                    padding: '0.45rem',
                    marginBottom: '0.55rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    fontSize: '0.8rem',
                    background: 'hsl(var(--bg-card))',
                    color: 'hsl(var(--text-primary))',
                }}
            >
                {SELLER_REPORT_REASONS.map(r => (
                    <option key={r} value={r}>
                        {r}
                    </option>
                ))}
            </select>

            <label
                htmlFor={`seller-report-details-${sellerId}`}
                style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: 'var(--muted)', marginBottom: '0.25rem' }}
            >
                Additional Context (Optional)
            </label>
            <textarea
                id={`seller-report-details-${sellerId}`}
                value={details}
                onChange={e => setDetails(e.target.value)}
                rows={2}
                placeholder="Describe what happened..."
                style={{
                    width: '100%',
                    padding: '0.45rem',
                    marginBottom: '0.6rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    fontSize: '0.8rem',
                    background: 'hsl(var(--bg-card))',
                    color: 'hsl(var(--text-primary))',
                }}
            />

            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem', fontWeight: 700 }}
                >
                    {submitting ? 'Submitting...' : 'Submit Seller Report'}
                </button>
                <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem' }}
                >
                    Cancel
                </button>
            </div>
        </form>
    )
}
