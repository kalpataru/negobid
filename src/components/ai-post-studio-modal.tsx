'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'

export type AiStudioMode = 'photo-to-desc' | 'desc-to-photo' | 'phone-or-url'

export function getHumanStarterSentences(category: string, city?: string): { label: string; text: string }[] {
    const loc = city?.trim() ? ` in ${city.trim()}` : ''
    const catLower = (category || '').toLowerCase()

    if (
        catLower.includes('real estate') ||
        catLower.includes('rent') ||
        catLower.includes('property') ||
        catLower.includes('pg')
    ) {
        return [
            {
                label: 'Direct Owner Property',
                text: `Well-maintained property available directly from owner${loc} with no brokerage. Good sunlight, ventilation, regular water supply, and easy access to main road and daily market. Genuine families or working professionals can call or message to schedule a visit.`,
            },
            {
                label: 'Commercial / Shop / Land',
                text: `Clear-title property at a convenient main-road accessible spot${loc}. Ideal for immediate use with proper road frontage and electricity connection nearby. Direct dealing — serious buyers can contact for site inspection.`,
            },
        ]
    }

    if (catLower.includes('car') || catLower.includes('bike') || catLower.includes('vehicle')) {
        return [
            {
                label: 'Single-Owner Vehicle',
                text: `Selling my personal well-kept vehicle${loc}. Smooth engine performance, timely serviced, clean interiors, good tyres, and all RC/insurance papers clear and up to date. Genuine buyers welcome to inspect and take a test ride.`,
            },
            {
                label: 'Daily Commuter Condition',
                text: `Used carefully for daily local commute${loc} and maintained regularly. Starts smoothly, gives good mileage, and has no major mechanical work pending. Price is slightly negotiable on the spot after inspection.`,
            },
        ]
    }

    if (catLower.includes('mobile') || catLower.includes('electronic') || catLower.includes('computer')) {
        return [
            {
                label: 'Personal Use & Clean Condition',
                text: `Selling my personal device${loc} as I recently upgraded. Kept carefully with cover and screen guard from day one — everything including camera, display, speaker, and battery works without any issue. Serious buyers can check thoroughly in person before buying.`,
            },
            {
                label: 'With Original Accessories',
                text: `Lightly used and 100% working condition${loc}, never repaired or opened. Original charger/accessories available for checking at pickup. Please message or call if genuinely interested.`,
            },
        ]
    }

    if (catLower.includes('job')) {
        return [
            {
                label: 'Direct Hiring Note',
                text: `We are looking for a sincere, reliable candidate${loc} for immediate joining. Fixed timely monthly salary, supportive work environment, and clear day-to-day responsibilities. Interested candidates can call or WhatsApp directly with basic details.`,
            },
        ]
    }

    if (catLower.includes('service')) {
        return [
            {
                label: 'Experienced Local Service',
                text: `Providing reliable doorstep service${loc} with transparent rates and neat, timely work. Experienced hands, genuine parts/materials used, and quick response across nearby areas. Call or WhatsApp anytime for a quick estimate.`,
            },
        ]
    }

    return [
        {
            label: 'Honest Owner Note',
            text: `Selling this item${loc} in clean, well-maintained working condition as we no longer need it at home. Everything works properly as shown in the photos and has been used with care. Genuine local buyers can call or message to check and pick up.`,
        },
        {
            label: 'Gently Used & Ready',
            text: `Gently used, neat condition${loc} with no hidden defects or damage. Priced reasonably for a smooth direct sale — slightly negotiable for serious buyers who can pick up promptly.`,
        },
    ]
}

export function cleanAndHumanizeText(raw: string): string {
    if (!raw.trim()) return raw
    const rawLines = raw
        .replace(/\*\*/g, '')
        .replace(/#{1,4}\s*/g, '')
        .split(/\r?\n/)

    const bulletLineRegex = /^([◆◇●○☑☐▸◉◦❖✦▪▫•✓✔\-*])\s*(.+)$/
    const normalizedLines = rawLines.map(line => {
        const trimmed = line.replace(/[ \t]+/g, ' ').trim()
        if (!trimmed) return ''
        const bulletMatch = trimmed.match(bulletLineRegex)
        if (bulletMatch) {
            const sym = bulletMatch[1]
            let body = bulletMatch[2].trim().replace(/[.]+$/, '')
            body = body.replace(/^[a-z]/, c => c.toUpperCase())
            return `${sym} ${body}`
        }
        let para = trimmed.replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, m => m.toUpperCase())
        if (!/[.!?]$/.test(para)) {
            para += '.'
        }
        return para
    })

    return normalizedLines
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
}

function restoreBodyAndCleanClosedRazorpay(forceCloseInstance?: any) {
    if (typeof document === 'undefined') return
    try {
        forceCloseInstance?.close?.()
    } catch {
        // ignore
    }
    document.body.style.overflow = ''
    document.body.style.pointerEvents = ''
    document.documentElement.style.overflow = ''
    document.documentElement.style.pointerEvents = ''

    // Ensure dismissed or transparent Razorpay overlays are hidden so they never intercept clicks
    const containers = document.querySelectorAll<HTMLElement>('.razorpay-container')
    containers.forEach(el => {
        const computed = window.getComputedStyle(el)
        if (
            computed.display === 'none' ||
            computed.visibility === 'hidden' ||
            computed.opacity === '0' ||
            Boolean(forceCloseInstance)
        ) {
            el.style.display = 'none'
            el.style.pointerEvents = ''
        }
    })
}

export default function AiBoostUnlockModal({
    open,
    mode,
    onClose,
    onUnlocked,
    onRefreshPlan,
    detectedContactItems = [],
    onRemoveContactItems,
}: {
    open: boolean
    mode: AiStudioMode
    onClose: () => void
    onUnlocked: () => void
    onRefreshPlan?: () => void
    detectedContactItems?: string[]
    onRemoveContactItems?: () => void
}) {
    const [mounted, setMounted] = useState(false)
    const [paying, setPaying] = useState(false)
    const [verifying, setVerifying] = useState(false)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)
    const abortRef = useRef<AbortController | null>(null)
    const rzpInstanceRef = useRef<any>(null)

    useEffect(() => {
        setMounted(true)
        return () => {
            abortRef.current?.abort()
            restoreBodyAndCleanClosedRazorpay()
        }
    }, [])

    // Reset internal busy/error state whenever modal opens or closes
    useEffect(() => {
        if (!open) {
            abortRef.current?.abort()
            setPaying(false)
            setVerifying(false)
            setErrorMsg(null)
        }
    }, [open])

    const handleSafeClose = useCallback(() => {
        abortRef.current?.abort()
        setPaying(false)
        setVerifying(false)
        setErrorMsg(null)
        restoreBodyAndCleanClosedRazorpay(rzpInstanceRef.current)
        rzpInstanceRef.current = null
        onClose()
    }, [onClose])

    useEffect(() => {
        if (!open) return
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                handleSafeClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [open, handleSafeClose])

    if (!open || !mounted || typeof document === 'undefined') return null

    const loadRazorpayScript = (): Promise<boolean> => {
        return new Promise(resolve => {
            if (typeof window !== 'undefined' && typeof (window as any).Razorpay === 'function') {
                resolve(true)
                return
            }
            const existing = document.querySelector<HTMLScriptElement>(
                'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
            )
            if (existing) {
                const checkTimer = setTimeout(() => resolve(typeof (window as any).Razorpay === 'function'), 4000)
                existing.addEventListener(
                    'load',
                    () => {
                        clearTimeout(checkTimer)
                        resolve(true)
                    },
                    { once: true }
                )
                existing.addEventListener(
                    'error',
                    () => {
                        clearTimeout(checkTimer)
                        resolve(false)
                    },
                    { once: true }
                )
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

    const handlePayBoost99 = async () => {
        if (paying || verifying) return
        setPaying(true)
        setErrorMsg(null)

        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller
        const timeoutId = setTimeout(() => controller.abort(), 15000)

        try {
            const loaded = await loadRazorpayScript()
            if (controller.signal.aborted) return
            if (!loaded || typeof (window as any).Razorpay !== 'function') {
                setErrorMsg('Unable to open payment gateway. Please check your connection or upgrade via Pricing.')
                setPaying(false)
                return
            }

            const orderRes = await fetch('/api/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                signal: controller.signal,
                body: JSON.stringify({
                    amount: 9900,
                    currency: 'INR',
                    planType: 'POST_AD_BOOST',
                    notes: {
                        feature: 'Boost Ad + AI Photo & Human Description Studio',
                    },
                }),
            })

            const orderData = await orderRes.json().catch(() => ({}))
            if (controller.signal.aborted) return

            if (!orderRes.ok || !orderData?.order_id) {
                setErrorMsg(orderData?.error || 'Could not start ₹99 Boost checkout. Please try again.')
                setPaying(false)
                return
            }

            const rzp = new (window as any).Razorpay({
                key: orderData.key_id,
                amount: orderData.amount,
                currency: orderData.currency || 'INR',
                name: 'NegoBid',
                description:
                    mode === 'phone-or-url'
                        ? '₹99 Ad Upgrade · Display Phone Number & Links + 7-Day Boost'
                        : '₹99 Post Boost · 7-Day Featured Spotlight + AI Ad Studio',
                image: `${window.location.origin}/negobid-mark-v2.png`,
                order_id: orderData.order_id,
                theme: { color: '#ff6b00' },
                handler: async (response: any) => {
                    setVerifying(true)
                    setErrorMsg(null)
                    try {
                        const verifyRes = await fetch('/api/verify-payment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            }),
                        })
                        const verifyData = await verifyRes.json().catch(() => ({}))
                        restoreBodyAndCleanClosedRazorpay()
                        if (verifyRes.ok && verifyData?.verified) {
                            setVerifying(false)
                            setPaying(false)
                            rzpInstanceRef.current = null
                            onUnlocked()
                        } else {
                            setVerifying(false)
                            setPaying(false)
                            setErrorMsg(verifyData?.error || 'Payment verification failed. Please contact support.')
                        }
                    } catch {
                        restoreBodyAndCleanClosedRazorpay()
                        setVerifying(false)
                        setPaying(false)
                        setErrorMsg('Error verifying payment. Please refresh or contact support.')
                    }
                },
                modal: {
                    escape: true,
                    backdropclose: false,
                    ondismiss: () => {
                        setPaying(false)
                        setVerifying(false)
                        rzpInstanceRef.current = null
                        setTimeout(() => restoreBodyAndCleanClosedRazorpay(), 60)
                        setTimeout(() => restoreBodyAndCleanClosedRazorpay(), 350)
                    },
                },
            })

            if (typeof rzp.on === 'function') {
                rzp.on('payment.failed', (failure: any) => {
                    setPaying(false)
                    setVerifying(false)
                    const reason =
                        failure?.error?.description ||
                        failure?.error?.reason ||
                        'Payment was not completed. You can retry or close this window anytime.'
                    setErrorMsg(reason)
                    setTimeout(() => restoreBodyAndCleanClosedRazorpay(), 80)
                })
            }

            rzpInstanceRef.current = rzp
            rzp.open()
            // Release button lock immediately once Razorpay Checkout opens so close buttons never freeze
            setPaying(false)
        } catch (err: any) {
            if (err?.name !== 'AbortError') {
                setErrorMsg(err?.message || 'Unable to process payment right now.')
            }
            setPaying(false)
        } finally {
            clearTimeout(timeoutId)
        }
    }

    const modalContent = (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-studio-unlock-title"
            onClick={e => {
                if (e.target === e.currentTarget && !verifying) {
                    handleSafeClose()
                }
            }}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 100050,
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(5px)',
                WebkitBackdropFilter: 'blur(5px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
                overflowY: 'auto',
                pointerEvents: 'auto',
            }}
        >
            <div
                onClick={e => e.stopPropagation()}
                style={{
                    width: '100%',
                    maxWidth: '470px',
                    borderRadius: '20px',
                    background: 'hsl(var(--bg-card))',
                    border: '1.5px solid hsl(var(--primary) / 0.35)',
                    boxShadow: '0 24px 60px rgba(15, 23, 42, 0.32)',
                    overflow: 'hidden',
                    position: 'relative',
                    pointerEvents: 'auto',
                }}
            >
                {/* Top Accent Header */}
                <div
                    style={{
                        padding: '1.15rem 1.3rem 1rem',
                        background:
                            'linear-gradient(135deg, rgba(255, 107, 0, 0.13) 0%, rgba(124, 58, 237, 0.10) 100%)',
                        borderBottom: '1px solid hsl(var(--border))',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '0.75rem',
                    }}
                >
                    <div>
                        <span
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                fontSize: '0.68rem',
                                fontWeight: 850,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                padding: '0.2rem 0.6rem',
                                borderRadius: '999px',
                                background: 'linear-gradient(135deg, #ff6b00, #7c3aed)',
                                color: '#fff',
                                marginBottom: '0.45rem',
                            }}
                        >
                            ✨ Premium &amp; Boosted Feature
                        </span>
                        <h3
                            id="ai-studio-unlock-title"
                            style={{
                                margin: 0,
                                fontSize: '1.1rem',
                                fontWeight: 900,
                                color: 'hsl(var(--text-primary))',
                                letterSpacing: '-0.02em',
                            }}
                        >
                            {mode === 'phone-or-url'
                                ? '🔗 Display External Website Link'
                                : mode === 'photo-to-desc'
                                  ? '📸 Unlock AI Photo-to-Description'
                                  : '🎨 Unlock AI Photo Generator'}
                        </h3>
                    </div>

                    {/* Always-Active Close Button (Never Disabled) */}
                    <button
                        type="button"
                        onClick={handleSafeClose}
                        aria-label="Close dialog"
                        title="Close"
                        style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            border: '1.5px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-card))',
                            color: 'hsl(var(--text-primary))',
                            fontWeight: 900,
                            fontSize: '0.95rem',
                            cursor: 'pointer',
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            pointerEvents: 'auto',
                        }}
                    >
                        ✕
                    </button>
                </div>

                {/* Body */}
                <div style={{ padding: '1.2rem 1.3rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.55 }}>
                        {mode === 'phone-or-url' ? (
                            <>
                                Your ad contains an <strong>external website link</strong>
                                {detectedContactItems.length > 0
                                    ? ` (${detectedContactItems.slice(0, 3).join(', ')})`
                                    : ''}
                                . Phone numbers and email IDs are <strong>100% free</strong>, while external web links require either <strong>removing the URL</strong> to publish for free or <strong>upgrading for ₹99</strong> to display website links + get a 7-Day Featured Spotlight.
                            </>
                        ) : mode === 'photo-to-desc' ? (
                            <>
                                Let AI inspect your uploaded photo and write a <strong>natural, owner-style description</strong> (plus smart title) in 1 click. Available for <strong>Seller Plan members</strong> or when you <strong>Boost this post</strong>.
                            </>
                        ) : (
                            <>
                                Need a clean cover image? Generate a <strong>realistic listing photo</strong> directly from your ad description in 1 click. Available for <strong>Seller Plan members</strong> or when you <strong>Boost this post</strong>.
                            </>
                        )}
                    </p>

                    {/* What's included box */}
                    <div
                        style={{
                            padding: '0.85rem 0.95rem',
                            borderRadius: '14px',
                            background: 'hsl(var(--bg-surface))',
                            border: '1px solid hsl(var(--border))',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.42rem',
                            fontSize: '0.8rem',
                            color: 'hsl(var(--text-primary))',
                        }}
                    >
                        <div style={{ fontWeight: 850, fontSize: '0.76rem', color: 'hsl(var(--primary-dark))', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                            ⚡ ₹99 Ad Upgrade Includes:
                        </div>
                        <div>✅ <strong>📞 Display Phone Number, WhatsApp &amp; Web Links</strong> on your ad</div>
                        <div>✅ <strong>⭐ 7-Day Featured Top Spotlight</strong> in city &amp; category feeds</div>
                        <div>✅ <strong>✨ 1-Click AI Owner Description Writer</strong></div>
                    </div>

                    {errorMsg && (
                        <div
                            role="alert"
                            style={{
                                padding: '0.55rem 0.8rem',
                                borderRadius: '10px',
                                background: 'hsl(var(--danger) / 0.1)',
                                border: '1px solid hsl(var(--danger) / 0.3)',
                                color: 'hsl(var(--danger))',
                                fontSize: '0.78rem',
                                fontWeight: 750,
                            }}
                        >
                            ⚠️ {errorMsg}
                        </div>
                    )}

                    {/* Primary CTA: Pay ₹99 */}
                    <button
                        type="button"
                        onClick={handlePayBoost99}
                        disabled={paying || verifying}
                        style={{
                            width: '100%',
                            padding: '0.86rem 1.1rem',
                            borderRadius: '13px',
                            border: 'none',
                            background: 'linear-gradient(135deg, #ff6b00 0%, #ea580c 100%)',
                            color: '#ffffff',
                            fontWeight: 850,
                            fontSize: '0.9rem',
                            cursor: paying || verifying ? 'wait' : 'pointer',
                            opacity: paying || verifying ? 0.8 : 1,
                            boxShadow: '0 8px 22px rgba(234, 88, 12, 0.32)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.45rem',
                        }}
                    >
                        <span>
                            {verifying
                                ? '🔒 Verifying Payment...'
                                : paying
                                  ? '⏳ Opening Secure Checkout...'
                                  : mode === 'phone-or-url'
                                    ? '⚡ Pay ₹99 to Display Links & Phone Number'
                                    : '⚡ Boost This Post (₹99) & Unlock AI Tools'}
                        </span>
                    </button>

                    {/* 1-Click Auto-Remove Phone / Link for Free Posting */}
                    {mode === 'phone-or-url' && onRemoveContactItems && (
                        <button
                            type="button"
                            onClick={onRemoveContactItems}
                            style={{
                                width: '100%',
                                padding: '0.72rem 1rem',
                                borderRadius: '11px',
                                border: '1.5px solid hsl(var(--primary) / 0.45)',
                                background: 'hsl(var(--primary) / 0.08)',
                                color: 'hsl(var(--primary-dark))',
                                fontWeight: 850,
                                fontSize: '0.84rem',
                                cursor: 'pointer',
                            }}
                        >
                            🗑️ Remove Phone Number / URL &amp; Post Free
                        </button>
                    )}

                    {/* Explicit Secondary Cancel / Close Button */}
                    <button
                        type="button"
                        onClick={handleSafeClose}
                        style={{
                            width: '100%',
                            padding: '0.62rem 1rem',
                            borderRadius: '11px',
                            border: '1px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-surface))',
                            color: 'hsl(var(--text-secondary))',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                        }}
                    >
                        {mode === 'phone-or-url' ? '✏️ Close & Edit Text Manually' : 'Close & Continue Without Boost'}
                    </button>

                    {/* Footer Link: Upgrade to Seller Plan */}
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            flexWrap: 'wrap',
                            paddingTop: '0.25rem',
                            borderTop: '1px solid hsl(var(--border) / 0.7)',
                        }}
                    >
                        <Link
                            href="/pricing"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                fontSize: '0.79rem',
                                fontWeight: 800,
                                color: '#7c3aed',
                                textDecoration: 'none',
                            }}
                        >
                            💎 View Seller Plans (from ₹149/mo) &rarr;
                        </Link>

                        {onRefreshPlan && (
                            <button
                                type="button"
                                onClick={() => {
                                    onRefreshPlan()
                                    handleSafeClose()
                                }}
                                style={{
                                    background: 'transparent',
                                    border: '1px solid hsl(var(--border))',
                                    borderRadius: '999px',
                                    padding: '0.24rem 0.65rem',
                                    fontSize: '0.72rem',
                                    fontWeight: 750,
                                    color: 'hsl(var(--text-secondary))',
                                    cursor: 'pointer',
                                }}
                            >
                                ↻ Refresh Plan
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )

    return createPortal(modalContent, document.body)
}
