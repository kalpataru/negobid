'use client'

import { useEffect, useState, useTransition } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { moderateAd } from '@/app/actions/admin'
import {
    AD_REJECTION_PRESETS,
    type AdRejectionPresetCode,
} from '@/lib/rejection-reasons'

interface RejectAdButtonProps {
    adId: string
    adTitle: string
    defaultReasonCode?: AdRejectionPresetCode
    compact?: boolean
    label?: string
}

export default function RejectAdButton({
    adId,
    adTitle,
    defaultReasonCode = 'ADD_IMAGE',
    compact = false,
    label = '❌ Reject',
}: RejectAdButtonProps) {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [isPending, startTransition] = useTransition()
    const [error, setError] = useState<string | null>(null)

    const initialPreset =
        AD_REJECTION_PRESETS.find(p => p.code === defaultReasonCode) ||
        AD_REJECTION_PRESETS[0]

    const [selectedCode, setSelectedCode] = useState<AdRejectionPresetCode>(
        initialPreset.code
    )
    const [customTitle, setCustomTitle] = useState('')
    const [message, setMessage] = useState(initialPreset.defaultMessage)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (!open) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isPending) {
                setOpen(false)
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [open, isPending])

    const handleSelectPreset = (code: AdRejectionPresetCode) => {
        setSelectedCode(code)
        setError(null)
        const preset = AD_REJECTION_PRESETS.find(p => p.code === code)
        if (preset) {
            setMessage(preset.defaultMessage)
        }
    }

    const handleConfirmReject = (e: React.FormEvent) => {
        e.preventDefault()
        const activePreset = AD_REJECTION_PRESETS.find(p => p.code === selectedCode)
        const trimmedMessage = message.trim()
        const trimmedCustomTitle = customTitle.trim()

        if (selectedCode === 'CUSTOM' && !trimmedMessage && !trimmedCustomTitle) {
            setError('Please enter a custom rejection reason so the seller knows what to fix.')
            return
        }

        const finalLabel =
            selectedCode === 'CUSTOM'
                ? trimmedCustomTitle || 'Moderator Feedback'
                : activePreset?.label || 'Listing Correction Needed'

        const finalMessage =
            trimmedMessage ||
            activePreset?.defaultMessage ||
            'Please update your listing details and resubmit for approval.'

        setError(null)
        startTransition(async () => {
            const res = await moderateAd(adId, 'REJECTED', {
                code: selectedCode,
                label: finalLabel,
                message: finalMessage,
            })
            if (res && 'error' in res && res.error) {
                setError(res.error)
                return
            }
            setOpen(false)
            router.refresh()
        })
    }

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    const preset =
                        AD_REJECTION_PRESETS.find(p => p.code === defaultReasonCode) ||
                        AD_REJECTION_PRESETS[0]
                    setSelectedCode(preset.code)
                    setMessage(preset.defaultMessage)
                    setCustomTitle('')
                    setError(null)
                    setOpen(true)
                }}
                className="btn btn-sm"
                style={{
                    background: 'hsl(var(--danger) / 0.1)',
                    color: 'hsl(var(--danger))',
                    border: '1px solid hsl(var(--danger) / 0.28)',
                    fontWeight: 800,
                    fontSize: compact ? '0.74rem' : '0.78rem',
                    padding: compact ? '0.33rem 0.68rem' : '0.4rem 0.85rem',
                    cursor: 'pointer',
                }}
                title="Select a reason to reject this ad and email the seller to edit & repost"
            >
                {label}
            </button>

            {mounted &&
                open &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={`reject-modal-title-${adId}`}
                        onClick={() => {
                            if (!isPending) setOpen(false)
                        }}
                        style={{
                            position: 'fixed',
                            inset: 0,
                            zIndex: 9999,
                            background: 'rgba(15, 23, 42, 0.62)',
                            backdropFilter: 'blur(4px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '1rem',
                        }}
                    >
                        <div
                            onClick={e => e.stopPropagation()}
                            style={{
                                width: '100%',
                                maxWidth: '540px',
                                maxHeight: '90vh',
                                overflowY: 'auto',
                                background: 'hsl(var(--bg-card))',
                                color: 'hsl(var(--text-primary))',
                                borderRadius: '18px',
                                border: '1.5px solid hsl(var(--border))',
                                boxShadow: '0 24px 54px rgba(15, 23, 42, 0.32)',
                                padding: '1.25rem 1.3rem',
                            }}
                        >
                            {/* Header */}
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
                                    gap: '0.75rem',
                                    marginBottom: '0.85rem',
                                }}
                            >
                                <div style={{ minWidth: 0 }}>
                                    <div
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.3rem',
                                            padding: '0.15rem 0.55rem',
                                            borderRadius: '999px',
                                            background: 'hsl(var(--danger) / 0.12)',
                                            color: 'hsl(var(--danger))',
                                            fontSize: '0.68rem',
                                            fontWeight: 850,
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.03em',
                                            marginBottom: '0.3rem',
                                        }}
                                    >
                                        ❌ Reject Ad &amp; Notify Seller
                                    </div>
                                    <h3
                                        id={`reject-modal-title-${adId}`}
                                        style={{
                                            margin: 0,
                                            fontSize: '1.05rem',
                                            fontWeight: 900,
                                            lineHeight: 1.3,
                                        }}
                                    >
                                        Why is this listing being rejected?
                                    </h3>
                                    <p
                                        style={{
                                            margin: '0.2rem 0 0',
                                            fontSize: '0.78rem',
                                            color: 'var(--muted)',
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                        }}
                                        title={adTitle}
                                    >
                                        Ad: <strong>{adTitle}</strong>
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => !isPending && setOpen(false)}
                                    aria-label="Close modal"
                                    style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '999px',
                                        border: '1px solid hsl(var(--border))',
                                        background: 'hsl(var(--bg-surface))',
                                        color: 'hsl(var(--text-secondary))',
                                        fontWeight: 800,
                                        cursor: isPending ? 'not-allowed' : 'pointer',
                                        flexShrink: 0,
                                    }}
                                >
                                    ✕
                                </button>
                            </div>

                            <form onSubmit={handleConfirmReject} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                {/* Preset Reason Chips */}
                                <div>
                                    <label
                                        style={{
                                            display: 'block',
                                            fontSize: '0.76rem',
                                            fontWeight: 800,
                                            marginBottom: '0.45rem',
                                            color: 'hsl(var(--text-secondary))',
                                        }}
                                    >
                                        1. Select Rejection Reason:
                                    </label>
                                    <div
                                        style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))',
                                            gap: '0.45rem',
                                        }}
                                    >
                                        {AD_REJECTION_PRESETS.map(preset => {
                                            const active = selectedCode === preset.code
                                            return (
                                                <button
                                                    key={preset.code}
                                                    type="button"
                                                    onClick={() => handleSelectPreset(preset.code)}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '0.42rem',
                                                        textAlign: 'left',
                                                        padding: '0.52rem 0.68rem',
                                                        borderRadius: '11px',
                                                        border: active
                                                            ? '1.8px solid hsl(var(--danger))'
                                                            : '1px solid hsl(var(--border))',
                                                        background: active
                                                            ? 'hsl(var(--danger) / 0.1)'
                                                            : 'hsl(var(--bg-surface))',
                                                        color: active
                                                            ? 'hsl(var(--danger))'
                                                            : 'hsl(var(--text-primary))',
                                                        fontWeight: active ? 850 : 700,
                                                        fontSize: '0.78rem',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.15s ease',
                                                    }}
                                                >
                                                    <span style={{ fontSize: '0.95rem', flexShrink: 0 }}>{preset.icon}</span>
                                                    <span style={{ lineHeight: 1.2 }}>{preset.shortLabel}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>

                                {/* Optional Custom Reason Title when CUSTOM is chosen */}
                                {selectedCode === 'CUSTOM' && (
                                    <div>
                                        <label
                                            style={{
                                                display: 'block',
                                                fontSize: '0.76rem',
                                                fontWeight: 800,
                                                marginBottom: '0.3rem',
                                                color: 'hsl(var(--text-secondary))',
                                            }}
                                        >
                                            Short Reason Heading:
                                        </label>
                                        <input
                                            type="text"
                                            value={customTitle}
                                            onChange={e => setCustomTitle(e.target.value)}
                                            placeholder="e.g., Missing Invoice / Incomplete Address / Invalid Price"
                                            maxLength={90}
                                            style={{
                                                width: '100%',
                                                padding: '0.52rem 0.72rem',
                                                borderRadius: '10px',
                                                border: '1px solid hsl(var(--border))',
                                                background: 'hsl(var(--bg-surface))',
                                                color: 'hsl(var(--text-primary))',
                                                fontSize: '0.82rem',
                                            }}
                                        />
                                    </div>
                                )}

                                {/* Editable Instructions Sent to Seller */}
                                <div>
                                    <label
                                        style={{
                                            display: 'block',
                                            fontSize: '0.76rem',
                                            fontWeight: 800,
                                            marginBottom: '0.32rem',
                                            color: 'hsl(var(--text-secondary))',
                                        }}
                                    >
                                        2. Message Sent to Seller (Editable):
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={message}
                                        onChange={e => {
                                            setMessage(e.target.value)
                                            if (error) setError(null)
                                        }}
                                        placeholder="Explain clearly what the seller should fix before reposting..."
                                        required={selectedCode === 'CUSTOM'}
                                        style={{
                                            width: '100%',
                                            padding: '0.6rem 0.75rem',
                                            borderRadius: '11px',
                                            border: '1px solid hsl(var(--border))',
                                            background: 'hsl(var(--bg-surface))',
                                            color: 'hsl(var(--text-primary))',
                                            fontSize: '0.82rem',
                                            lineHeight: 1.5,
                                            resize: 'vertical',
                                        }}
                                    />
                                </div>

                                {/* Email Info Callout */}
                                <div
                                    style={{
                                        padding: '0.58rem 0.78rem',
                                        borderRadius: '10px',
                                        background: 'hsl(215 90% 52% / 0.08)',
                                        border: '1px solid hsl(215 90% 52% / 0.22)',
                                        fontSize: '0.75rem',
                                        color: 'hsl(var(--text-secondary))',
                                        lineHeight: 1.45,
                                    }}
                                >
                                    📧 The seller will see this reason in <strong>My Listings</strong> and receive an email asking them to <strong>fix &amp; repost</strong> their ad.
                                </div>

                                {error && (
                                    <div
                                        role="alert"
                                        style={{
                                            padding: '0.55rem 0.75rem',
                                            borderRadius: '10px',
                                            background: 'hsl(var(--danger) / 0.12)',
                                            color: 'hsl(var(--danger))',
                                            fontSize: '0.78rem',
                                            fontWeight: 750,
                                        }}
                                    >
                                        ⚠️ {error}
                                    </div>
                                )}

                                {/* Footer Actions */}
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'flex-end',
                                        gap: '0.5rem',
                                        paddingTop: '0.25rem',
                                    }}
                                >
                                    <button
                                        type="button"
                                        disabled={isPending}
                                        onClick={() => setOpen(false)}
                                        className="btn btn-secondary btn-sm"
                                        style={{
                                            padding: '0.48rem 0.95rem',
                                            fontSize: '0.8rem',
                                            fontWeight: 750,
                                            borderRadius: '10px',
                                        }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isPending}
                                        className="btn btn-sm"
                                        style={{
                                            padding: '0.48rem 1.05rem',
                                            fontSize: '0.8rem',
                                            fontWeight: 850,
                                            borderRadius: '10px',
                                            background: 'hsl(var(--danger))',
                                            color: '#ffffff',
                                            border: 'none',
                                            cursor: isPending ? 'wait' : 'pointer',
                                            opacity: isPending ? 0.75 : 1,
                                        }}
                                    >
                                        {isPending ? 'Rejecting & Emailing...' : '❌ Reject & Notify Seller'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}
