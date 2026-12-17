'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'

interface FormState {
    status: 'idle' | 'sending' | 'success' | 'error'
    message?: string
}

export default function ContactPage() {
    const [state, setState] = useState<FormState>({ status: 'idle' })
    const formRef = useRef<HTMLFormElement>(null)

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setState({ status: 'sending' })

        const form = e.currentTarget
        const data = new FormData(form)
        const body = {
            name: data.get('name') as string,
            email: data.get('email') as string,
            subject: data.get('subject') as string,
            message: data.get('message') as string,
        }

        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            })
            const json = await res.json()

            if (res.ok) {
                setState({ status: 'success' })
                form.reset()
            } else {
                setState({ status: 'error', message: json.error || 'Something went wrong. Please try again.' })
            }
        } catch {
            setState({ status: 'error', message: 'Network error. Please check your connection and try again.' })
        }
    }

    const inputStyle: React.CSSProperties = {
        width: '100%',
        padding: '0.8rem 1rem',
        borderRadius: 'var(--radius-sm)',
        border: '1.5px solid hsl(var(--border))',
        fontSize: '0.95rem',
        background: 'hsl(var(--bg))',
        color: 'hsl(var(--text-primary))',
        outline: 'none',
        transition: 'border-color 0.15s ease',
        fontFamily: 'inherit',
    }

    const labelStyle: React.CSSProperties = {
        display: 'block',
        marginBottom: '0.45rem',
        fontWeight: 600,
        fontSize: '0.9rem',
        color: 'hsl(var(--text-primary))',
    }

    return (
        <div style={{ background: 'linear-gradient(135deg, hsl(var(--primary) / 0.05) 0%, hsl(var(--secondary) / 0.04) 100%)', minHeight: '80vh', paddingBottom: '5rem' }}>

            {/* Hero */}
            <div style={{
                background: 'linear-gradient(135deg, hsl(var(--primary) / 0.08) 0%, hsl(var(--secondary) / 0.06) 100%)',
                borderBottom: '1px solid hsl(var(--border))',
                padding: '3.5rem 0 3rem',
                textAlign: 'center',
            }}>
                <div className="container" style={{ maxWidth: '680px' }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: 'hsl(var(--primary) / 0.12)',
                        color: 'hsl(var(--primary-dark))',
                        padding: '0.35rem 1rem',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase' as const,
                        marginBottom: '1.25rem',
                    }}>
                        📬 Get In Touch
                    </div>
                    <h1 style={{
                        fontSize: 'clamp(1.8rem, 5vw, 2.75rem)',
                        fontWeight: 900,
                        letterSpacing: '-0.03em',
                        marginBottom: '0.875rem',
                        lineHeight: 1.15,
                    }}>
                        Contact <span style={{ color: 'hsl(var(--primary))' }}>Us</span>
                    </h1>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '1rem', maxWidth: '460px', margin: '0 auto' }}>
                        Have a question or feedback? We'd love to hear from you. Our team responds within 24 hours.
                    </p>
                </div>
            </div>

            <div className="container" style={{ maxWidth: '1040px', padding: '2.5rem 1rem 0' }}>
                <div className="responsive-contact-grid">

                    {/* Contact Form */}
                    <div>
                        {state.status === 'success' ? (
                            <div className="card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
                                <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>✅</div>
                                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>Message Sent!</h2>
                                <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '1rem', marginBottom: '2rem', lineHeight: 1.6 }}>
                                    Thank you for reaching out! We've received your message and will get back to you within 24 hours at your email.
                                </p>
                                <button
                                    id="contact-send-another"
                                    className="btn btn-secondary"
                                    onClick={() => setState({ status: 'idle' })}
                                >
                                    Send Another Message
                                </button>
                            </div>
                        ) : (
                            <div className="card" style={{ padding: 'clamp(1.25rem, 3vw, 2.5rem)' }}>
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.25rem', letterSpacing: '-0.02em' }}>Send a Message</h2>
                                <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
                                    All fields are required. We'll reply to your email directly.
                                </p>

                                {state.status === 'error' && (
                                    <div
                                        role="alert"
                                        aria-live="assertive"
                                        style={{
                                        background: 'hsl(var(--danger) / 0.08)',
                                        border: '1px solid hsl(var(--danger) / 0.3)',
                                        borderRadius: 'var(--radius-sm)',
                                        padding: '0.875rem 1.1rem',
                                        marginBottom: '1.5rem',
                                        color: 'hsl(var(--danger))',
                                        fontSize: '0.9rem',
                                        fontWeight: 500,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                    }}>
                                        ⚠️ {state.message}
                                    </div>
                                )}

                                <form id="contact-form" ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                    <div className="responsive-equal-two-grid">
                                        <div>
                                            <label htmlFor="contact-name" style={labelStyle}>Full Name</label>
                                            <input
                                                id="contact-name"
                                                name="name"
                                                type="text"
                                                required
                                                placeholder="Your full name"
                                                style={inputStyle}
                                                onFocus={e => (e.target.style.borderColor = 'hsl(var(--primary))')}
                                                onBlur={e => (e.target.style.borderColor = 'hsl(var(--border))')}
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="contact-email" style={labelStyle}>Email Address</label>
                                            <input
                                                id="contact-email"
                                                name="email"
                                                type="email"
                                                required
                                                placeholder="you@example.com"
                                                style={inputStyle}
                                                onFocus={e => (e.target.style.borderColor = 'hsl(var(--primary))')}
                                                onBlur={e => (e.target.style.borderColor = 'hsl(var(--border))')}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="contact-subject" style={labelStyle}>Subject</label>
                                        <input
                                            id="contact-subject"
                                            name="subject"
                                            type="text"
                                            required
                                            placeholder="What is this about?"
                                            style={inputStyle}
                                            onFocus={e => (e.target.style.borderColor = 'hsl(var(--primary))')}
                                            onBlur={e => (e.target.style.borderColor = 'hsl(var(--border))')}
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="contact-message" style={labelStyle}>Message</label>
                                        <textarea
                                            id="contact-message"
                                            name="message"
                                            rows={6}
                                            required
                                            placeholder="Write your message here..."
                                            style={{ ...inputStyle, resize: 'vertical', minHeight: '140px' }}
                                            onFocus={e => (e.target.style.borderColor = 'hsl(var(--primary))')}
                                            onBlur={e => (e.target.style.borderColor = 'hsl(var(--border))')}
                                        />
                                    </div>

                                    <button
                                        id="contact-submit"
                                        type="submit"
                                        disabled={state.status === 'sending'}
                                        className="btn btn-primary"
                                        style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', boxShadow: '0 4px 14px hsl(var(--primary) / 0.3)' }}
                                    >
                                        {state.status === 'sending' ? (
                                            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                                <span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2.5px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                                                Sending...
                                            </span>
                                        ) : (
                                            '📬 Send Message'
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>

                    {/* Contact Info Sidebar */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

                        {[
                            { icon: '🏢', title: 'Owned & Operated By', value: 'Biraja Infotech Pvt. Ltd.', href: null, sub: 'Corporate Owner of MyAdsIndia (myadsindia.com)' },
                            { icon: '📧', title: 'Email Us', value: 'info@myadsindia.com', href: 'mailto:info@myadsindia.com', sub: 'Fastest response time (within 24 hours)' },
                            { icon: '📍', title: 'Registered Office', value: 'Plot No-N2/38, 2nd Floor, Lane-1,\nBaramunda, Bhubaneswar-751003', href: null, sub: 'Odisha, India · Tel: 0674 356 5833' },
                        ].map((item) => (
                            <div key={item.title} className="card" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                                <div style={{
                                    width: '44px',
                                    height: '44px',
                                    borderRadius: 'var(--radius-md)',
                                    background: 'hsl(var(--primary) / 0.1)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '1.25rem',
                                    flexShrink: 0,
                                }}>
                                    {item.icon}
                                </div>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'hsl(var(--text-secondary))', marginBottom: '0.25rem' }}>{item.title}</div>
                                    {item.href ? (
                                        <a href={item.href} style={{ color: 'hsl(var(--primary))', fontWeight: 600, textDecoration: 'none', fontSize: '0.95rem' }}>{item.value}</a>
                                    ) : (
                                        <div style={{ fontWeight: 600, fontSize: '0.92rem', whiteSpace: 'pre-line', lineHeight: 1.5 }}>{item.value}</div>
                                    )}
                                    {item.sub && <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-muted))', marginTop: '0.2rem' }}>{item.sub}</div>}
                                </div>
                            </div>
                        ))}

                        {/* Billing, Refunds & Statutory Grievance Card */}
                        <div className="card" style={{
                            padding: '1.35rem 1.4rem',
                            border: '1px solid hsl(var(--primary) / 0.22)',
                            background: 'hsl(var(--bg-card))',
                        }}>
                            <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span>🛡️</span> Billing, Refunds &amp; Grievance Officer
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', margin: '0 0 0.75rem 0', lineHeight: 1.55 }}>
                                For Razorpay payment support (Smart Seller ₹149/mo, Pro Seller ₹299/mo, Business Hub ₹499/mo, or ₹99 Boosts), DPDP privacy requests, or IT Rules 2021 grievances, we acknowledge within <strong>24 hours</strong> and resolve within <strong>15 days</strong>.
                            </p>
                            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <Link href="/refund-policy" className="btn btn-secondary btn-sm" style={{ fontSize: '0.76rem' }}>
                                    💳 Refund Policy
                                </Link>
                                <Link href="/report-abuse" className="btn btn-secondary btn-sm" style={{ fontSize: '0.76rem' }}>
                                    🚩 Grievance Policy
                                </Link>
                                <Link href="/pricing" className="btn btn-secondary btn-sm" style={{ fontSize: '0.76rem' }}>
                                    💎 Pricing
                                </Link>
                            </div>
                        </div>

                        {/* FAQ CTA */}
                        <div className="card" style={{
                            padding: '1.5rem',
                            background: 'linear-gradient(135deg, hsl(var(--primary) / 0.07), hsl(var(--secondary) / 0.05))',
                            textAlign: 'center',
                        }}>
                            <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>💡</div>
                            <h4 style={{ fontWeight: 700, marginBottom: '0.35rem', fontSize: '0.95rem' }}>Check our FAQ first</h4>
                            <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem', lineHeight: 1.5 }}>
                                Most common questions are already answered in our help center.
                            </p>
                            <Link href="/faq" className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
                                Browse FAQ →
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    )
}
