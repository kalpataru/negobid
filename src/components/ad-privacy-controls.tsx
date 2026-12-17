'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import type { AdPhonePrivacyMode, AdPrivacySettings } from '@/lib/privacy-origin'

export default function AdPrivacyControls({
    initialPrivacy,
    isUnlocked = false,
}: {
    initialPrivacy?: Partial<AdPrivacySettings>
    isUnlocked?: boolean
}) {
    const [unlocked, setUnlocked] = useState<boolean>(Boolean(isUnlocked))
    const [phoneMode, setPhoneMode] = useState<AdPhonePrivacyMode>(initialPrivacy?.phoneMode || 'INHERIT')
    const [paying, setPaying] = useState(false)
    const [payMsg, setPayMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

    useEffect(() => {
        if (isUnlocked) setUnlocked(true)
    }, [isUnlocked])

    const hasActivePrivacy = unlocked && phoneMode !== 'INHERIT'
    const [expanded, setExpanded] = useState(hasActivePrivacy)

    const loadRazorpayScript = (): Promise<boolean> => {
        return new Promise(resolve => {
            if (typeof window !== 'undefined' && window.Razorpay) {
                resolve(true)
                return
            }
            const script = document.createElement('script')
            script.src = 'https://checkout.razorpay.com/v1/checkout.js'
            script.async = true
            script.onload = () => resolve(true)
            script.onerror = () => resolve(false)
            document.body.appendChild(script)
        })
    }

    const handlePay99PrivacyUnlock = async () => {
        setPaying(true)
        setPayMsg(null)
        try {
            const loaded = await loadRazorpayScript()
            if (!loaded || !window.Razorpay) {
                setPayMsg({ type: 'error', text: 'Unable to load payment gateway. Please try upgrading from the Pricing page.' })
                setPaying(false)
                return
            }

            const orderRes = await fetch('/api/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: 9900,
                    currency: 'INR',
                    planType: 'PRIVACY_SHIELD',
                    notes: { feature: 'Hide Address & Personal Details' },
                }),
            })
            const orderData = await orderRes.json()
            if (!orderRes.ok || !orderData?.order_id) {
                setPayMsg({
                    type: 'error',
                    text: orderData?.error || 'Could not start ₹99 payment. You can also upgrade from the Pricing page.',
                })
                setPaying(false)
                return
            }

            const rzp = new window.Razorpay({
                key: orderData.key_id,
                amount: orderData.amount,
                currency: orderData.currency || 'INR',
                name: 'MyAdsIndia',
                description: '₹99 Privacy Shield — Hide Address & Personal Details',
                order_id: orderData.order_id,
                theme: { color: '#ff6b00' },
                handler: async (response: any) => {
                    try {
                        const verifyRes = await fetch('/api/verify-payment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            }),
                        })
                        const verifyData = await verifyRes.json()
                        if (verifyRes.ok && verifyData?.verified) {
                            setUnlocked(true)
                            setPhoneMode('HIDE')
                            setPayMsg({
                                type: 'success',
                                text: '🎉 ₹99 Privacy Shield unlocked! You can now control phone & WhatsApp visibility on this ad.',
                            })
                        } else {
                            setPayMsg({
                                type: 'error',
                                text: verifyData?.error || 'Payment verification failed. Please contact support.',
                            })
                        }
                    } catch {
                        setPayMsg({ type: 'error', text: 'Error verifying payment.' })
                    } finally {
                        setPaying(false)
                    }
                },
                modal: {
                    ondismiss: () => {
                        setPaying(false)
                        if (typeof document !== 'undefined') {
                            document.body.style.overflow = ''
                            document.body.style.pointerEvents = ''
                        }
                    },
                },
            })
            if (typeof rzp.on === 'function') {
                rzp.on('payment.failed', () => setPaying(false))
            }
            rzp.open()
            setPaying(false)
        } catch (err: any) {
            setPayMsg({ type: 'error', text: err?.message || 'Unable to process payment right now.' })
            setPaying(false)
        }
    }

    return (
        <div
            style={{
                borderRadius: '14px',
                border: hasActivePrivacy
                    ? '1.5px solid hsl(var(--primary) / 0.45)'
                    : '1px solid hsl(var(--border))',
                background: hasActivePrivacy
                    ? 'hsl(var(--primary) / 0.04)'
                    : 'hsl(var(--bg-surface) / 0.65)',
                padding: '0.85rem 1rem',
            }}
        >
            <input type="hidden" name="privacyControlsPresent" value="1" />
            <input type="hidden" name="privacyPhoneMode" value={unlocked ? phoneMode : 'INHERIT'} />

            <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(v => !v)}
                style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'hsl(var(--text-primary))',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>🔒</span>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <span>Hide My Address &amp; Personal Details</span>
                            {hasActivePrivacy ? (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        padding: '0.12rem 0.5rem',
                                        borderRadius: '999px',
                                        background: 'hsl(var(--primary) / 0.14)',
                                        color: 'hsl(var(--primary))',
                                    }}
                                >
                                    Privacy Shield Active
                                </span>
                            ) : !unlocked ? (
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        padding: '0.12rem 0.52rem',
                                        borderRadius: '999px',
                                        background: 'hsl(38 92% 50% / 0.16)',
                                        color: 'var(--admin-amber, hsl(30 92% 34%))',
                                    }}
                                >
                                    💎 ₹99 or Paid Plan
                                </span>
                            ) : (
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)' }}>
                                    (Unlocked — Configure below)
                                </span>
                            )}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginTop: '0.08rem' }}>
                            Control phone/WhatsApp visibility on this ad (name, address &amp; profile visibility stay verified for buyer trust)
                        </div>
                    </div>
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'hsl(var(--primary))', whiteSpace: 'nowrap' }}>
                    {expanded ? 'Hide ▲' : unlocked ? 'Configure ▼' : 'Unlock ▼'}
                </span>
            </button>

            {expanded && (
                <div
                    style={{
                        marginTop: '0.9rem',
                        paddingTop: '0.85rem',
                        borderTop: '1px solid hsl(var(--border) / 0.8)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.85rem',
                    }}
                >
                    {!unlocked && (
                        <div
                            style={{
                                padding: '0.95rem 1.05rem',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, hsl(var(--primary) / 0.1) 0%, hsl(var(--accent) / 0.06) 100%)',
                                border: '1.5px solid hsl(var(--primary) / 0.35)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.65rem',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem' }}>
                                <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>🛡️</span>
                                <div>
                                    <div style={{ fontWeight: 850, fontSize: '0.88rem', color: 'hsl(var(--text-primary))' }}>
                                        Pay ₹99 or Upgrade Plan to Hide Your Address &amp; Personal Details
                                    </div>
                                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.76rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                                        Your location is required for local search verification, but you can hide your exact address/locality, phone number, and real name from the public by unlocking the <strong>₹99 Privacy Shield</strong> or upgrading to a Seller Plan.
                                    </p>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                <button
                                    type="button"
                                    disabled={paying}
                                    onClick={handlePay99PrivacyUnlock}
                                    className="btn btn-primary btn-sm"
                                    style={{
                                        borderRadius: '999px',
                                        fontWeight: 850,
                                        padding: '0.45rem 1rem',
                                        fontSize: '0.78rem',
                                    }}
                                >
                                    {paying ? '⏳ Opening Checkout...' : '⚡ Pay ₹99 to Unlock Privacy Shield'}
                                </button>
                                <Link
                                    href="/pricing"
                                    target="_blank"
                                    className="btn btn-secondary btn-sm"
                                    style={{
                                        borderRadius: '999px',
                                        fontWeight: 800,
                                        padding: '0.45rem 0.95rem',
                                        fontSize: '0.78rem',
                                        textDecoration: 'none',
                                    }}
                                >
                                    💎 Upgrade Seller Plan (from ₹149/mo) &rarr;
                                </Link>
                            </div>
                        </div>
                    )}

                    {payMsg && (
                        <div
                            style={{
                                padding: '0.65rem 0.85rem',
                                borderRadius: '10px',
                                background: payMsg.type === 'success' ? 'hsl(142 70% 45% / 0.12)' : 'hsl(var(--danger) / 0.1)',
                                border: `1px solid ${payMsg.type === 'success' ? 'hsl(142 70% 45% / 0.3)' : 'hsl(var(--danger) / 0.3)'}`,
                                color: payMsg.type === 'success' ? 'var(--admin-green, hsl(142 70% 30%))' : 'var(--admin-red, hsl(var(--danger)))',
                                fontSize: '0.78rem',
                                fontWeight: 750,
                            }}
                        >
                            {payMsg.text}
                        </div>
                    )}

                    <div
                        style={{
                            opacity: unlocked ? 1 : 0.55,
                            pointerEvents: unlocked ? 'auto' : 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.8rem',
                        }}
                    >
                        {/* Hide Address / Exact Location Checkbox (Disabled for Buyer Trust) */}
                        <label
                            style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '0.55rem',
                                cursor: 'not-allowed',
                                opacity: 0.52,
                                fontSize: '0.8rem',
                                lineHeight: 1.45,
                                padding: '0.6rem 0.75rem',
                                borderRadius: '10px',
                                background: 'hsl(var(--bg-card))',
                                border: '1px dashed hsl(var(--border))',
                            }}
                        >
                            <input
                                type="checkbox"
                                checked={false}
                                disabled
                                readOnly
                                style={{ width: '16px', height: '16px', marginTop: '2px', cursor: 'not-allowed' }}
                            />
                            <span>
                                <strong>📍 Hide my exact address / location from public</strong>{' '}
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--muted)' }}>(Disabled)</span>
                                <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--muted)' }}>
                                    Verified locality &amp; address remain visible to ensure genuine local listings
                                </span>
                            </span>
                        </label>

                        {/* Phone / WhatsApp Visibility */}
                        <div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.4rem', color: 'hsl(var(--text-primary))' }}>
                                📞 Phone &amp; WhatsApp Visibility on This Ad
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.45rem' }}>
                                {(
                                    [
                                        { key: 'INHERIT', label: '⚙️ Account Default', sub: 'Follow profile setting' },
                                        { key: 'SHOW', label: '📞 Show Phone', sub: 'Allow calls & WhatsApp' },
                                        { key: 'HIDE', label: '🔒 Hide Phone', sub: 'In-app chat only' },
                                    ] as const
                                ).map(opt => {
                                    const active = phoneMode === opt.key
                                    return (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            disabled={!unlocked}
                                            onClick={() => setPhoneMode(opt.key)}
                                            style={{
                                                textAlign: 'left',
                                                padding: '0.52rem 0.7rem',
                                                borderRadius: '10px',
                                                border: active
                                                    ? '2px solid hsl(var(--primary))'
                                                    : '1.5px solid hsl(var(--border))',
                                                background: active
                                                    ? 'hsl(var(--primary) / 0.09)'
                                                    : 'hsl(var(--bg-card))',
                                                cursor: unlocked ? 'pointer' : 'not-allowed',
                                            }}
                                        >
                                            <div style={{ fontWeight: 800, fontSize: '0.78rem', color: 'hsl(var(--text-primary))' }}>
                                                {opt.label}
                                            </div>
                                            <div style={{ fontSize: '0.69rem', color: 'var(--muted)' }}>{opt.sub}</div>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Identity & Profile Checkboxes (Disabled for Marketplace Transparency) */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', opacity: 0.52 }}>
                            <label
                                style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '0.55rem',
                                    cursor: 'not-allowed',
                                    fontSize: '0.8rem',
                                    lineHeight: 1.45,
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={false}
                                    disabled
                                    readOnly
                                    style={{ width: '16px', height: '16px', marginTop: '2px', cursor: 'not-allowed' }}
                                />
                                <span>
                                    <strong>🕶️ Hide my real name on this ad</strong>{' '}
                                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--muted)' }}>(Disabled)</span>
                                    <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--muted)' }}>
                                        Real seller name is shown on listings to build buyer confidence
                                    </span>
                                </span>
                            </label>

                            <label
                                style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '0.55rem',
                                    cursor: 'not-allowed',
                                    fontSize: '0.8rem',
                                    lineHeight: 1.45,
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={false}
                                    disabled
                                    readOnly
                                    style={{ width: '16px', height: '16px', marginTop: '2px', cursor: 'not-allowed' }}
                                />
                                <span>
                                    <strong>🚫 Hide link to my public seller profile on this ad</strong>{' '}
                                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--muted)' }}>(Disabled)</span>
                                    <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--muted)' }}>
                                        Public seller profile link stays active for verified marketplace trust
                                    </span>
                                </span>
                            </label>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
