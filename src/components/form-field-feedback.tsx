'use client'

import React from 'react'

export type PostFieldKey =
    | 'email'
    | 'phone'
    | 'photos'
    | 'title'
    | 'category'
    | 'customCategory'
    | 'price'
    | 'state'
    | 'customState'
    | 'city'
    | 'locality'
    | 'description'
    | 'quota'
    | 'duplicate'
    | 'general'

export function getGlowInputStyle(hasError?: boolean, baseStyle?: React.CSSProperties): React.CSSProperties {
    if (!hasError) return baseStyle || {}
    return {
        ...(baseStyle || {}),
        borderColor: '#ef4444',
        boxShadow: '0 0 0 3.5px rgba(239, 68, 68, 0.22), 0 4px 16px rgba(239, 68, 68, 0.14)',
        background: 'rgba(254, 242, 242, 0.5)',
        transition: 'border-color 0.18s ease, box-shadow 0.18s ease',
    }
}

export function FieldErrorGlow({ message }: { message?: string | null }) {
    if (!message) return null
    return (
        <div
            role="alert"
            aria-live="polite"
            style={{
                marginTop: '0.42rem',
                padding: '0.5rem 0.78rem',
                borderRadius: '10px',
                border: '1.5px solid rgba(239, 68, 68, 0.55)',
                boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.14), 0 4px 14px rgba(239, 68, 68, 0.12)',
                background: 'linear-gradient(135deg, rgba(254, 226, 226, 0.85) 0%, rgba(254, 242, 242, 0.92) 100%)',
                color: '#b91c1c',
                fontSize: '0.8rem',
                fontWeight: 800,
                lineHeight: 1.45,
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.48rem',
            }}
        >
            <span
                aria-hidden="true"
                style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#dc2626',
                    boxShadow: '0 0 8px #ef4444',
                    marginTop: '0.34rem',
                    flexShrink: 0,
                }}
            />
            <span>{message}</span>
        </div>
    )
}

export function GlowFlashMessage({
    flash,
    onDismiss,
}: {
    flash: { type: 'success' | 'error'; text: string } | null
    onDismiss: () => void
}) {
    if (!flash) return null
    const isOk = flash.type === 'success'
    return (
        <div
            role={isOk ? 'status' : 'alert'}
            style={{
                padding: '0.78rem 1.05rem',
                borderRadius: '12px',
                border: `1.5px solid ${isOk ? '#16a34a' : '#ef4444'}`,
                boxShadow: isOk
                    ? '0 0 0 3.5px rgba(34, 197, 94, 0.24), 0 8px 24px rgba(22, 163, 74, 0.18)'
                    : '0 0 0 3.5px rgba(239, 68, 68, 0.22), 0 8px 24px rgba(220, 38, 38, 0.16)',
                background: isOk
                    ? 'linear-gradient(135deg, rgba(220, 252, 231, 0.82) 0%, hsl(var(--bg-card)) 100%)'
                    : 'linear-gradient(135deg, rgba(254, 226, 226, 0.82) 0%, hsl(var(--bg-card)) 100%)',
                color: isOk ? '#15803d' : '#b91c1c',
                fontWeight: 800,
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.65rem',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: 1 }}>
                <span
                    aria-hidden="true"
                    style={{
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        background: isOk ? '#16a34a' : '#dc2626',
                        boxShadow: `0 0 9px ${isOk ? '#22c55e' : '#ef4444'}`,
                        flexShrink: 0,
                    }}
                />
                <span>{flash.text}</span>
            </div>
            <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss flash message"
                style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'inherit',
                    fontWeight: 900,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    padding: '0.1rem 0.3rem',
                }}
            >
                ✕
            </button>
        </div>
    )
}

export function BottomActionStatusBanner({
    id = 'bottom-action-feedback',
    isSavingDraft,
    isPublishing,
    publishingText = 'Publishing your advertisement on MyAdsIndia — please wait a moment...',
    savingDraftText = 'Saving your draft — keeping your title, location, photos & description safe...',
    feedback,
    onDismiss,
    actionLinkHref,
    actionLinkLabel,
}: {
    id?: string
    isSavingDraft?: boolean
    isPublishing?: boolean
    publishingText?: string
    savingDraftText?: string
    feedback?: { type: 'success' | 'error'; text: string } | null
    onDismiss?: () => void
    actionLinkHref?: string
    actionLinkLabel?: string
}) {
    if (!isSavingDraft && !isPublishing && !feedback) return null

    if (isPublishing) {
        return (
            <div
                id={id}
                role="status"
                aria-live="polite"
                style={{
                    padding: '0.78rem 1rem',
                    borderRadius: '12px',
                    border: '1.5px solid #f97316',
                    boxShadow: '0 0 0 3.5px rgba(249, 115, 22, 0.2), 0 8px 22px rgba(234, 88, 12, 0.16)',
                    background: 'linear-gradient(135deg, rgba(255, 237, 213, 0.9) 0%, hsl(var(--bg-card)) 100%)',
                    color: '#c2410c',
                    fontWeight: 850,
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                }}
            >
                <span
                    aria-hidden="true"
                    style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: '#ea580c',
                        boxShadow: '0 0 10px #f97316',
                        flexShrink: 0,
                    }}
                />
                <span>⏳ {publishingText}</span>
            </div>
        )
    }

    if (isSavingDraft) {
        return (
            <div
                id={id}
                role="status"
                aria-live="polite"
                style={{
                    padding: '0.78rem 1rem',
                    borderRadius: '12px',
                    border: '1.5px solid #7c3aed',
                    boxShadow: '0 0 0 3.5px rgba(124, 58, 237, 0.2), 0 8px 22px rgba(109, 40, 217, 0.15)',
                    background: 'linear-gradient(135deg, rgba(237, 233, 254, 0.9) 0%, hsl(var(--bg-card)) 100%)',
                    color: '#5b21b6',
                    fontWeight: 850,
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                }}
            >
                <span
                    aria-hidden="true"
                    style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: '#7c3aed',
                        boxShadow: '0 0 10px #8b5cf6',
                        flexShrink: 0,
                    }}
                />
                <span>💾 {savingDraftText}</span>
            </div>
        )
    }

    if (!feedback) return null
    const isOk = feedback.type === 'success'

    return (
        <div
            id={id}
            role={isOk ? 'status' : 'alert'}
            aria-live="polite"
            style={{
                padding: '0.8rem 1.05rem',
                borderRadius: '12px',
                border: `1.5px solid ${isOk ? '#16a34a' : '#ef4444'}`,
                boxShadow: isOk
                    ? '0 0 0 3.5px rgba(34, 197, 94, 0.24), 0 8px 24px rgba(22, 163, 74, 0.18)'
                    : '0 0 0 3.5px rgba(239, 68, 68, 0.22), 0 8px 24px rgba(220, 38, 38, 0.16)',
                background: isOk
                    ? 'linear-gradient(135deg, rgba(220, 252, 231, 0.88) 0%, hsl(var(--bg-card)) 100%)'
                    : 'linear-gradient(135deg, rgba(254, 226, 226, 0.88) 0%, hsl(var(--bg-card)) 100%)',
                color: isOk ? '#15803d' : '#b91c1c',
                fontWeight: 800,
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.6rem',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: '1 1 240px', lineHeight: 1.45 }}>
                <span
                    aria-hidden="true"
                    style={{
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        background: isOk ? '#16a34a' : '#dc2626',
                        boxShadow: `0 0 9px ${isOk ? '#22c55e' : '#ef4444'}`,
                        flexShrink: 0,
                    }}
                />
                <span>{feedback.text}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                {isOk && actionLinkHref && actionLinkLabel && (
                    <a
                        href={actionLinkHref}
                        style={{
                            padding: '0.28rem 0.68rem',
                            borderRadius: '999px',
                            background: '#16a34a',
                            color: '#ffffff',
                            fontSize: '0.73rem',
                            fontWeight: 850,
                            textDecoration: 'none',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {actionLinkLabel}
                    </a>
                )}
                {onDismiss && (
                    <button
                        type="button"
                        onClick={onDismiss}
                        aria-label="Dismiss status message"
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'inherit',
                            fontWeight: 900,
                            fontSize: '0.92rem',
                            cursor: 'pointer',
                            padding: '0.1rem 0.3rem',
                        }}
                    >
                        ✕
                    </button>
                )}
            </div>
        </div>
    )
}

export function focusElementSmoothly(elementId?: string) {
    if (!elementId || typeof document === 'undefined') return
    const el = document.getElementById(elementId)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => {
        try {
            ;(el as HTMLElement).focus?.({ preventScroll: true })
        } catch {
            ;(el as HTMLElement).focus?.()
        }
    }, 180)
}

export function mapServerErrorToField(
    errText: string,
    mode: 'post' | 'edit' = 'post'
): { field: PostFieldKey; focusId?: string } {
    const low = (errText || '').toLowerCase()
    if (low.includes('email verification') || low.includes('verify your email')) {
        return { field: 'email', focusId: 'email-verify-gate' }
    }
    if (low.includes('mobile') || low.includes('sms')) {
        return { field: 'phone', focusId: 'phone-verify-gate' }
    }
    if (low.includes('photo') || low.includes('image')) {
        return { field: 'photos', focusId: 'step-photos-section' }
    }
    if (low.includes('title')) {
        return { field: 'title', focusId: mode === 'edit' ? 'title' : 'ad-title' }
    }
    if (low.includes('category')) {
        return { field: 'category', focusId: mode === 'edit' ? 'category' : 'ad-category' }
    }
    if (low.includes('price')) {
        return { field: 'price', focusId: mode === 'edit' ? 'price' : 'ad-price' }
    }
    if (low.includes('state') || low.includes('union territory')) {
        return { field: 'state', focusId: mode === 'edit' ? 'edit-state' : 'ad-state' }
    }
    if (low.includes('city') || low.includes('town')) {
        return { field: 'city', focusId: mode === 'edit' ? 'edit-city' : 'ad-city' }
    }
    if (low.includes('locality') || low.includes('address') || low.includes('area')) {
        return { field: 'locality', focusId: mode === 'edit' ? 'edit-locality' : 'ad-locality' }
    }
    if (
        low.includes('shortened url') ||
        low.includes('redirect link') ||
        low.includes('prohibited') ||
        low.includes('banned') ||
        low.includes('blocked by safety') ||
        low.includes('description')
    ) {
        return { field: 'description', focusId: mode === 'edit' ? 'description' : 'ad-description' }
    }
    if (low.includes('duplicate')) {
        return { field: 'duplicate', focusId: 'duplicate-ad-banner' }
    }
    if (low.includes('limit reached')) {
        return { field: 'quota', focusId: 'quota-limit-banner' }
    }
    return { field: 'general' }
}
