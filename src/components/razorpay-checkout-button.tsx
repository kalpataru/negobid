'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export type RazorpayPlanType =
  | 'SMART_SELLER'
  | 'PRO_SELLER'
  | 'BUSINESS_HUB'
  | 'BID_CREDITS_PACK'
  | 'FEATURED_BOOST'
  | 'POST_AD_BOOST'
  | 'UNLOCK_AD_VIEWS'
  | 'PRIVACY_SHIELD'

interface RazorpaySuccessPayload {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

interface RazorpayFailurePayload {
  error?: {
    code?: string
    description?: string
    source?: string
    step?: string
    reason?: string
    metadata?: {
      order_id?: string
      payment_id?: string
    }
  }
}

interface RazorpayInstance {
  open: () => void
  on: (event: string, callback: (response: RazorpayFailurePayload) => void) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance
  }
}

const RAZORPAY_CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

let sdkLoadPromise: Promise<boolean> | null = null

function loadRazorpayCheckoutSdk(timeoutMs = 10000): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if (typeof window.Razorpay === 'function') return Promise.resolve(true)
  if (sdkLoadPromise) return sdkLoadPromise

  sdkLoadPromise = new Promise<boolean>(resolve => {
    let settled = false
    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (!ok) {
        sdkLoadPromise = null
      }
      resolve(ok)
    }

    const timer = setTimeout(() => {
      finish(typeof window.Razorpay === 'function')
    }, timeoutMs)

    // Remove any previously failed or orphaned script tags that never initialized window.Razorpay
    const staleScripts = document.querySelectorAll<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SRC}"]`
    )
    staleScripts.forEach(el => {
      if (el.dataset.rzpActive !== '1') {
        el.remove()
      }
    })

    const script = document.createElement('script')
    script.src = RAZORPAY_CHECKOUT_SRC
    script.async = true
    script.dataset.rzpActive = '1'
    script.onload = () => {
      finish(typeof window.Razorpay === 'function')
    }
    script.onerror = () => {
      script.remove()
      finish(false)
    }
    document.body.appendChild(script)
  })

  return sdkLoadPromise
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(id)
  }
}

export interface RazorpayCheckoutButtonProps {
  /** Amount in paise (minimum 100 paise = ₹1.00) */
  amountInPaise: number
  currency?: string
  planName: string
  description?: string
  planType?: RazorpayPlanType
  adId?: string
  label: string
  className?: string
  style?: React.CSSProperties
  compactFeedback?: boolean
  onVerified?: (result: { orderId: string; paymentId: string }) => void
}

export default function RazorpayCheckoutButton({
  amountInPaise,
  currency = 'INR',
  planName,
  description,
  planType,
  adId,
  label,
  className = 'btn btn-primary',
  style,
  compactFeedback = false,
  onVerified,
}: RazorpayCheckoutButtonProps) {
  const router = useRouter()
  const [status, setStatus] = useState<'idle' | 'creating' | 'verifying'>('idle')
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [showAdminConfigLink, setShowAdminConfigLink] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'cancelled'
    message: string
  } | null>(null)

  const busy = status !== 'idle'

  const handleCheckout = async () => {
    if (busy) return
    setFeedback(null)
    setShowAdminConfigLink(false)
    setStatus('creating')

    if (!Number.isInteger(amountInPaise) || amountInPaise < 100) {
      setStatus('idle')
      setFeedback({
        type: 'error',
        message: 'Order amount must be at least 100 paise (₹1.00).',
      })
      return
    }

    try {
      // 1. Load Razorpay Standard Checkout SDK & optional logged-in user profile in parallel
      const [scriptReady, meData] = await Promise.all([
        loadRazorpayCheckoutSdk(10000),
        fetchWithTimeout('/api/auth/me', { cache: 'no-store' }, 4000)
          .then(res => (res.ok ? res.json() : null))
          .catch(() => null),
      ])

      const userObj = meData?.user || null
      const userIsAdmin = userObj?.role === 'ADMIN'
      setIsAdminUser(Boolean(userIsAdmin))

      // Fast client-side auth check before order creation if purchasing a plan/boost while logged out
      if (planType && meData && !userObj) {
        setStatus('idle')
        const returnTo = typeof window !== 'undefined' ? window.location.pathname : '/pricing'
        router.push(`/auth/login?redirect=${encodeURIComponent(returnTo)}`)
        return
      }

      if (!scriptReady || typeof window.Razorpay !== 'function') {
        setStatus('idle')
        setFeedback({
          type: 'error',
          message:
            'Unable to load secure payment checkout. Please disable any ad-blocker or check your internet connection and try again.',
        })
        return
      }

      // 2. Create Razorpay Order on Backend
      const orderRes = await fetchWithTimeout(
        '/api/create-order',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: amountInPaise,
            currency,
            receipt: `rcpt_${Date.now()}`,
            ...(planType ? { planType } : {}),
            ...(adId ? { adId } : {}),
            notes: { planName },
          }),
        },
        15000
      )

      const orderData = await orderRes.json().catch(() => ({}))

      if (!orderRes.ok || !orderData?.order_id) {
        setStatus('idle')

        // ONLY redirect to /auth/login when the backend explicitly reports the user session is missing!
        // Never redirect on gateway 401s (otherwise middleware bounces logged-in users silently back).
        if (orderData?.code === 'USER_AUTH_REQUIRED') {
          const returnTo = typeof window !== 'undefined' ? window.location.pathname : '/pricing'
          router.push(`/auth/login?redirect=${encodeURIComponent(returnTo)}`)
          return
        }

        if (
          orderData?.code === 'RAZORPAY_CONFIG_MISSING' ||
          orderData?.code === 'RAZORPAY_AUTH_FAILED'
        ) {
          setShowAdminConfigLink(true)
        }

        setFeedback({
          type: 'error',
          message:
            orderData?.error ||
            'Could not initiate payment order. Please try again or contact support.',
        })
        return
      }

      const publicKeyId =
        (typeof orderData.key_id === 'string' ? orderData.key_id.trim() : '') ||
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
        ''

      if (!publicKeyId) {
        setStatus('idle')
        setShowAdminConfigLink(true)
        setFeedback({
          type: 'error',
          message: 'Payment gateway public key is not configured on the server.',
        })
        return
      }

      const prefill: Record<string, string> = {}
      if (userObj?.name) prefill.name = String(userObj.name)
      if (userObj?.email) prefill.email = String(userObj.email)
      if (userObj?.phone) prefill.contact = String(userObj.phone)

      const logoUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/negobid-mark-v2.png`
          : '/negobid-mark-v2.png'

      // 3. Instantiate & Open Razorpay Standard Web Checkout Modal
      const rzp = new window.Razorpay({
        key: publicKeyId,
        amount: orderData.amount,
        currency: orderData.currency || currency,
        name: 'NegoBid',
        description: description || planName,
        image: logoUrl,
        order_id: orderData.order_id,
        prefill,
        notes: { planName },
        theme: {
          color: '#ff6b00',
        },
        modal: {
          ondismiss: () => {
            setStatus('idle')
            setFeedback({
              type: 'cancelled',
              message: 'Checkout closed. Payment was cancelled and you were not charged.',
            })
          },
        },
        handler: async (response: RazorpaySuccessPayload) => {
          setStatus('verifying')
          try {
            // 4. Verify Payment Signature on Backend
            const verifyRes = await fetchWithTimeout(
              '/api/verify-payment',
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              },
              15000
            )

            const verifyData = await verifyRes.json().catch(() => ({}))

            if (!verifyRes.ok || !verifyData?.verified) {
              setStatus('idle')
              setFeedback({
                type: 'error',
                message:
                  verifyData?.error ||
                  'Payment signature verification failed. Please contact support with your payment ID.',
              })
              return
            }

            setStatus('idle')
            if (verifyData.fulfillment === 'failed') {
              setFeedback({
                type: 'error',
                message:
                  verifyData.fulfillmentMessage ||
                  `Payment received but activation is pending. Contact support with ID ${response.razorpay_payment_id}.`,
              })
              return
            }
            setFeedback({
              type: 'success',
              message:
                verifyData.fulfillment === 'fulfilled' ||
                verifyData.fulfillment === 'already_processed'
                  ? `Payment successful & ${
                      planType === 'FEATURED_BOOST' || planType === 'POST_AD_BOOST'
                        ? 'spotlight boost'
                        : planType === 'BID_CREDITS_PACK'
                          ? '25 RFQ Bid Credits'
                          : planType === 'UNLOCK_AD_VIEWS'
                            ? 'analytics pass'
                            : 'seller plan'
                    } activated! ID: ${response.razorpay_payment_id}`
                  : `Payment verified! ID: ${response.razorpay_payment_id}`,
            })
            onVerified?.({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
            })
            router.refresh()
          } catch {
            setStatus('idle')
            setFeedback({
              type: 'error',
              message: 'Network error while verifying payment. Please refresh or contact support.',
            })
          }
        },
      })

      rzp.on('payment.failed', (failure: RazorpayFailurePayload) => {
        setStatus('idle')
        const reason =
          failure?.error?.description ||
          failure?.error?.reason ||
          'Payment failed. Please try again with another UPI ID or card.'
        setFeedback({
          type: 'error',
          message: reason,
        })
      })

      rzp.open()
      // Release button lock once modal is opened so UI never appears frozen
      setStatus('idle')
    } catch (err: any) {
      setStatus('idle')
      const isTimeout = err?.name === 'AbortError'
      setFeedback({
        type: 'error',
        message: isTimeout
          ? 'Payment server timed out. Please check your connection and try again.'
          : 'Unexpected error launching secure checkout. Please try again.',
      })
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        width: style?.width || 'auto',
      }}
    >
      <button
        type="button"
        onClick={handleCheckout}
        disabled={busy}
        className={className}
        style={{
          cursor: busy ? 'wait' : 'pointer',
          opacity: busy ? 0.78 : 1,
          ...style,
        }}
      >
        {status === 'creating'
          ? '⏳ Opening Checkout...'
          : status === 'verifying'
            ? '🔒 Verifying Payment...'
            : label}
      </button>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          style={{
            fontSize: compactFeedback ? '0.74rem' : '0.8rem',
            fontWeight: 700,
            lineHeight: 1.45,
            padding: compactFeedback ? '0.4rem 0.6rem' : '0.6rem 0.8rem',
            borderRadius: '10px',
            textAlign: 'left',
            maxWidth: compactFeedback ? '340px' : '100%',
            wordBreak: 'break-word',
            ...(feedback.type === 'success'
              ? {
                  background: 'hsl(142 70% 45% / 0.14)',
                  color: 'hsl(142 75% 26%)',
                  border: '1px solid hsl(142 70% 45% / 0.32)',
                }
              : feedback.type === 'cancelled'
                ? {
                    background: 'hsl(38 92% 50% / 0.14)',
                    color: 'hsl(30 85% 32%)',
                    border: '1px solid hsl(38 92% 50% / 0.32)',
                  }
                : {
                    background: 'hsl(0 84% 60% / 0.12)',
                    color: 'hsl(0 75% 40%)',
                    border: '1px solid hsl(0 84% 60% / 0.28)',
                  }),
          }}
        >
          <div>
            {feedback.type === 'success' ? '✅ ' : feedback.type === 'cancelled' ? 'ℹ️ ' : '⚠️ '}
            {feedback.message}
          </div>
          {showAdminConfigLink && isAdminUser && (
            <div style={{ marginTop: '0.35rem' }}>
              <Link
                href="/dashboard/admin?tab=settings"
                style={{
                  color: 'hsl(var(--primary))',
                  fontWeight: 850,
                  textDecoration: 'underline',
                  fontSize: '0.76rem',
                }}
              >
                ⚙️ Open Admin Razorpay Key Settings &rarr;
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
