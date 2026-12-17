'use client'

import { useState } from 'react'
import Link from 'next/link'
import { reportAd } from '@/app/actions/user'

const REPORT_REASONS = [
    'Scam or Fraudulent Listing (Asking for Advance / QR Code)',
    'Duplicate or Repeated Advertisement',
    'Prohibited or Illegal Item / Service',
    'Inaccurate Price, Category, or Misleading Details',
    'Item Already Sold or Listing Expired',
    'Spam, Abusive, or Offensive Content',
    'Other Issue',
]

export default function ReportForm({
    adId,
    isLoggedIn = false,
    compact = false,
}: {
    adId: string
    isLoggedIn?: boolean
    compact?: boolean
}) {
    const [reported, setReported] = useState(false)
    const [open, setOpen] = useState(false)
    const [category, setCategory] = useState(REPORT_REASONS[0])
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
                ✓ Ad reported for review
            </div>
        )
    }

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                style={{
                    color: 'hsl(var(--danger, 0 84% 60%))',
                    fontSize: compact ? '0.73rem' : '0.8rem',
                    fontWeight: 700,
                    border: '1px solid hsl(var(--danger, 0 84% 60%) / 0.25)',
                    background: 'hsl(var(--danger, 0 84% 60%) / 0.05)',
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
                <span>🚩</span>
                <span>{compact ? 'Report Ad' : 'Report This Advertisement'}</span>
            </button>
        )
    }

    if (!isLoggedIn) {
        return (
            <div
                style={{
                    marginTop: '0.5rem',
                    padding: '0.9rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    background: 'hsl(var(--bg-surface))',
                    fontSize: '0.82rem',
                }}
            >
                <p style={{ margin: '0 0 0.65rem 0', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                    Please sign in to report suspicious, duplicate, or prohibited advertisements to our moderation team.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Link
                        href="/auth/login"
                        className="btn btn-primary btn-sm"
                        style={{ fontSize: '0.78rem', fontWeight: 700 }}
                    >
                        Sign In to Report
                    </Link>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.78rem' }}
                    >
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
            const fullReason = details.trim() ? `${category}: ${details.trim()}` : category
            const res = await reportAd(adId, fullReason)
            if (res?.error) {
                setError(res.error)
            } else {
                setReported(true)
            }
        } catch {
            setError('Could not submit report. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            style={{
                marginTop: '0.5rem',
                padding: '0.95rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                background: 'hsl(var(--bg-surface))',
            }}
        >
            <h4 style={{ margin: '0 0 0.6rem 0', fontSize: '0.88rem', fontWeight: 800 }}>
                🚩 Report Advertisement
            </h4>

            {error && (
                <p
                    role="alert"
                    aria-live="assertive"
                    style={{
                        margin: '0 0 0.6rem 0',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '6px',
                        background: 'hsl(var(--danger) / 0.1)',
                        color: 'hsl(var(--danger))',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                    }}
                >
                    {error}
                </p>
            )}

            <label
                htmlFor={`report-reason-${adId}`}
                style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', marginBottom: '0.25rem' }}
            >
                Reason for Report
            </label>
            <select
                id={`report-reason-${adId}`}
                value={category}
                onChange={e => setCategory(e.target.value)}
                style={{
                    width: '100%',
                    padding: '0.5rem',
                    marginBottom: '0.6rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    fontSize: '0.82rem',
                    background: 'hsl(var(--bg-card))',
                    color: 'hsl(var(--text-primary))',
                }}
            >
                {REPORT_REASONS.map(r => (
                    <option key={r} value={r}>
                        {r}
                    </option>
                ))}
            </select>

            <label
                htmlFor={`report-details-${adId}`}
                style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)', marginBottom: '0.25rem' }}
            >
                Additional Details (Optional)
            </label>
            <textarea
                id={`report-details-${adId}`}
                value={details}
                onChange={e => setDetails(e.target.value)}
                rows={2}
                placeholder="Provide any helpful context for our moderators..."
                style={{
                    width: '100%',
                    padding: '0.5rem',
                    marginBottom: '0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    fontSize: '0.82rem',
                    background: 'hsl(var(--bg-card))',
                    color: 'hsl(var(--text-primary))',
                }}
            />

            <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.9rem', fontWeight: 700 }}
                >
                    {submitting ? 'Submitting...' : 'Submit Report'}
                </button>
                <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.9rem' }}
                >
                    Cancel
                </button>
            </div>
        </form>
    )
}
