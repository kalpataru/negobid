'use client'

import { useState } from 'react'
import { updateCodeInjectionSettings } from '@/app/actions/admin'

interface CodeInjectionCardProps {
    initialHeaderCode: string
    initialFooterCode: string
    initialHeaderEnabled: boolean
    initialFooterEnabled: boolean
}

const META_VERIFY_TEMPLATE = `<!-- Search Engine Verification Tags -->
<meta name="google-site-verification" content="YOUR_GOOGLE_VERIFICATION_CODE" />
<meta name="msvalidate.01" content="YOUR_BING_VERIFICATION_CODE" />`

export default function CodeInjectionCard({
    initialHeaderCode,
    initialFooterCode,
    initialHeaderEnabled,
    initialFooterEnabled,
}: CodeInjectionCardProps) {
    const [headerCode, setHeaderCode] = useState(initialHeaderCode || '')
    const [footerCode, setFooterCode] = useState(initialFooterCode || '')
    const [headerEnabled, setHeaderEnabled] = useState(initialHeaderEnabled)
    const [footerEnabled, setFooterEnabled] = useState(initialFooterEnabled)
    const [saving, setSaving] = useState(false)
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

    async function handleSave(e: React.FormEvent) {
        e.preventDefault()
        setSaving(true)
        setFeedback(null)

        try {
            const res = await updateCodeInjectionSettings({
                headerCode,
                footerCode,
                headerEnabled,
                footerEnabled
            })

            if (res?.error) {
                setFeedback({ type: 'error', message: res.error })
            } else {
                setFeedback({
                    type: 'success',
                    message: 'Header & Footer code saved and published live across all pages!'
                })
            }
        } catch (err: any) {
            setFeedback({
                type: 'error',
                message: err?.message || 'Failed to save code injection settings.'
            })
        } finally {
            setSaving(false)
        }
    }

    const hasHeaderCode = headerCode.trim().length > 0
    const hasFooterCode = footerCode.trim().length > 0

    return (
        <div className="admin-panel" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem', paddingBottom: '0.9rem', borderBottom: '1px solid hsl(var(--border))' }}>
                <div>
                    <h2 style={{ fontSize: '1.12rem', fontWeight: 850, margin: 0, color: 'hsl(var(--text-primary))', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span>💻</span>
                        <span>Site-Wide Header &amp; Footer Code Injection</span>
                    </h2>
                    <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.8rem', margin: '0.22rem 0 0' }}>
                        Inject search verification meta tags, analytics scripts (GTM, Microsoft Clarity), or custom HTML across public routes.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span className={`badge ${headerEnabled && hasHeaderCode ? 'badge-success' : 'badge-secondary'}`} style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                        {headerEnabled && hasHeaderCode ? '🟢 Head Script Live' : hasHeaderCode ? '⏸️ Head Paused' : '⚪ Head Empty'}
                    </span>
                    <span className={`badge ${footerEnabled && hasFooterCode ? 'badge-success' : 'badge-secondary'}`} style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                        {footerEnabled && hasFooterCode ? '🟢 Footer Script Live' : hasFooterCode ? '⏸️ Footer Paused' : '⚪ Footer Empty'}
                    </span>
                </div>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* 1. HEADER CODE */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <label style={{ fontWeight: 800, fontSize: '0.88rem', color: 'hsl(var(--text-primary))', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span>Header Code (<code>&lt;head&gt;</code>)</span>
                            <span style={{ fontSize: '0.72rem', fontWeight: 650, color: 'var(--muted)' }}>• {headerCode.length} chars</span>
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                onClick={() => setHeaderCode(prev => (prev.trim() ? `${prev.trim()}\n\n${META_VERIFY_TEMPLATE}` : META_VERIFY_TEMPLATE))}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem', fontWeight: 750, borderRadius: '999px' }}
                            >
                                + Verification Template
                            </button>
                            {hasHeaderCode && (
                                <button
                                    type="button"
                                    onClick={() => setHeaderCode('')}
                                    style={{ background: 'none', border: 'none', color: 'hsl(var(--danger))', fontSize: '0.75rem', fontWeight: 750, cursor: 'pointer' }}
                                >
                                    Clear
                                </button>
                            )}
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 800, padding: '0.22rem 0.6rem', borderRadius: '999px', background: headerEnabled ? 'hsl(var(--success) / 0.12)' : 'hsl(var(--bg-surface))', color: headerEnabled ? 'hsl(var(--success))' : 'var(--muted)' }}>
                                <input
                                    type="checkbox"
                                    checked={headerEnabled}
                                    onChange={(e) => setHeaderEnabled(e.target.checked)}
                                    style={{ width: '14px', height: '14px', accentColor: 'hsl(var(--primary))', margin: 0 }}
                                />
                                <span>{headerEnabled ? 'Enabled' : 'Paused'}</span>
                            </label>
                        </div>
                    </div>

                    <textarea
                        value={headerCode}
                        onChange={(e) => setHeaderCode(e.target.value)}
                        rows={6}
                        spellCheck={false}
                        className="admin-code-editor"
                        placeholder={`<meta name="google-site-verification" content="..." />`}
                    />
                </div>

                {/* 2. FOOTER CODE */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <label style={{ fontWeight: 800, fontSize: '0.88rem', color: 'hsl(var(--text-primary))', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span>Footer Code (Before <code>&lt;/body&gt;</code>)</span>
                            <span style={{ fontSize: '0.72rem', fontWeight: 650, color: 'var(--muted)' }}>• {footerCode.length} chars</span>
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                            {hasFooterCode && (
                                <button
                                    type="button"
                                    onClick={() => setFooterCode('')}
                                    style={{ background: 'none', border: 'none', color: 'hsl(var(--danger))', fontSize: '0.75rem', fontWeight: 750, cursor: 'pointer' }}
                                >
                                    Clear
                                </button>
                            )}
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 800, padding: '0.22rem 0.6rem', borderRadius: '999px', background: footerEnabled ? 'hsl(var(--success) / 0.12)' : 'hsl(var(--bg-surface))', color: footerEnabled ? 'hsl(var(--success))' : 'var(--muted)' }}>
                                <input
                                    type="checkbox"
                                    checked={footerEnabled}
                                    onChange={(e) => setFooterEnabled(e.target.checked)}
                                    style={{ width: '14px', height: '14px', accentColor: 'hsl(var(--primary))', margin: 0 }}
                                />
                                <span>{footerEnabled ? 'Enabled' : 'Paused'}</span>
                            </label>
                        </div>
                    </div>

                    <textarea
                        value={footerCode}
                        onChange={(e) => setFooterCode(e.target.value)}
                        rows={7}
                        spellCheck={false}
                        className="admin-code-editor"
                        placeholder={`<!-- Paste optional footer script or widget HTML here -->`}
                    />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid hsl(var(--border))' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                        🛡️ Changes take effect immediately across all public pages without requiring a redeploy.
                    </span>
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn btn-primary btn-sm"
                        style={{ padding: '0.6rem 1.35rem', fontWeight: 850, fontSize: '0.85rem', borderRadius: '10px' }}
                    >
                        {saving ? 'Saving Scripts...' : '💾 Publish Header & Footer Code'}
                    </button>
                </div>

                {feedback && (
                    <div
                        style={{
                            padding: '0.75rem 1rem',
                            borderRadius: '10px',
                            background: feedback.type === 'success' ? 'hsl(142 65% 40% / 0.12)' : 'hsl(0 80% 50% / 0.12)',
                            border: `1px solid ${feedback.type === 'success' ? 'hsl(142 65% 40% / 0.3)' : 'hsl(0 80% 50% / 0.3)'}`,
                            color: feedback.type === 'success' ? 'hsl(142 65% 35%)' : 'hsl(0 80% 50%)',
                            fontSize: '0.84rem',
                            fontWeight: 750
                        }}
                    >
                        {feedback.type === 'success' ? '✅ ' : '⚠️ '}{feedback.message}
                    </div>
                )}
            </form>
        </div>
    )
}
