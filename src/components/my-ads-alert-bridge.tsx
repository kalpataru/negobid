'use client'

import { useState, useEffect } from 'react'
import { resendVerificationEmail } from '@/app/actions/auth'

type FlashTone = 'success' | 'review' | 'error'

interface FlashBannerState {
    tone: FlashTone
    title: string
    message: string
    canResendEmail?: boolean
}

export default function MyAdsAlertBridge({
    popup,
    adTitle,
    errorMsg,
    successMsg,
    userEmail,
}: {
    popup?: string
    adTitle?: string
    errorMsg?: string
    successMsg?: string
    userEmail?: string
}) {
    const [flash, setFlash] = useState<FlashBannerState | null>(null)
    const [resending, setResending] = useState(false)
    const [resendNote, setResendNote] = useState<string | null>(null)

    useEffect(() => {
        const cleanTitle = adTitle ? `"${adTitle}"` : 'Your listing'

        if (popup === 'email_unverified') {
            setFlash({
                tone: 'error',
                title: 'Email Verification Required to Publish',
                message:
                    errorMsg ||
                    `Please verify your email address (${userEmail || 'check your inbox'}) before publishing your saved post.`,
                canResendEmail: Boolean(userEmail),
            })
        } else if (popup === 'published') {
            setFlash({
                tone: 'success',
                title: 'Ad Posted & Live Successfully!',
                message: `${cleanTitle} is now live on MyAdsIndia and visible to buyers.`,
            })
        } else if (popup === 'updated_live') {
            setFlash({
                tone: 'success',
                title: 'Changes Saved & Live!',
                message: `Your updates to ${cleanTitle} have been saved and published live.`,
            })
        } else if (popup === 'review' || popup === 'updated_review') {
            setFlash({
                tone: 'review',
                title: 'Post Saved — Hold On for Review',
                message: `${cleanTitle} has been saved and queued for quick safety verification. You will receive an email as soon as it goes live.`,
            })
        } else if (popup === 'unpublished_no_image') {
            setFlash({
                tone: 'review',
                title: 'Saved as Unpublished (Waiting for Image)',
                message: `${cleanTitle} was saved as Unpublished because no image was attached. An Admin can add an image for you, or click Edit anytime to upload a photo or pick a free professional category image to publish it live.`,
            })
        } else if (popup === 'unpublished') {
            setFlash({
                tone: 'success',
                title: 'Post Paused / Unpublished',
                message:
                    successMsg ||
                    `${cleanTitle} has been paused. You now have an available live slot.`,
            })
        } else if (errorMsg) {
            setFlash({
                tone: 'error',
                title: 'Action Required',
                message: errorMsg,
            })
        } else if (successMsg) {
            setFlash({
                tone: 'success',
                title: 'Success',
                message: successMsg,
            })
        }

        if ((popup || errorMsg || successMsg) && typeof window !== 'undefined') {
            try {
                const url = new URL(window.location.href)
                url.searchParams.delete('popup')
                url.searchParams.delete('adTitle')
                url.searchParams.delete('error')
                url.searchParams.delete('success')
                window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''))
            } catch {
                // ignore
            }
        }
    }, [popup, adTitle, errorMsg, successMsg, userEmail])

    useEffect(() => {
        if (!flash || flash.tone === 'error') return
        const timer = setTimeout(() => setFlash(null), 8500)
        return () => clearTimeout(timer)
    }, [flash])

    const handleResend = async () => {
        if (!userEmail || resending) return
        setResending(true)
        try {
            const res = await resendVerificationEmail(userEmail)
            setResendNote(
                res?.success
                    ? `Verification link sent to ${userEmail}. Please check your inbox or Spam folder.`
                    : res?.error || 'Could not resend verification email right now.'
            )
        } catch {
            setResendNote('Network error while resending verification link.')
        } finally {
            setResending(false)
        }
    }

    if (!flash && !resendNote) return null

    const palette =
        flash?.tone === 'error'
            ? {
                  border: '#ef4444',
                  glow: '0 0 0 3px rgba(239, 68, 68, 0.2), 0 8px 24px rgba(239, 68, 68, 0.16)',
                  bg: 'linear-gradient(135deg, rgba(254, 226, 226, 0.72) 0%, hsl(var(--bg-card)) 100%)',
                  dot: '#dc2626',
                  titleColor: '#b91c1c',
              }
            : flash?.tone === 'review'
            ? {
                  border: '#10b981',
                  glow: '0 0 0 3px rgba(16, 185, 129, 0.22), 0 8px 24px rgba(16, 185, 129, 0.16)',
                  bg: 'linear-gradient(135deg, rgba(209, 250, 229, 0.65) 0%, hsl(var(--bg-card)) 100%)',
                  dot: '#059669',
                  titleColor: '#065f46',
              }
            : {
                  border: '#16a34a',
                  glow: '0 0 0 3px rgba(34, 197, 94, 0.24), 0 8px 26px rgba(22, 163, 74, 0.18)',
                  bg: 'linear-gradient(135deg, rgba(220, 252, 231, 0.75) 0%, hsl(var(--bg-card)) 100%)',
                  dot: '#16a34a',
                  titleColor: '#15803d',
              }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
            {flash && (
                <div
                    role={flash.tone === 'error' ? 'alert' : 'status'}
                    style={{
                        padding: '0.9rem 1.15rem',
                        borderRadius: '14px',
                        border: `1.5px solid ${palette.border}`,
                        boxShadow: palette.glow,
                        background: palette.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', flex: '1 1 240px' }}>
                        <span
                            aria-hidden="true"
                            style={{
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                background: palette.dot,
                                boxShadow: `0 0 10px ${palette.dot}`,
                                marginTop: '0.35rem',
                                flexShrink: 0,
                            }}
                        />
                        <div>
                            <div style={{ fontWeight: 900, fontSize: '0.9rem', color: palette.titleColor, marginBottom: '0.12rem' }}>
                                {flash.title}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-primary))', lineHeight: 1.48 }}>
                                {flash.message}
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        {flash.canResendEmail && (
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={resending}
                                className="btn btn-primary btn-sm"
                                style={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.76rem', padding: '0.38rem 0.85rem' }}
                            >
                                {resending ? 'Sending...' : 'Resend Verification Email'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setFlash(null)}
                            aria-label="Dismiss message"
                            style={{
                                background: 'transparent',
                                border: 'none',
                                fontWeight: 900,
                                fontSize: '0.95rem',
                                cursor: 'pointer',
                                color: 'hsl(var(--text-secondary))',
                                padding: '0.2rem 0.4rem',
                            }}
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {resendNote && (
                <div
                    role="status"
                    style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        border: '1.5px solid #16a34a',
                        boxShadow: '0 0 0 3px rgba(34, 197, 94, 0.2)',
                        background: 'rgba(220, 252, 231, 0.65)',
                        color: '#15803d',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <span>✓ {resendNote}</span>
                    <button
                        type="button"
                        onClick={() => setResendNote(null)}
                        style={{ background: 'transparent', border: 'none', fontWeight: 800, cursor: 'pointer', color: 'inherit' }}
                    >
                        ✕
                    </button>
                </div>
            )}
        </div>
    )
}
