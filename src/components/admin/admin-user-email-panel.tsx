'use client'

import { useState, useMemo, useEffect } from 'react'

export interface AdminEmailRecipient {
    id: string
    name: string | null
    email: string
    role: string
    emailVerified: boolean
    adsCount?: number
}

type EmailTemplateKey = 'verification' | 'photo_quality' | 'promotional' | 'account' | 'custom'

interface TemplatePreset {
    key: EmailTemplateKey
    icon: string
    label: string
    desc: string
    subject: string
    heading: string
    message: string
    ctaLabel: string
    ctaUrl: string
}

const TEMPLATE_PRESETS: TemplatePreset[] = [
    {
        key: 'verification',
        icon: '✅',
        label: 'Email Verification',
        desc: 'Auto-generates a fresh 24h verification link & button for each selected user',
        subject: 'Verify your MyAdsIndia email address',
        heading: 'Confirm your email address',
        message: '',
        ctaLabel: '',
        ctaUrl: '',
    },
    {
        key: 'photo_quality',
        icon: '📷',
        label: 'Photo Quality Issue',
        desc: 'Ask user to replace blurry, watermarked, or low-quality ad photos',
        subject: 'Action needed: Please update your listing photos on MyAdsIndia',
        heading: 'Improve your listing photos for faster approval',
        message:
            'We reviewed your recent listing on MyAdsIndia and noticed that the uploaded photos are unclear, cropped, or do not clearly show the item/service.\n\nTo help your ad get approved quickly and attract genuine local buyers, please upload up to 5 clear, well-lit, real photos (without watermarks or screenshots) from your My Listings dashboard.',
        ctaLabel: 'Update My Listing Photos',
        ctaUrl: 'https://www.myadsindia.com/dashboard/user/ads',
    },
    {
        key: 'promotional',
        icon: '🎉',
        label: 'Promotional / Offer',
        desc: 'Share marketplace updates, free posting reminders, or plan promotions',
        subject: 'Post up to 5 Free Ads this month on MyAdsIndia!',
        heading: 'Reach thousands of local buyers at 0% commission',
        message:
            'Good news from MyAdsIndia! You can now post up to 5 free classified ads every month with up to 5 photos per listing — and even choose All Over India visibility for nationwide reach.\n\nHave something to sell, rent, or promote? Publish your ad in 30 seconds and connect directly with buyers via WhatsApp, phone, or live chat.',
        ctaLabel: 'Post a Free Ad Now',
        ctaUrl: 'https://www.myadsindia.com/dashboard/user/post',
    },
    {
        key: 'account',
        icon: '🛡️',
        label: 'Account Issue',
        desc: 'Notify user about account compliance, moderation, or profile updates',
        subject: 'Important notice regarding your MyAdsIndia account',
        heading: 'Important update on your MyAdsIndia account',
        message:
            'We are reaching out regarding an important update on your MyAdsIndia account. Please review your active listings and account details to ensure everything follows our community and posting guidelines.\n\nIf you have any questions or need assistance, simply reply directly to this email and our support team will help you right away.',
        ctaLabel: 'Review My Account',
        ctaUrl: 'https://www.myadsindia.com/dashboard/user',
    },
    {
        key: 'custom',
        icon: '✍️',
        label: 'Custom Email',
        desc: 'Write any custom subject, heading, body (supports {{name}}), and CTA button',
        subject: '',
        heading: '',
        message: '',
        ctaLabel: '',
        ctaUrl: '',
    },
]

export default function AdminUserEmailPanel({
    users,
    initialSelectedUserId,
}: {
    users: AdminEmailRecipient[]
    initialSelectedUserId?: string
}) {
    const [isOpen, setIsOpen] = useState(Boolean(initialSelectedUserId))
    const [selectedIds, setSelectedIds] = useState<string[]>(() =>
        initialSelectedUserId && users.some(u => u.id === initialSelectedUserId)
            ? [initialSelectedUserId]
            : []
    )
    const [filterText, setFilterText] = useState('')
    const [template, setTemplate] = useState<EmailTemplateKey>('verification')
    const [subject, setSubject] = useState(TEMPLATE_PRESETS[0].subject)
    const [heading, setHeading] = useState(TEMPLATE_PRESETS[0].heading)
    const [message, setMessage] = useState(TEMPLATE_PRESETS[0].message)
    const [ctaLabel, setCtaLabel] = useState(TEMPLATE_PRESETS[0].ctaLabel)
    const [ctaUrl, setCtaUrl] = useState(TEMPLATE_PRESETS[0].ctaUrl)
    const [sending, setSending] = useState(false)
    const [result, setResult] = useState<{
        type: 'success' | 'error'
        text: string
        failures?: Array<{ email: string; reason: string }>
    } | null>(null)

    useEffect(() => {
        if (initialSelectedUserId && users.some(u => u.id === initialSelectedUserId)) {
            setSelectedIds(prev => (prev.includes(initialSelectedUserId) ? prev : [...prev, initialSelectedUserId]))
            setIsOpen(true)
        }
    }, [initialSelectedUserId, users])

    const filteredUsers = useMemo(() => {
        const q = filterText.trim().toLowerCase()
        if (!q) return users
        return users.filter(
            u =>
                (u.name || '').toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.role.toLowerCase().includes(q)
        )
    }, [users, filterText])

    const unverifiedCount = useMemo(
        () => users.filter(u => !u.emailVerified).length,
        [users]
    )

    const handleSelectTemplate = (key: EmailTemplateKey) => {
        setTemplate(key)
        setResult(null)
        const preset = TEMPLATE_PRESETS.find(p => p.key === key)
        if (preset) {
            setSubject(preset.subject)
            setHeading(preset.heading)
            setMessage(preset.message)
            setCtaLabel(preset.ctaLabel)
            setCtaUrl(preset.ctaUrl)
        }
    }

    const toggleUser = (id: string) => {
        setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
    }

    const handleSelectAllVisible = () => {
        setSelectedIds(filteredUsers.map(u => u.id))
    }

    const handleSelectUnverified = () => {
        setSelectedIds(users.filter(u => !u.emailVerified).map(u => u.id))
    }

    const handleClearSelection = () => {
        setSelectedIds([])
    }

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        setResult(null)

        if (selectedIds.length === 0) {
            setResult({ type: 'error', text: 'Please select at least one recipient user.' })
            return
        }

        if (template !== 'verification' && (!subject.trim() || !message.trim())) {
            setResult({ type: 'error', text: 'Please fill in both the Email Subject and Message Body.' })
            return
        }

        setSending(true)
        try {
            const res = await fetch('/api/admin/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userIds: selectedIds,
                    template,
                    subject,
                    heading,
                    message,
                    ctaLabel,
                    ctaUrl,
                }),
            })
            const data = await res.json()
            if (!res.ok) {
                setResult({ type: 'error', text: data?.error || 'Failed to send emails.' })
            } else if (data.sentCount > 0) {
                setResult({
                    type: 'success',
                    text: `Sent successfully to ${data.sentCount} of ${data.totalRequested} selected user(s).${data.failedCount > 0 ? ` (${data.failedCount} failed)` : ''}`,
                    failures: data.failures || [],
                })
            } else {
                setResult({
                    type: 'error',
                    text: 'No emails could be delivered. Please check Resend configuration or recipient addresses.',
                    failures: data.failures || [],
                })
            }
        } catch (err: any) {
            setResult({ type: 'error', text: err?.message || 'Network error while sending emails.' })
        } finally {
            setSending(false)
        }
    }

    return (
        <div
            className="card"
            id="admin-email-composer"
            style={{
                padding: '1rem 1.2rem',
                borderRadius: '16px',
                border: isOpen ? '1.5px solid hsl(var(--primary) / 0.45)' : '1px solid hsl(var(--border))',
                background: 'hsl(var(--bg-card))',
            }}
        >
            {/* Header Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span
                        style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            background: 'linear-gradient(135deg, #ff6b00, #e11d48)',
                            color: '#fff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.1rem',
                            flexShrink: 0,
                        }}
                    >
                        ✉️
                    </span>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 850 }}>
                            Admin Email Dispatch Center
                        </h2>
                        <p style={{ margin: '0.1rem 0 0', fontSize: '0.78rem', color: 'var(--muted)' }}>
                            Email any selected users for verification, photo quality issues, promotions, account alerts, or custom messages
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {selectedIds.length > 0 && (
                        <span className="badge badge-primary" style={{ fontSize: '0.74rem', fontWeight: 800 }}>
                            {selectedIds.length} selected
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsOpen(v => !v)}
                        className={`btn btn-sm ${isOpen ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ borderRadius: '999px', fontWeight: 800, padding: '0.42rem 0.95rem' }}
                    >
                        {isOpen ? '▲ Collapse Composer' : '✉️ Compose & Send Email'}
                    </button>
                </div>
            </div>

            {isOpen && (
                <form onSubmit={handleSend} style={{ marginTop: '1.15rem', paddingTop: '1.1rem', borderTop: '1px solid hsl(var(--border))', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                    {/* Step 1: Select Recipients */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.55rem' }}>
                            <label style={{ fontWeight: 800, fontSize: '0.84rem' }}>
                                1. Select Recipients ({selectedIds.length} of {users.length} users on this page)
                            </label>
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    onClick={handleSelectAllVisible}
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontSize: '0.72rem', padding: '0.24rem 0.6rem', borderRadius: '999px', fontWeight: 750 }}
                                >
                                    Select All ({filteredUsers.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSelectUnverified}
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontSize: '0.72rem', padding: '0.24rem 0.6rem', borderRadius: '999px', fontWeight: 750 }}
                                >
                                    Select Unverified ({unverifiedCount})
                                </button>
                                {selectedIds.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleClearSelection}
                                        className="btn btn-ghost btn-sm"
                                        style={{ fontSize: '0.72rem', padding: '0.24rem 0.6rem', borderRadius: '999px', fontWeight: 750 }}
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                        </div>

                        <input
                            type="text"
                            value={filterText}
                            onChange={e => setFilterText(e.target.value)}
                            placeholder="Filter users on this page by name, email, or role..."
                            className="mai-input"
                            style={{ marginBottom: '0.55rem', padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}
                        />

                        <div
                            style={{
                                maxHeight: '190px',
                                overflowY: 'auto',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '12px',
                                background: 'hsl(var(--bg-surface))',
                                padding: '0.4rem',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))',
                                gap: '0.35rem',
                            }}
                        >
                            {filteredUsers.length === 0 ? (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '1rem', fontSize: '0.8rem', color: 'var(--muted)' }}>
                                    No users match this filter.
                                </div>
                            ) : (
                                filteredUsers.map(u => {
                                    const checked = selectedIds.includes(u.id)
                                    return (
                                        <label
                                            key={u.id}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.55rem',
                                                padding: '0.45rem 0.6rem',
                                                borderRadius: '9px',
                                                cursor: 'pointer',
                                                border: checked
                                                    ? '1.5px solid hsl(var(--primary))'
                                                    : '1px solid hsl(var(--border) / 0.7)',
                                                background: checked
                                                    ? 'hsl(var(--primary) / 0.09)'
                                                    : 'hsl(var(--bg-card))',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleUser(u.id)}
                                                style={{ accentColor: 'hsl(var(--primary))', width: '15px', height: '15px', flexShrink: 0 }}
                                            />
                                            <span style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                                                <span style={{ display: 'block', fontWeight: 750, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {u.name || 'User'}{' '}
                                                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: u.emailVerified ? 'hsl(142 70% 35%)' : 'hsl(38 92% 42%)' }}>
                                                        {u.emailVerified ? '✅' : '⚠️'}
                                                    </span>
                                                </span>
                                                <span style={{ display: 'block', fontSize: '0.71rem', color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {u.email}
                                                </span>
                                            </span>
                                        </label>
                                    )
                                })
                            )}
                        </div>
                    </div>

                    {/* Step 2: Choose Email Reason / Template */}
                    <div>
                        <label style={{ display: 'block', fontWeight: 800, fontSize: '0.84rem', marginBottom: '0.55rem' }}>
                            2. Choose Email Purpose / Template
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.5rem' }}>
                            {TEMPLATE_PRESETS.map(preset => {
                                const active = template === preset.key
                                return (
                                    <button
                                        key={preset.key}
                                        type="button"
                                        onClick={() => handleSelectTemplate(preset.key)}
                                        style={{
                                            textAlign: 'left',
                                            padding: '0.6rem 0.75rem',
                                            borderRadius: '11px',
                                            border: active
                                                ? '2px solid hsl(var(--primary))'
                                                : '1.5px solid hsl(var(--border))',
                                            background: active
                                                ? 'hsl(var(--primary) / 0.08)'
                                                : 'hsl(var(--bg-surface))',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        <div style={{ fontWeight: 800, fontSize: '0.8rem', marginBottom: '0.15rem' }}>
                                            {preset.icon} {preset.label}
                                        </div>
                                        <div style={{ fontSize: '0.69rem', color: 'var(--muted)', lineHeight: 1.35 }}>
                                            {preset.desc}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Step 3: Email Content */}
                    {template === 'verification' ? (
                        <div
                            style={{
                                padding: '0.85rem 1rem',
                                borderRadius: '12px',
                                background: 'hsl(142 70% 45% / 0.08)',
                                border: '1px solid hsl(142 70% 45% / 0.3)',
                                fontSize: '0.82rem',
                                lineHeight: 1.55,
                            }}
                        >
                            ✅ <strong>Automatic Verification Link Dispatch:</strong> Each selected user will receive the official branded <strong>Verify your MyAdsIndia email address</strong> email with a fresh, secure 24-hour verification button and link.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                                <div>
                                    <label className="mai-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
                                        Email Subject <span className="mai-req">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={subject}
                                        onChange={e => setSubject(e.target.value)}
                                        placeholder="Enter email subject..."
                                        className="mai-input"
                                    />
                                </div>
                                <div>
                                    <label className="mai-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
                                        Email Banner Heading
                                    </label>
                                    <input
                                        type="text"
                                        value={heading}
                                        onChange={e => setHeading(e.target.value)}
                                        placeholder="Headline displayed inside the email..."
                                        className="mai-input"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mai-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
                                    Message Body <span className="mai-req">*</span>{' '}
                                    <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--muted)' }}>
                                        (Tip: Greeting &quot;Hi Name,&quot; is added automatically; use blank lines for paragraphs)
                                    </span>
                                </label>
                                <textarea
                                    rows={5}
                                    required
                                    value={message}
                                    onChange={e => setMessage(e.target.value)}
                                    placeholder="Write your email message to the selected user(s)..."
                                    className="mai-textarea"
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                                <div>
                                    <label className="mai-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
                                        Action Button Label (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={ctaLabel}
                                        onChange={e => setCtaLabel(e.target.value)}
                                        placeholder="e.g. Update My Listing Photos"
                                        className="mai-input"
                                    />
                                </div>
                                <div>
                                    <label className="mai-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
                                        Action Button URL (Optional)
                                    </label>
                                    <input
                                        type="url"
                                        value={ctaUrl}
                                        onChange={e => setCtaUrl(e.target.value)}
                                        placeholder="https://www.myadsindia.com/dashboard/user/ads"
                                        className="mai-input"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Result Banner */}
                    {result && (
                        <div
                            role="status"
                            style={{
                                padding: '0.8rem 1rem',
                                borderRadius: '12px',
                                background: result.type === 'success' ? 'hsl(142 70% 45% / 0.1)' : 'hsl(var(--danger) / 0.1)',
                                border: `1px solid ${result.type === 'success' ? 'hsl(142 70% 40% / 0.35)' : 'hsl(var(--danger) / 0.35)'}`,
                                color: result.type === 'success' ? 'hsl(142 70% 30%)' : 'hsl(var(--danger))',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                            }}
                        >
                            <div>{result.type === 'success' ? '✅' : '⚠️'} {result.text}</div>
                            {result.failures && result.failures.length > 0 && (
                                <ul style={{ margin: '0.45rem 0 0 1.1rem', padding: 0, fontWeight: 500, fontSize: '0.76rem' }}>
                                    {result.failures.slice(0, 5).map((f, idx) => (
                                        <li key={idx}>{f.email}: {f.reason}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {/* Submit Row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                            Dispatched from <strong>hello@myadsindia.com</strong> via Resend with brand styling &amp; audit logging.
                        </span>
                        <button
                            type="submit"
                            disabled={sending || selectedIds.length === 0}
                            className="btn btn-primary"
                            style={{
                                borderRadius: '999px',
                                fontWeight: 850,
                                padding: '0.55rem 1.35rem',
                                opacity: sending || selectedIds.length === 0 ? 0.6 : 1,
                            }}
                        >
                            {sending
                                ? '⏳ Sending Emails...'
                                : `🚀 Send Email to ${selectedIds.length} User${selectedIds.length === 1 ? '' : 's'}`}
                        </button>
                    </div>
                </form>
            )}
        </div>
    )
}
