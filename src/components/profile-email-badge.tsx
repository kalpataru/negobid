'use client'

import { useState, useEffect } from 'react'
import { resendVerificationEmail } from '@/app/actions/auth'
import Link from 'next/link'

export default function ProfileEmailBadge({
    email,
    isVerified,
    role,
    isRequiredForPosting = false,
}: {
    email: string
    isVerified: boolean
    role: string
    isRequiredForPosting?: boolean
}) {
    const isActuallyVerified = isVerified || role === 'ADMIN' || role === 'MODERATOR'
    const [status, setStatus] = useState<{ loading: boolean; message?: string; error?: string }>({ loading: false })
    const [cooldown, setCooldown] = useState<number>(0)

    useEffect(() => {
        if (cooldown <= 0) return
        const timer = setInterval(() => setCooldown(prev => (prev > 0 ? prev - 1 : 0)), 1000)
        return () => clearInterval(timer)
    }, [cooldown])

    const handleResend = async () => {
        if (cooldown > 0 || status.loading) return
        setStatus({ loading: true })
        try {
            const res = await resendVerificationEmail(email)
            if (res?.success) {
                setCooldown(30)
                setStatus({ loading: false, message: res.message || 'Resend verification link successfully sent to your email!' })
            } else {
                if ((res as any)?.cooldownSeconds) {
                    setCooldown((res as any).cooldownSeconds)
                }
                setStatus({ loading: false, error: res?.error || 'Failed to dispatch email.' })
            }
        } catch (e) {
            setStatus({ loading: false, error: 'Network error. Please try again.' })
        }
    }

    return (
        <div style={{ marginTop: '0.45rem' }}>
            {isActuallyVerified ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'hsl(140 70% 45% / 0.12)', color: 'hsl(140 70% 35%)', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800 }}>
                    <span>✅</span>
                    <span>Email Verified (Active Seller)</span>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-start' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'hsl(38 92% 50% / 0.15)', color: 'hsl(38 92% 40%)', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800 }}>
                        <span>⚠️</span>
                        <span>{isRequiredForPosting ? 'Unverified (Required to post ads)' : 'Unverified (Optional — verify for trust badge)'}</span>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={status.loading || cooldown > 0}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.74rem', padding: '0.25rem 0.6rem', fontWeight: 750 }}
                        >
                            {cooldown > 0 ? `Wait (${cooldown}s)` : status.loading ? 'Sending...' : '📨 Send Verification Email'}
                        </button>
                        <Link
                            href="/auth/verify-email"
                            style={{ fontSize: '0.74rem', color: 'hsl(var(--primary))', fontWeight: 750 }}
                        >
                            Enter Verification Code &rarr;
                        </Link>
                    </div>

                    {status.message && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <span style={{ fontSize: '0.74rem', color: 'hsl(140 70% 35%)', fontWeight: 750 }}>
                                ✓ {status.message}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                💡 Tip: Please check your Gmail Spam or Promotions tab if not in Inbox.
                            </span>
                        </div>
                    )}
                    {status.error && (
                        <span style={{ fontSize: '0.74rem', color: 'hsl(var(--danger))', fontWeight: 750 }}>
                            ✕ {status.error}
                        </span>
                    )}
                </div>
            )}
        </div>
    )
}
