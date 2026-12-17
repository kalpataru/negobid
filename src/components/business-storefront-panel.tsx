'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { inviteSellerToRfq, sendBusinessInquiry } from '@/app/actions/bidding'
import {
    formatDealMoney,
    getBusinessTypeLabel,
    getCoverageLabel,
    maskGstinForPublic,
    PAYMENT_TERMS_PRESETS,
    QUANTITY_UNITS,
} from '@/lib/negobid-meta'

interface ActiveBuyerRfqOption {
    id: string
    title: string
    quantity?: number | null
    unit?: string | null
}

interface BusinessStorefrontPanelProps {
    adId: string
    sellerId: string
    adTitle: string
    companyName?: string | null
    businessType?: string | null
    gstin?: string | null
    gstVerified?: boolean
    currencyCode: string
    listingPrice: number
    moq?: number | null
    moqUnit?: string | null
    leadTimeDays?: number | null
    supplyCapacity?: string | null
    serviceCoverage?: string | null
    allowSampleRequest?: boolean
    isOwner: boolean
    isLoggedIn: boolean
    buyerActiveRfqs: ActiveBuyerRfqOption[]
}

export default function BusinessStorefrontPanel({
    adId,
    sellerId,
    adTitle,
    companyName,
    businessType,
    gstin,
    gstVerified,
    currencyCode,
    listingPrice,
    moq,
    moqUnit,
    leadTimeDays,
    supplyCapacity,
    serviceCoverage,
    allowSampleRequest = true,
    isOwner,
    isLoggedIn,
    buyerActiveRfqs,
}: BusinessStorefrontPanelProps) {
    const router = useRouter()
    const [tab, setTab] = useState<'COUNTER_OFFER' | 'GENERAL_ASK' | 'SAMPLE_OR_RFQ'>('COUNTER_OFFER')
    const [offerPrice, setOfferPrice] = useState(
        listingPrice > 0 ? String(Math.round(listingPrice * 0.92 * 100) / 100) : ''
    )
    const [offerQuantity, setOfferQuantity] = useState(moq ? String(moq) : '100')
    const [offerUnit, setOfferUnit] = useState(moqUnit || 'Pieces')
    const [offerDeliveryDays, setOfferDeliveryDays] = useState(
        leadTimeDays ? String(leadTimeDays) : '7'
    )
    const [offerPaymentTerms, setOfferPaymentTerms] = useState<string>(PAYMENT_TERMS_PRESETS[1])
    const [message, setMessage] = useState('')
    const [selectedRfqId, setSelectedRfqId] = useState(buyerActiveRfqs[0]?.id || '')
    const [submitting, setSubmitting] = useState(false)
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

    const maskedGstin = maskGstinForPublic(gstin)

    const handleInquirySubmit = async (
        e: React.FormEvent,
        mode: 'GENERAL_ASK' | 'COUNTER_OFFER' | 'SAMPLE_REQUEST'
    ) => {
        e.preventDefault()
        if (!isLoggedIn) {
            router.push('/auth/login')
            return
        }
        setSubmitting(true)
        setFeedback(null)
        const res = await sendBusinessInquiry({
            adId,
            sellerId,
            mode,
            message,
            offerPrice: mode === 'COUNTER_OFFER' ? parseFloat(offerPrice) || 0 : null,
            offerQuantity: parseFloat(offerQuantity) || null,
            offerUnit,
            offerDeliveryDays: parseInt(offerDeliveryDays, 10) || null,
            offerPaymentTerms: mode === 'COUNTER_OFFER' ? offerPaymentTerms : null,
        })
        setSubmitting(false)
        if (res?.error) {
            setFeedback({ type: 'err', text: res.error })
            return
        }
        if (res?.conversationId) {
            router.push(`/dashboard/messages?id=${res.conversationId}`)
        }
    }

    const handleInviteToRfq = async () => {
        if (!selectedRfqId) return
        setSubmitting(true)
        setFeedback(null)
        const res = await inviteSellerToRfq({
            sellerId,
            rfqAdId: selectedRfqId,
            note: message,
        })
        setSubmitting(false)
        if (res?.error) {
            setFeedback({ type: 'err', text: res.error })
            return
        }
        if (res?.conversationId) {
            router.push(`/dashboard/messages?id=${res.conversationId}`)
        }
    }

    return (
        <div style={{ marginTop: '1.15rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* 1. Business Capability & Verification Strip */}
            <div
                style={{
                    padding: '1.1rem 1.25rem',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, hsl(var(--bg-surface)) 100%)',
                    border: '1.5px solid rgba(16, 185, 129, 0.28)',
                }}
            >
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.8rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span
                            style={{
                                fontSize: '0.72rem',
                                fontWeight: 900,
                                padding: '0.24rem 0.68rem',
                                borderRadius: '999px',
                                background: '#059669',
                                color: '#fff',
                            }}
                        >
                            🏢 {getBusinessTypeLabel(businessType).toUpperCase()}
                        </span>
                        {companyName && (
                            <strong style={{ fontSize: '0.95rem' }}>{companyName}</strong>
                        )}
                    </div>

                    {(maskedGstin || gstVerified) && (
                        <span
                            style={{
                                fontSize: '0.73rem',
                                fontWeight: 850,
                                padding: '0.22rem 0.65rem',
                                borderRadius: '999px',
                                background: 'rgba(16, 185, 129, 0.14)',
                                color: '#047857',
                            }}
                        >
                            ✓ GST Registered {maskedGstin ? `(${maskedGstin})` : ''}
                        </span>
                    )}
                </div>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                        gap: '0.7rem',
                    }}
                >
                    <div style={{ padding: '0.6rem 0.78rem', borderRadius: '10px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.69rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Indicative Rate
                        </div>
                        <div style={{ fontSize: '0.94rem', fontWeight: 900, color: '#047857' }}>
                            {listingPrice > 0 ? formatDealMoney(listingPrice, currencyCode) : 'Negotiable Quote'}
                        </div>
                    </div>

                    <div style={{ padding: '0.6rem 0.78rem', borderRadius: '10px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.69rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Minimum Order (MOQ)
                        </div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 850 }}>
                            {moq && moq > 0 ? `${moq.toLocaleString('en-IN')} ${moqUnit || 'Units'}` : 'Flexible MOQ'}
                        </div>
                    </div>

                    <div style={{ padding: '0.6rem 0.78rem', borderRadius: '10px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.69rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Dispatch Lead Time
                        </div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 850 }}>
                            {leadTimeDays ? `${leadTimeDays} Days` : 'Ready / On Order'}
                        </div>
                    </div>

                    <div style={{ padding: '0.6rem 0.78rem', borderRadius: '10px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.69rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Supply Coverage
                        </div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 850 }}>
                            {getCoverageLabel(serviceCoverage)}
                            {supplyCapacity ? ` · ${supplyCapacity}` : ''}
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Interactive Inquiry, Negotiation & Sample Panel */}
            {!isOwner && (
                <div
                    className="card"
                    style={{
                        padding: '1.2rem',
                        borderRadius: '16px',
                        border: '1.5px solid rgba(5, 150, 105, 0.3)',
                    }}
                >
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 900, margin: '0 0 0.75rem' }}>
                        🤝 Direct Business Negotiation &amp; Inquiry Room
                    </h2>

                    {/* 3 Action Tabs */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.95rem' }}>
                        {[
                            { id: 'COUNTER_OFFER', label: '🤝 Send Counter-Offer' },
                            { id: 'GENERAL_ASK', label: '💬 Ask Question / Specs' },
                            { id: 'SAMPLE_OR_RFQ', label: '🧪 Sample / Invite to RFQ' },
                        ].map(t => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                    setTab(t.id as any)
                                    setFeedback(null)
                                }}
                                style={{
                                    padding: '0.45rem 0.85rem',
                                    borderRadius: '10px',
                                    fontSize: '0.78rem',
                                    fontWeight: 850,
                                    cursor: 'pointer',
                                    border:
                                        tab === t.id
                                            ? '1.5px solid #059669'
                                            : '1px solid hsl(var(--border))',
                                    background:
                                        tab === t.id ? 'rgba(16, 185, 129, 0.13)' : 'hsl(var(--bg-surface))',
                                    color: tab === t.id ? '#047857' : 'hsl(var(--text-primary))',
                                }}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {feedback && (
                        <div
                            style={{
                                marginBottom: '0.8rem',
                                padding: '0.7rem 0.9rem',
                                borderRadius: '10px',
                                fontSize: '0.82rem',
                                fontWeight: 800,
                                background: feedback.type === 'ok' ? 'rgba(16, 185, 129, 0.13)' : 'rgba(239, 68, 68, 0.13)',
                                color: feedback.type === 'ok' ? '#047857' : '#dc2626',
                            }}
                        >
                            {feedback.text}
                        </div>
                    )}

                    {!isLoggedIn ? (
                        <div
                            style={{
                                padding: '1.1rem',
                                borderRadius: '12px',
                                background: 'hsl(var(--bg-surface))',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.75rem',
                            }}
                        >
                            <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                                Sign in to negotiate bulk pricing, ask questions, or request a sample from {companyName || 'this seller'}.
                            </span>
                            <Link href="/auth/login" className="btn btn-primary btn-sm" style={{ fontWeight: 850, background: '#059669' }}>
                                Sign In to Negotiate &rarr;
                            </Link>
                        </div>
                    ) : tab === 'COUNTER_OFFER' ? (
                        <form onSubmit={e => handleInquirySubmit(e, 'COUNTER_OFFER')} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '0.7rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 800, marginBottom: '0.22rem' }}>
                                        Target Offer Price ({currencyCode}) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="0.01"
                                        step="any"
                                        value={offerPrice}
                                        onChange={e => setOfferPrice(e.target.value)}
                                        placeholder="Target rate"
                                        className="mai-input"
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 800, marginBottom: '0.22rem' }}>
                                        Order Quantity
                                    </label>
                                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                                        <input
                                            type="number"
                                            min="1"
                                            step="any"
                                            value={offerQuantity}
                                            onChange={e => setOfferQuantity(e.target.value)}
                                            className="mai-input"
                                            style={{ flex: 1 }}
                                        />
                                        <select
                                            value={offerUnit}
                                            onChange={e => setOfferUnit(e.target.value)}
                                            className="mai-select"
                                            style={{ width: '90px', padding: '0.4rem' }}
                                        >
                                            {QUANTITY_UNITS.map(u => (
                                                <option key={u} value={u}>{u}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 800, marginBottom: '0.22rem' }}>
                                        Required Delivery (Days)
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={offerDeliveryDays}
                                        onChange={e => setOfferDeliveryDays(e.target.value)}
                                        className="mai-input"
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 800, marginBottom: '0.22rem' }}>
                                        Proposed Payment Terms
                                    </label>
                                    <select
                                        value={offerPaymentTerms}
                                        onChange={e => setOfferPaymentTerms(e.target.value)}
                                        className="mai-select"
                                    >
                                        {PAYMENT_TERMS_PRESETS.map(pt => (
                                            <option key={pt} value={pt}>{pt}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <textarea
                                rows={2}
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                placeholder={`Optional specs or customization notes for "${adTitle}"...`}
                                className="mai-input"
                            />

                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn btn-primary"
                                style={{
                                    alignSelf: 'flex-start',
                                    fontWeight: 850,
                                    borderRadius: '11px',
                                    padding: '0.68rem 1.35rem',
                                    background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                                }}
                            >
                                {submitting ? '⏳ Sending Offer...' : '🤝 Send Structured Counter-Offer'}
                            </button>
                        </form>
                    ) : tab === 'GENERAL_ASK' ? (
                        <form onSubmit={e => handleInquirySubmit(e, 'GENERAL_ASK')} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <textarea
                                required
                                rows={3}
                                minLength={5}
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                placeholder="Ask about custom printing/sizing, bulk slab rates, GST billing, certifications, or dispatch city..."
                                className="mai-input"
                            />
                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn btn-primary"
                                style={{ alignSelf: 'flex-start', fontWeight: 850, borderRadius: '11px', padding: '0.68rem 1.35rem' }}
                            >
                                {submitting ? '⏳ Sending...' : '💬 Send Direct Business Inquiry'}
                            </button>
                        </form>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {allowSampleRequest && (
                                <form onSubmit={e => handleInquirySubmit(e, 'SAMPLE_REQUEST')} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                    <div style={{ fontSize: '0.84rem', fontWeight: 850 }}>
                                        🧪 Option A: Request Trial Sample / Prototype
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <input
                                            type="number"
                                            min="1"
                                            value={offerQuantity}
                                            onChange={e => setOfferQuantity(e.target.value)}
                                            placeholder="Sample Qty"
                                            className="mai-input"
                                            style={{ width: '130px' }}
                                        />
                                        <input
                                            type="text"
                                            value={message}
                                            onChange={e => setMessage(e.target.value)}
                                            placeholder="Delivery PIN code / city & sample specs..."
                                            className="mai-input"
                                            style={{ flex: 1, minWidth: '210px' }}
                                        />
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="btn btn-secondary"
                                            style={{ fontWeight: 850, borderColor: '#059669', color: '#047857' }}
                                        >
                                            Request Sample
                                        </button>
                                    </div>
                                </form>
                            )}

                            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid hsl(var(--border))' }}>
                                <div style={{ fontSize: '0.84rem', fontWeight: 850, marginBottom: '0.45rem' }}>
                                    📩 Option B: Invite Seller to Bid on Your Active Requirement (RFQ)
                                </div>
                                {buyerActiveRfqs.length === 0 ? (
                                    <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                                        You don&apos;t have an active Buyer Requirement yet.{' '}
                                        <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" style={{ color: '#1d4ed8', fontWeight: 850 }}>
                                            Post a Buyer Requirement &rarr;
                                        </Link>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <select
                                            value={selectedRfqId}
                                            onChange={e => setSelectedRfqId(e.target.value)}
                                            className="mai-select"
                                            style={{ flex: 1, minWidth: '220px' }}
                                        >
                                            {buyerActiveRfqs.map(r => (
                                                <option key={r.id} value={r.id}>
                                                    🎯 {r.title} {r.quantity ? `(${r.quantity} ${r.unit || 'Units'})` : ''}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={handleInviteToRfq}
                                            className="btn btn-primary btn-sm"
                                            style={{ fontWeight: 850 }}
                                        >
                                            📩 Invite to Bid
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
