'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import BotShieldFields from '@/components/bot-shield-fields'

function LoginForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const resetSuccess = searchParams.get('reset') === 'true'
    const modAccepted = searchParams.get('modAccepted') === 'true'
    const sessionExpired = searchParams.get('expired') === 'true' || searchParams.get('expired') === '1'
    const redirectUrl = searchParams.get('redirect') || searchParams.get('returnUrl') || searchParams.get('callbackUrl') || ''

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [honeypot, setHoneypot] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [pending, setPending] = useState(false)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (pending) return
        setError(null)
        setPending(true)

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    password,
                    redirectUrl,
                    website_url_confirm: honeypot,
                }),
            })

            const data = await res.json().catch(() => ({}))

            if (!res.ok || !data?.success) {
                setError(data?.error || 'Invalid email or password.')
                setPending(false)
                return
            }

            const targetDest = data.redirectUrl || '/dashboard/user'
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('auth_state_changed'))
                window.location.replace(targetDest)
                return
            }
            router.replace(targetDest)
        } catch {
            setError('Network error while signing in. Please check your connection and try again.')
            setPending(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} aria-labelledby="login-heading">
            {sessionExpired && !error && (
                <div
                    role="status"
                    aria-live="polite"
                    style={{
                        padding: '0.75rem 1rem',
                        background: 'hsl(38 92% 50% / 0.12)',
                        color: 'hsl(28 90% 34%)',
                        border: '1.5px solid hsl(38 92% 45% / 0.35)',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: '1rem',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                    }}
                >
                    ℹ️ Your session has expired for security. Please sign in again to continue.
                </div>
            )}

            {modAccepted && !error && (
                <div
                    role="status"
                    aria-live="polite"
                    style={{
                        padding: '0.75rem',
                        background: 'hsl(140 70% 45% / 0.12)',
                        color: 'hsl(140 70% 32%)',
                        border: '1.5px solid hsl(140 70% 45% / 0.3)',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: '1rem',
                        fontSize: '0.875rem',
                        fontWeight: 700,
                    }}
                >
                    🛡️ Moderator invitation accepted! Please sign in to open Pending Approvals.
                </div>
            )}

            {resetSuccess && !error && (
                <div
                    role="status"
                    aria-live="polite"
                    style={{
                        padding: '0.75rem',
                        background: 'hsl(140 70% 45% / 0.1)',
                        color: 'hsl(140 70% 34%)',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: '1rem',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                    }}
                >
                    ✓ Password reset successful. Please sign in with your new password.
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    aria-live="assertive"
                    style={{
                        padding: '0.75rem 1rem',
                        background: 'hsl(var(--danger) / 0.12)',
                        color: 'hsl(var(--danger))',
                        border: '1.5px solid hsl(var(--danger) / 0.28)',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: '1rem',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                    }}
                >
                    ✕ {error}
                </div>
            )}

            <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="email" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600 }}>
                    Email Address or Login ID
                </label>
                <input
                    name="email"
                    id="email"
                    type="text"
                    inputMode="email"
                    autoComplete="username"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <label htmlFor="password" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                        Password
                    </label>
                    <Link
                        href="/auth/forgot-password"
                        style={{ fontSize: '0.78rem', color: 'hsl(var(--primary))', textDecoration: 'none', fontWeight: 700 }}
                    >
                        Forgot Password?
                    </Link>
                </div>
                <input
                    name="password"
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
            </div>

            <BotShieldFields honeypotValue={honeypot} onHoneypotChange={setHoneypot} />

            <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', fontWeight: 800, padding: '0.75rem 1rem' }}
                disabled={pending}
            >
                {pending ? 'Signing in...' : 'Sign In 🚀'}
            </button>

            <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--muted)' }}>
                Don&apos;t have an account?{' '}
                <Link
                    href={redirectUrl ? `/auth/signup?redirect=${encodeURIComponent(redirectUrl)}` : '/auth/signup'}
                    style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}
                >
                    Sign up
                </Link>
            </div>
        </form>
    )
}

export default function LoginPage() {
    return (
        <div className="card auth-form-card">
            <h1 id="login-heading" style={{ marginBottom: '0.35rem', fontSize: 'clamp(1.45rem, 4vw, 1.75rem)', textAlign: 'center', fontWeight: 850 }}>
                Welcome Back
            </h1>
            <p style={{ textAlign: 'center', color: 'var(--muted)', marginBottom: '1.15rem', fontSize: '0.88rem' }}>
                Sign in to manage your Business Storefront, Product Catalog, RFQs &amp; Live Deals
            </p>
            <Suspense fallback={<div style={{ padding: '1rem', textAlign: 'center', color: 'var(--muted)' }}>Loading sign-in form...</div>}>
                <LoginForm />
            </Suspense>
        </div>
    )
}
