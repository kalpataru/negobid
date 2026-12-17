'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { verifyEmailToken, resendVerificationEmail } from '@/app/actions/auth'

function VerifyEmailContent() {
    const searchParams = useSearchParams()
    const tokenParam = searchParams.get('token')

    const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle')
    const [message, setMessage] = useState<string>('')
    const [resendEmail, setResendEmail] = useState('')
    const [resendStatus, setResendStatus] = useState<{ loading: boolean; text?: string; error?: string }>({ loading: false })
    const [cooldown, setCooldown] = useState<number>(0)
    const verifiedTokenRef = useRef<string | null>(null)

    // Cooldown timer tick
    useEffect(() => {
        if (cooldown <= 0) return
        const timer = setInterval(() => {
            setCooldown(prev => (prev > 0 ? prev - 1 : 0))
        }, 1000)
        return () => clearInterval(timer)
    }, [cooldown])

    useEffect(() => {
        if (tokenParam && verifiedTokenRef.current !== tokenParam) {
            verifiedTokenRef.current = tokenParam
            handleVerify(tokenParam)
        }
    }, [tokenParam])

    const handleVerify = async (tokenToVerify: string) => {
        if (!tokenToVerify.trim()) return
        setStatus('verifying')
        setMessage('Verifying your email address...')

        try {
            const result = await verifyEmailToken(tokenToVerify)
            if (result?.success) {
                setStatus('success')
                setMessage(result?.alreadyVerified
                    ? 'Your email address is verified! Your account is active for Seller Storefront listings, Buyer RFQs, and supplier bidding.'
                    : 'Email verified successfully! Your account is now active for Seller Storefront listings, Buyer RFQs, and supplier bidding.')
            } else {
                setStatus('error')
                setMessage(result?.error || 'Invalid or expired verification link.')
            }
        } catch (err) {
            setStatus('error')
            setMessage('Something went wrong during email verification. Please try again.')
        }
    }

    const handleResend = async (e: React.FormEvent) => {
        e.preventDefault()
        if (cooldown > 0 || resendStatus.loading) return
        setResendStatus({ loading: true })

        try {
            const result = await resendVerificationEmail(resendEmail)
            if (result?.success) {
                setCooldown(30)
                setResendStatus({
                    loading: false,
                    text: result.message || 'Resend verification link successfully sent! Please check your inbox or spam folder.'
                })
            } else {
                if ((result as any)?.cooldownSeconds) {
                    setCooldown((result as any).cooldownSeconds)
                }
                setResendStatus({ loading: false, error: result?.error || 'Failed to resend verification email.' })
            }
        } catch (err) {
            setResendStatus({ loading: false, error: 'Network error. Please try again.' })
        }
    }

    return (
        <div style={{ display: 'flex', minHeight: '80vh', alignItems: 'center', justifyContent: 'center', padding: '1.5rem 1rem' }}>
            <div className="card animate-slide-up" style={{ maxWidth: '480px', width: '100%', padding: '2.5rem 2rem', borderRadius: '20px', border: '1.5px solid hsl(var(--border))', boxShadow: 'var(--shadow-md)' }}>
                {/* Header Icon */}
                <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
                    <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        background: status === 'success'
                            ? 'hsl(140 70% 45% / 0.15)'
                            : status === 'error'
                            ? 'hsl(var(--danger) / 0.15)'
                            : 'hsl(var(--primary) / 0.12)',
                        color: status === 'success'
                            ? 'hsl(140 70% 40%)'
                            : status === 'error'
                            ? 'hsl(var(--danger))'
                            : 'hsl(var(--primary))',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '2rem',
                        marginBottom: '1rem'
                    }}>
                        {status === 'success' ? '✅' : status === 'error' ? '⚠️' : '✉️'}
                    </div>
                    <h1 style={{ fontSize: '1.65rem', fontWeight: 850, letterSpacing: '-0.03em', margin: '0 0 0.4rem' }}>
                        Email Verification
                    </h1>
                    <p style={{ color: 'var(--muted)', fontSize: '0.88rem', margin: 0 }}>
                        Verify your email to unlock Seller Storefront publishing &amp; Buyer RFQ bidding.
                    </p>
                </div>

                {/* Loading State */}
                {status === 'verifying' && (
                    <div style={{ textAlign: 'center', padding: '1.5rem', background: 'hsl(var(--primary) / 0.08)', borderRadius: '12px', marginBottom: '1.5rem' }}>
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem', animation: 'spin 1.5s linear infinite' }}>⏳</div>
                        <p style={{ margin: 0, fontWeight: 700, color: 'hsl(var(--primary))', fontSize: '0.95rem' }}>
                            {message}
                        </p>
                    </div>
                )}

                {/* Success State */}
                {status === 'success' && (
                    <div>
                        <div style={{ padding: '1.15rem', background: 'hsl(140 70% 45% / 0.12)', border: '1.5px solid hsl(140 70% 45% / 0.3)', color: 'hsl(140 70% 30%)', borderRadius: '14px', marginBottom: '1.75rem', textAlign: 'center' }}>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0 0 0.35rem' }}>
                                🎉 Email Verified!
                            </h3>
                            <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>
                                {message}
                            </p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <Link
                                href="/dashboard/user/post"
                                className="btn btn-primary btn-lg"
                                style={{ width: '100%', justifyContent: 'center', fontWeight: 800, padding: '0.85rem' }}
                            >
                                🚀 List Products or Post Buyer RFQ Now
                            </Link>
                            <Link
                                href="/dashboard/user"
                                className="btn btn-secondary"
                                style={{ width: '100%', justifyContent: 'center', fontWeight: 700, padding: '0.75rem' }}
                            >
                                Go to Dashboard
                            </Link>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {status === 'error' && (
                    <div>
                        <div style={{ padding: '1rem 1.15rem', background: 'hsl(var(--danger) / 0.1)', border: '1.5px solid hsl(var(--danger) / 0.3)', color: 'hsl(var(--danger))', borderRadius: '14px', marginBottom: '1.5rem', fontSize: '0.9rem', fontWeight: 700 }}>
                            ✕ {message}
                        </div>

                        <div style={{ padding: '1.25rem', background: 'hsl(var(--bg-surface))', borderRadius: '14px', border: '1px solid hsl(var(--border))', marginBottom: '1.5rem' }}>
                            <h4 style={{ fontSize: '0.92rem', fontWeight: 800, margin: '0 0 0.5rem' }}>
                                Need a new verification link?
                            </h4>
                            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: '0 0 1rem' }}>
                                Enter your registered email address and we'll immediately dispatch a fresh 24-hour verification link.
                            </p>

                            <form onSubmit={handleResend} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                <input
                                    type="email"
                                    required
                                    value={resendEmail}
                                    onChange={(e) => setResendEmail(e.target.value)}
                                    placeholder="Enter your registered email..."
                                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1.5px solid hsl(var(--border))', fontSize: '0.88rem' }}
                                />
                                <button
                                    type="submit"
                                    disabled={resendStatus.loading || cooldown > 0 || !resendEmail.trim()}
                                    className="btn btn-primary"
                                    style={{ width: '100%', justifyContent: 'center', fontWeight: 750 }}
                                >
                                    {cooldown > 0 ? `Please wait (${cooldown}s)` : resendStatus.loading ? 'Sending...' : '📨 Resend Verification Link'}
                                </button>
                            </form>

                            {resendStatus.text && (
                                <div>
                                    <p style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'hsl(140 70% 35%)', fontWeight: 700, margin: '0.75rem 0 0' }}>
                                        ✓ {resendStatus.text}
                                    </p>
                                    <div style={{ marginTop: '0.65rem', padding: '0.65rem 0.85rem', background: 'hsl(var(--primary) / 0.08)', borderRadius: '8px', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                                        💡 <strong>Can&apos;t find the email?</strong> Google Gmail frequently sorts automated emails into your <strong>Spam / Junk</strong> folder or <strong>Promotions</strong> tab. Please check there and click &quot;Report not spam&quot;.
                                    </div>
                                </div>
                            )}
                            {resendStatus.error && (
                                <p style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'hsl(var(--danger))', fontWeight: 700, margin: '0.75rem 0 0' }}>
                                    ✕ {resendStatus.error}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Idle state (No link token in URL) */}
                {status === 'idle' && (
                    <div>
                        <div style={{ padding: '1.25rem', background: 'hsl(var(--bg-surface))', borderRadius: '14px', border: '1px solid hsl(var(--border))', marginBottom: '1.5rem' }}>
                            <h4 style={{ fontSize: '0.94rem', fontWeight: 800, margin: '0 0 0.4rem' }}>
                                ✉️ Check your email to verify
                            </h4>
                            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 1rem', lineHeight: 1.55 }}>
                                Open the welcome or verification email sent to your inbox (check <strong>Spam</strong> or <strong>Promotions</strong> if needed) and click the <strong>Verify My Email Address</strong> button.
                            </p>

                            <hr style={{ border: 0, borderTop: '1px solid hsl(var(--border))', margin: '1rem 0' }} />

                            <h4 style={{ fontSize: '0.9rem', fontWeight: 800, margin: '0 0 0.45rem' }}>
                                Need a fresh verification link?
                            </h4>
                            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: '0 0 0.75rem' }}>
                                Enter your email below and we will resend the verification button.
                            </p>

                            <form onSubmit={handleResend} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                <input
                                    type="email"
                                    value={resendEmail}
                                    onChange={(e) => setResendEmail(e.target.value)}
                                    placeholder="Your email (optional if logged in)..."
                                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1.5px solid hsl(var(--border))', fontSize: '0.88rem' }}
                                />
                                <button
                                    type="submit"
                                    disabled={resendStatus.loading || cooldown > 0}
                                    className="btn btn-secondary"
                                    style={{ width: '100%', justifyContent: 'center', fontWeight: 750 }}
                                >
                                    {cooldown > 0 ? `Please wait (${cooldown}s)` : resendStatus.loading ? 'Sending...' : '📨 Send Verification Link'}
                                </button>
                            </form>

                            {resendStatus.text && (
                                <div>
                                    <p style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'hsl(140 70% 35%)', fontWeight: 700, margin: '0.75rem 0 0' }}>
                                        ✓ {resendStatus.text}
                                    </p>
                                    <div style={{ marginTop: '0.65rem', padding: '0.65rem 0.85rem', background: 'hsl(var(--primary) / 0.08)', borderRadius: '8px', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                                        💡 <strong>Can&apos;t find the email?</strong> Google Gmail frequently sorts automated emails into your <strong>Spam / Junk</strong> folder or <strong>Promotions</strong> tab. Please check there and click &quot;Report not spam&quot;.
                                    </div>
                                </div>
                            )}
                            {resendStatus.error && (
                                <p style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: 'hsl(var(--danger))', fontWeight: 700, margin: '0.75rem 0 0' }}>
                                    ✕ {resendStatus.error}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Footer Navigation */}
                <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--muted)' }}>
                    <Link href="/dashboard/user" style={{ color: 'hsl(var(--primary))', fontWeight: 700, textDecoration: 'none' }}>
                        ← Back to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={
            <div style={{ display: 'flex', minHeight: '80vh', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ fontSize: '1.5rem' }}>⏳ Loading verification...</div>
            </div>
        }>
            <VerifyEmailContent />
        </Suspense>
    )
}
