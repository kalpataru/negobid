'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export type AlertPopupVariant = 'error' | 'warning' | 'success' | 'review' | 'saved'

export interface AlertPopupData {
    variant: AlertPopupVariant
    title: string
    message: string
    primaryActionLabel?: string
    primaryActionHref?: string
    onPrimaryAction?: () => void
    dismissLabel?: string
}

const VARIANT_STYLES: Record<
    AlertPopupVariant,
    {
        icon: string
        badge: string
        accent: string
        headerBg: string
        border: string
        btnBg: string
    }
> = {
    error: {
        icon: '⚠️',
        badge: 'Action Needed',
        accent: '#dc2626',
        headerBg: 'linear-gradient(135deg, rgba(220, 38, 38, 0.14) 0%, rgba(239, 68, 68, 0.06) 100%)',
        border: 'rgba(220, 38, 38, 0.42)',
        btnBg: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
    },
    warning: {
        icon: '✉️',
        badge: 'Verification / Notice',
        accent: '#d97706',
        headerBg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.16) 0%, rgba(217, 119, 6, 0.06) 100%)',
        border: 'rgba(217, 119, 6, 0.45)',
        btnBg: 'linear-gradient(135deg, #ea580c 0%, #d97706 100%)',
    },
    review: {
        icon: '⏳',
        badge: 'Submitted for Review',
        accent: '#2563eb',
        headerBg: 'linear-gradient(135deg, rgba(37, 99, 235, 0.14) 0%, rgba(124, 58, 237, 0.08) 100%)',
        border: 'rgba(37, 99, 235, 0.4)',
        btnBg: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    },
    saved: {
        icon: '💾',
        badge: 'Draft Saved',
        accent: '#7c3aed',
        headerBg: 'linear-gradient(135deg, rgba(124, 58, 237, 0.15) 0%, rgba(99, 102, 241, 0.07) 100%)',
        border: 'rgba(124, 58, 237, 0.42)',
        btnBg: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
    },
    success: {
        icon: '🎉',
        badge: 'Success',
        accent: '#16a34a',
        headerBg: 'linear-gradient(135deg, rgba(22, 163, 74, 0.15) 0%, rgba(16, 185, 129, 0.07) 100%)',
        border: 'rgba(22, 163, 74, 0.42)',
        btnBg: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
    },
}

export default function ResponsiveAlertPopup({
    alert,
    onClose,
}: {
    alert: AlertPopupData | null
    onClose: () => void
}) {
    useEffect(() => {
        if (!alert) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [alert, onClose])

    if (!alert) return null

    const theme = VARIANT_STYLES[alert.variant] || VARIANT_STYLES.error

    return (
        <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="mai-responsive-alert-title"
            aria-describedby="mai-responsive-alert-desc"
            onClick={e => {
                if (e.target === e.currentTarget) onClose()
            }}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 10050,
                background: 'rgba(15, 23, 42, 0.62)',
                backdropFilter: 'blur(5px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
            }}
        >
            <div
                style={{
                    width: '100%',
                    maxWidth: '435px',
                    borderRadius: '20px',
                    background: 'hsl(var(--bg-card))',
                    border: `1.5px solid ${theme.border}`,
                    boxShadow: '0 24px 64px rgba(15, 23, 42, 0.32)',
                    overflow: 'hidden',
                    animation: 'slideUp 0.18s ease-out',
                }}
            >
                <div
                    style={{
                        padding: '1.1rem 1.2rem 0.95rem',
                        background: theme.headerBg,
                        borderBottom: '1px solid hsl(var(--border))',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.7rem', minWidth: 0 }}>
                        <span
                            aria-hidden="true"
                            style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '12px',
                                background: 'hsl(var(--bg-card))',
                                border: `1px solid ${theme.border}`,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.3rem',
                                flexShrink: 0,
                            }}
                        >
                            {theme.icon}
                        </span>
                        <div style={{ minWidth: 0 }}>
                            <span
                                style={{
                                    display: 'inline-block',
                                    fontSize: '0.66rem',
                                    fontWeight: 850,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    color: theme.accent,
                                    marginBottom: '0.18rem',
                                }}
                            >
                                {theme.badge}
                            </span>
                            <h3
                                id="mai-responsive-alert-title"
                                style={{
                                    margin: 0,
                                    fontSize: 'clamp(0.98rem, 2.8vw, 1.08rem)',
                                    fontWeight: 900,
                                    color: 'hsl(var(--text-primary))',
                                    lineHeight: 1.3,
                                }}
                            >
                                {alert.title}
                            </h3>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close notification"
                        style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '50%',
                            border: '1px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-card))',
                            color: 'hsl(var(--text-secondary))',
                            fontWeight: 800,
                            cursor: 'pointer',
                            flexShrink: 0,
                        }}
                    >
                        ✕
                    </button>
                </div>

                <div style={{ padding: '1.1rem 1.2rem 1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <p
                        id="mai-responsive-alert-desc"
                        style={{
                            margin: 0,
                            fontSize: '0.87rem',
                            color: 'hsl(var(--text-primary))',
                            lineHeight: 1.58,
                            wordBreak: 'break-word',
                        }}
                    >
                        {alert.message}
                    </p>

                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.55rem',
                            justifyContent: 'flex-end',
                        }}
                    >
                        {alert.primaryActionLabel && alert.primaryActionHref && (
                            <Link
                                href={alert.primaryActionHref}
                                onClick={onClose}
                                style={{
                                    flex: '1 1 160px',
                                    textAlign: 'center',
                                    padding: '0.72rem 1rem',
                                    borderRadius: '12px',
                                    background: theme.btnBg,
                                    color: '#ffffff',
                                    fontWeight: 850,
                                    fontSize: '0.85rem',
                                    textDecoration: 'none',
                                }}
                            >
                                {alert.primaryActionLabel}
                            </Link>
                        )}

                        {alert.primaryActionLabel && alert.onPrimaryAction && !alert.primaryActionHref && (
                            <button
                                type="button"
                                onClick={() => {
                                    const fn = alert.onPrimaryAction
                                    onClose()
                                    if (fn) fn()
                                }}
                                style={{
                                    flex: '1 1 160px',
                                    padding: '0.72rem 1rem',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: theme.btnBg,
                                    color: '#ffffff',
                                    fontWeight: 850,
                                    fontSize: '0.85rem',
                                    cursor: 'pointer',
                                }}
                            >
                                {alert.primaryActionLabel}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            style={{
                                flex: alert.primaryActionLabel ? '0 1 auto' : '1 1 100%',
                                padding: '0.72rem 1.15rem',
                                borderRadius: '12px',
                                border: alert.primaryActionLabel ? '1px solid hsl(var(--border))' : 'none',
                                background: alert.primaryActionLabel ? 'hsl(var(--bg-surface))' : theme.btnBg,
                                color: alert.primaryActionLabel ? 'hsl(var(--text-primary))' : '#ffffff',
                                fontWeight: 850,
                                fontSize: '0.85rem',
                                cursor: 'pointer',
                            }}
                        >
                            {alert.dismissLabel || 'OK, Got It'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
