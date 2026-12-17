'use client'

import { useActionState } from 'react'
import { requestPasswordReset } from '@/app/actions/auth'
import Link from 'next/link'

export default function ForgotPasswordPage() {
    const [state, action, isPending] = useActionState(requestPasswordReset, null)

    return (
        <div className="card animate-slide-up" style={{ width: '100%', padding: '2rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 850, letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))', marginBottom: '0.5rem' }}>Forgot Password</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>Enter your email address and we&apos;ll send you a link to reset your password.</p>
            </div>

                {state?.error && (
                    <div style={{ padding: '0.75rem 1rem', background: 'hsl(var(--danger) / 0.1)', color: 'hsl(var(--danger))', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontSize: '0.88rem', fontWeight: 600 }}>
                        ✕ {state.error}
                    </div>
                )}

                {state?.success && (
                    <div style={{ padding: '0.75rem 1rem', background: 'hsl(140 70% 45% / 0.1)', color: 'hsl(140 70% 40%)', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontSize: '0.88rem', fontWeight: 600 }}>
                        ✓ {state.success}
                    </div>
                )}

                <form action={action}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 650, fontSize: '0.9rem' }}>Email Address</label>
                        <input
                            name="email"
                            type="email"
                            required
                            placeholder="you@example.com"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isPending}
                        style={{ width: '100%', padding: '0.75rem', fontWeight: 700, marginBottom: '1.5rem' }}
                    >
                        {isPending ? 'Sending Link...' : 'Send Reset Link'}
                    </button>
                </form>

                <div style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--muted)' }}>
                    Remember your password?{' '}
                    <Link href="/auth/login" style={{ color: 'hsl(var(--primary))', fontWeight: 650, textDecoration: 'none' }}>
                        Sign In
                    </Link>
                </div>
            </div>
    )
}
