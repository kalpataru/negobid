'use client'

import { useActionState, Suspense } from 'react'
import { resetPassword } from '@/app/actions/auth'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function ResetPasswordForm() {
    const searchParams = useSearchParams()
    const token = searchParams.get('token') || ''
    const [state, action, isPending] = useActionState(resetPassword, null)

    if (!token) {
        return (
            <div style={{ textAlign: 'center', padding: '1rem' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 750, color: 'var(--danger)', marginBottom: '0.5rem' }}>Missing Reset Token</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>This password reset link is invalid or has expired.</p>
                <Link href="/auth/forgot-password" style={{ display: 'inline-block', background: '#3b82f6', color: 'white', padding: '0.6rem 1.2rem', borderRadius: '4px', textDecoration: 'none', fontWeight: 650 }}>
                    Request New Link
                </Link>
            </div>
        )
    }

    return (
        <form action={action}>
            <input type="hidden" name="token" value={token} />

            {state?.error && (
                <div style={{ padding: '0.75rem 1rem', background: 'hsl(var(--danger) / 0.1)', color: 'hsl(var(--danger))', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', fontSize: '0.88rem', fontWeight: 600 }}>
                    ✕ {state.error}
                </div>
            )}

            <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 650, fontSize: '0.9rem' }}>New Password</label>
                <input
                    name="password"
                    type="password"
                    required
                    placeholder="Min 6 characters"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                />
            </div>

            <div style={{ marginBottom: '1.75rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 650, fontSize: '0.9rem' }}>Confirm New Password</label>
                <input
                    name="confirmPassword"
                    type="password"
                    required
                    placeholder="Retype new password"
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                />
            </div>

            <button
                type="submit"
                className="btn btn-primary"
                disabled={isPending}
                style={{ width: '100%', padding: '0.75rem', fontWeight: 700, marginBottom: '1rem' }}
            >
                {isPending ? 'Resetting Password...' : 'Save New Password'}
            </button>
        </form>
    )
}

export default function ResetPasswordPage() {
    return (
        <div className="card animate-slide-up" style={{ width: '100%', padding: '2rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 850, letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))', marginBottom: '0.5rem' }}>Reset Password</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>Set a secure new password for your account.</p>
            </div>

            <Suspense fallback={<div style={{ textAlign: 'center', color: 'var(--muted)', padding: '1rem' }}>Loading form...</div>}>
                <ResetPasswordForm />
            </Suspense>
        </div>
    )
}
