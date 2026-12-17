'use client'

import { useState, Suspense, useCallback } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import BotShieldFields from '@/components/bot-shield-fields'

function SignupForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const redirectUrl = searchParams.get('redirect') || searchParams.get('returnUrl') || ''

    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [honeypot, setHoneypot] = useState('')
    const [mountedAt, setMountedAt] = useState<number>(0)
    const [error, setError] = useState<string | null>(null)
    const [pending, setPending] = useState(false)

    const handleMountedAt = useCallback((ts: number) => setMountedAt(ts), [])

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (pending) return
        setError(null)
        setPending(true)

        const fd = new FormData(e.currentTarget)
        const turnstileToken = String(fd.get('cf-turnstile-response') || '')

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim().toLowerCase(),
                    password,
                    redirectUrl,
                    website_url_confirm: honeypot,
                    _mai_ft: mountedAt,
                    turnstileToken,
                }),
            })

            const data = await res.json().catch(() => ({}))

            if (!res.ok || !data?.success) {
                setError(data?.error || 'Could not create your account. Please check your details and try again.')
                setPending(false)
                return
            }

            const targetDest = data.redirectUrl || '/dashboard/user/post'
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('auth_state_changed'))
                window.location.replace(targetDest)
                return
            }
            router.replace(targetDest)
        } catch {
            setError('Network error while creating your account. Please check your internet connection and try again.')
            setPending(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} aria-labelledby="signup-heading">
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
                <label htmlFor="name" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600 }}>
                    Full Name
                </label>
                <input
                    name="name"
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                />
            </div>

            <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="email" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600 }}>
                    Email Address
                </label>
                <input
                    name="email"
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="john@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="password" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600 }}>
                    Password (minimum 6 characters)
                </label>
                <input
                    name="password"
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                />
            </div>

            <BotShieldFields
                honeypotValue={honeypot}
                onHoneypotChange={setHoneypot}
                onMountedAtReady={handleMountedAt}
            />

            <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', fontWeight: 800, padding: '0.75rem 1rem' }}
                disabled={pending}
            >
                {pending ? 'Creating Account...' : 'Sign Up 🚀'}
            </button>

            <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--muted)' }}>
                Already have an account?{' '}
                <Link
                    href={redirectUrl ? `/auth/login?redirect=${encodeURIComponent(redirectUrl)}` : '/auth/login'}
                    style={{ color: 'hsl(var(--primary))', fontWeight: 700 }}
                >
                    Log in
                </Link>
            </div>
        </form>
    )
}

export default function SignupPage() {
    return (
        <div className="card">
            <h1 id="signup-heading" style={{ marginBottom: '0.5rem', fontSize: '1.75rem', textAlign: 'center' }}>
                Create Account
            </h1>
            <p style={{ textAlign: 'center', color: 'var(--muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                Join NegoBid free — list your business &amp; products, get 25 RFQ Bid Credits, or post buyer requirements
            </p>
            <Suspense fallback={<div style={{ padding: '1rem', textAlign: 'center', color: 'var(--muted)' }}>Loading sign-up form...</div>}>
                <SignupForm />
            </Suspense>
        </div>
    )
}
