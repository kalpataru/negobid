'use client'

import { useState, useEffect } from 'react'
import { sendMobileVerificationOtp, verifyMobileOtpCode } from '@/app/actions/user'

export default function PhoneVerificationCard({
    initialPhone = '',
    isVerified = false,
    isMandatory = false,
    compact = false,
    onVerified,
}: {
    initialPhone?: string
    isVerified?: boolean
    isMandatory?: boolean
    compact?: boolean
    onVerified?: (verifiedPhone: string) => void
}) {
    const [phone, setPhone] = useState(initialPhone)
    const [verified, setVerified] = useState(isVerified)
    const [verifiedPhone, setVerifiedPhone] = useState(isVerified ? initialPhone : '')
    const [otpSent, setOtpSent] = useState(false)
    const [otp, setOtp] = useState('')
    const [sending, setSending] = useState(false)
    const [verifying, setVerifying] = useState(false)
    const [cooldown, setCooldown] = useState(0)
    const [editingNumber, setEditingNumber] = useState(false)
    const [message, setMessage] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        setVerified(isVerified)
        if (initialPhone) {
            setPhone(initialPhone)
            if (isVerified) setVerifiedPhone(initialPhone)
        }
    }, [isVerified, initialPhone])

    useEffect(() => {
        if (cooldown <= 0) return
        const timer = setInterval(() => setCooldown(prev => (prev > 0 ? prev - 1 : 0)), 1000)
        return () => clearInterval(timer)
    }, [cooldown])

    const handleSendOtp = async () => {
        if (sending || cooldown > 0) return
        if (!phone.trim()) {
            setError('Please enter your 10-digit mobile number.')
            return
        }
        setSending(true)
        setError(null)
        setMessage(null)

        try {
            const res = await sendMobileVerificationOtp(phone.trim())
            if (res.ok) {
                setOtpSent(true)
                if (res.e164) setPhone(res.e164)
                setCooldown(res.cooldownSeconds || 30)
                setMessage(res.message || '6-digit OTP sent to your mobile number!')
            } else {
                if (res.cooldownSeconds) setCooldown(res.cooldownSeconds)
                setError(res.error || 'Failed to send SMS OTP.')
            }
        } catch {
            setError('Network error while requesting SMS OTP.')
        } finally {
            setSending(false)
        }
    }

    const handleVerifyOtp = async () => {
        if (verifying) return
        if (otp.replace(/\D/g, '').length !== 6) {
            setError('Please enter the 6-digit OTP code.')
            return
        }
        setVerifying(true)
        setError(null)
        setMessage(null)

        try {
            const res = await verifyMobileOtpCode(phone.trim(), otp.trim())
            if (res.ok) {
                const finalPhone = res.verifiedPhone || phone.trim()
                setVerified(true)
                setVerifiedPhone(finalPhone)
                setEditingNumber(false)
                setOtpSent(false)
                setOtp('')
                setMessage(res.message || 'Mobile number verified!')
                onVerified?.(finalPhone)
            } else {
                setError(res.error || 'Invalid OTP code.')
            }
        } catch {
            setError('Network error while verifying OTP.')
        } finally {
            setVerifying(false)
        }
    }

    if (verified && !editingNumber) {
        return (
            <div
                style={{
                    marginTop: compact ? '0.45rem' : 0,
                    marginBottom: compact ? 0 : '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    padding: compact ? '0.35rem 0.65rem' : '0.7rem 1rem',
                    borderRadius: compact ? '999px' : '12px',
                    background: 'hsl(140 70% 45% / 0.12)',
                    border: '1px solid hsl(140 70% 45% / 0.32)',
                }}
            >
                <span style={{ fontSize: compact ? '0.74rem' : '0.82rem', fontWeight: 800, color: 'hsl(140 72% 30%)' }}>
                    ✅ Mobile Verified {verifiedPhone ? `(${verifiedPhone})` : ''}
                </span>
                {compact && (
                    <button
                        type="button"
                        onClick={() => {
                            setEditingNumber(true)
                            setMessage(null)
                            setError(null)
                        }}
                        style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'hsl(var(--primary))',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            textDecoration: 'underline',
                        }}
                    >
                        Change &amp; Re-verify
                    </button>
                )}
            </div>
        )
    }

    return (
        <div
            role="region"
            aria-label="Mobile SMS Verification"
            style={{
                padding: compact ? '0.75rem 0.85rem' : '1rem 1.15rem',
                borderRadius: '14px',
                border: isMandatory
                    ? '1.5px solid hsl(var(--danger) / 0.45)'
                    : '1.5px solid hsl(215 90% 50% / 0.35)',
                background: isMandatory
                    ? 'linear-gradient(135deg, hsl(var(--danger) / 0.06) 0%, hsl(var(--bg-card)) 100%)'
                    : 'hsl(215 90% 50% / 0.06)',
                marginTop: compact ? '0.55rem' : 0,
                marginBottom: compact ? 0 : '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
            }}
        >
            <div>
                <div style={{ fontSize: compact ? '0.8rem' : '0.88rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                    {isMandatory
                        ? '📱 Mobile Number SMS Verification Required to Post Ads'
                        : '📱 Verify Your Mobile Number via SMS OTP'}
                </div>
                <p style={{ margin: '0.18rem 0 0 0', fontSize: '0.76rem', color: 'var(--muted)', lineHeight: 1.45 }}>
                    {isMandatory
                        ? 'Admin has enabled mandatory mobile verification. Verify your mobile number with a 6-digit SMS OTP below to unlock ad posting.'
                        : 'Verify your mobile number via SMS OTP to earn a verified phone badge on your seller profile.'}
                </p>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    aria-label="Mobile number for SMS verification"
                    style={{
                        flex: '1 1 180px',
                        padding: '0.5rem 0.8rem',
                        fontSize: '0.84rem',
                        borderRadius: '10px',
                        border: '1.5px solid hsl(var(--border))',
                        background: 'hsl(var(--bg-card))',
                    }}
                />
                <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sending || cooldown > 0}
                    className="btn btn-primary btn-sm"
                    style={{
                        padding: '0.52rem 0.95rem',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        borderRadius: '10px',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {sending
                        ? '⏳ Sending...'
                        : cooldown > 0
                        ? `Resend OTP (${cooldown}s)`
                        : otpSent
                        ? '🔄 Resend OTP'
                        : '📲 Send SMS OTP'}
                </button>
            </div>

            {otpSent && (
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                        aria-label="6-digit SMS OTP code"
                        style={{
                            flex: '1 1 150px',
                            padding: '0.5rem 0.8rem',
                            fontSize: '0.9rem',
                            fontWeight: 800,
                            letterSpacing: '0.18em',
                            borderRadius: '10px',
                            border: '1.5px solid hsl(var(--primary))',
                            background: 'hsl(var(--bg-card))',
                        }}
                    />
                    <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={verifying}
                        className="btn btn-primary btn-sm"
                        style={{
                            padding: '0.52rem 1rem',
                            fontSize: '0.78rem',
                            fontWeight: 850,
                            borderRadius: '10px',
                            background: 'hsl(142 70% 36%)',
                            border: 'none',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {verifying ? '⏳ Verifying...' : '✅ Verify OTP'}
                    </button>
                </div>
            )}

            {message && (
                <div role="status" style={{ fontSize: '0.76rem', fontWeight: 750, color: 'hsl(142 72% 28%)' }}>
                    ✓ {message}
                </div>
            )}
            {error && (
                <div role="alert" style={{ fontSize: '0.76rem', fontWeight: 750, color: 'hsl(var(--danger))' }}>
                    ✕ {error}
                </div>
            )}
        </div>
    )
}
