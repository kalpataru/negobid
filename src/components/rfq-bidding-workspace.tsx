'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
    awardBidDeal,
    rejectOrWithdrawBid,
    shortlistBidAndUnlockChat,
    submitOrUpdateBid,
} from '@/app/actions/bidding'
import {
    formatBudgetRange,
    formatDealMoney,
    isValidIndianGstin,
    maskGstinForPublic,
    PAYMENT_TERMS_PRESETS,
} from '@/lib/negobid-meta'

export interface RfqBidItem {
    id: string
    sellerId: string
    unitPrice: number
    totalPrice?: number | null
    currencyCode: string
    moq?: number | null
    deliveryDays: number
    gstIncluded: boolean
    gstPercent?: number | null
    paymentTerms?: string | null
    sampleAvailable: boolean
    proposalNote: string
    status: string
    contactUnlocked: boolean
    conversationId?: string | null
    createdAt: string | Date
    seller?: {
        id: string
        name?: string | null
        companyName?: string | null
        gstin?: string | null
        gstVerified?: boolean | null
        phone?: string | null
    } | null
}

interface RfqBiddingWorkspaceProps {
    adId: string
    adSlug?: string | null
    adTitle: string
    currencyCode: string
    quantity?: number | null
    unit?: string | null
    budgetMin?: number | null
    budgetMax?: number | null
    fallbackPrice?: number | null
    deliveryTimeline?: string | null
    deadline?: string | Date | null
    rfqPrivacyMode?: string | null
    requireGstSeller?: boolean
    awardedBidId?: string | null
    isOwner: boolean
    isLoggedIn: boolean
    currentUserId?: string | null
    currentUserGstin?: string | null
    bids: RfqBidItem[]
}

export default function RfqBiddingWorkspace({
    adId,
    adTitle,
    currencyCode,
    quantity,
    unit,
    budgetMin,
    budgetMax,
    fallbackPrice,
    deliveryTimeline,
    deadline,
    rfqPrivacyMode = 'MASKED',
    requireGstSeller = false,
    awardedBidId,
    isOwner,
    isLoggedIn,
    currentUserId,
    currentUserGstin,
    bids,
}: RfqBiddingWorkspaceProps) {
    const router = useRouter()
    const myExistingBid = useMemo(
        () => (currentUserId ? bids.find(b => b.sellerId === currentUserId) || null : null),
        [bids, currentUserId]
    )

    const [sortBy, setSortBy] = useState<'unitPrice' | 'deliveryDays' | 'createdAt'>('unitPrice')
    const [busyBidId, setBusyBidId] = useState<string | null>(null)
    const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

    // Seller Bid Form state
    const [unitPrice, setUnitPrice] = useState(myExistingBid ? String(myExistingBid.unitPrice) : '')
    const [moq, setMoq] = useState(myExistingBid?.moq ? String(myExistingBid.moq) : quantity ? String(quantity) : '')
    const [deliveryDays, setDeliveryDays] = useState(
        myExistingBid ? String(myExistingBid.deliveryDays) : '7'
    )
    const [gstIncluded, setGstIncluded] = useState(myExistingBid ? myExistingBid.gstIncluded : true)
    const [gstPercent, setGstPercent] = useState(
        myExistingBid?.gstPercent !== null && myExistingBid?.gstPercent !== undefined
            ? String(myExistingBid.gstPercent)
            : '18'
    )
    const [paymentTerms, setPaymentTerms] = useState(
        myExistingBid?.paymentTerms || PAYMENT_TERMS_PRESETS[1]
    )
    const [sampleAvailable, setSampleAvailable] = useState(
        myExistingBid ? myExistingBid.sampleAvailable : false
    )
    const [sellerGstin, setSellerGstin] = useState(currentUserGstin || '')
    const [proposalNote, setProposalNote] = useState(myExistingBid?.proposalNote || '')
    const [submittingBid, setSubmittingBid] = useState(false)

    const activeBids = useMemo(
        () => bids.filter(b => b.status !== 'WITHDRAWN' && b.status !== 'REJECTED'),
        [bids]
    )

    const sortedBids = useMemo(() => {
        return [...activeBids].sort((a, b) => {
            if (a.status === 'ACCEPTED') return -1
            if (b.status === 'ACCEPTED') return 1
            if (sortBy === 'unitPrice') return a.unitPrice - b.unitPrice
            if (sortBy === 'deliveryDays') return a.deliveryDays - b.deliveryDays
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })
    }, [activeBids, sortBy])

    const lowestUnitPrice = useMemo(
        () => (activeBids.length > 0 ? Math.min(...activeBids.map(b => b.unitPrice)) : null),
        [activeBids]
    )
    const fastestDelivery = useMemo(
        () => (activeBids.length > 0 ? Math.min(...activeBids.map(b => b.deliveryDays)) : null),
        [activeBids]
    )

    const computedTotalPreview = useMemo(() => {
        const up = parseFloat(unitPrice)
        if (!up || isNaN(up) || up <= 0) return null
        if (quantity && quantity > 0) return Number((up * quantity).toFixed(2))
        return up
    }, [unitPrice, quantity])

    const handleBidSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!isLoggedIn) {
            router.push('/auth/login')
            return
        }
        setSubmittingBid(true)
        setActionMessage(null)
        const res = await submitOrUpdateBid({
            adId,
            unitPrice: parseFloat(unitPrice) || 0,
            totalPrice: computedTotalPreview,
            currencyCode,
            moq: moq ? parseFloat(moq) : null,
            deliveryDays: parseInt(deliveryDays, 10) || 7,
            gstIncluded,
            gstPercent: parseFloat(gstPercent) || 18,
            paymentTerms,
            sampleAvailable,
            proposalNote,
            sellerGstin,
        })
        setSubmittingBid(false)
        if (res?.error) {
            setActionMessage({ type: 'err', text: res.error })
            return
        }
        setActionMessage({
            type: 'ok',
            text: res?.updated
                ? '✅ Your bid has been updated cleanly.'
                : '🎯 Bid submitted! Buyer will review your quote in the comparison matrix.',
        })
        router.refresh()
    }

    const handleShortlist = async (bidId: string) => {
        setBusyBidId(bidId)
        setActionMessage(null)
        const res = await shortlistBidAndUnlockChat(bidId)
        setBusyBidId(null)
        if (res?.error) {
            setActionMessage({ type: 'err', text: res.error })
            return
        }
        if (res?.conversationId) {
            router.push(`/dashboard/messages?id=${res.conversationId}`)
        } else {
            router.refresh()
        }
    }

    const handleAward = async (bidId: string) => {
        setBusyBidId(bidId)
        setActionMessage(null)
        const res = await awardBidDeal(bidId)
        setBusyBidId(null)
        if (res?.error) {
            setActionMessage({ type: 'err', text: res.error })
            return
        }
        if (res?.dealUrl) {
            router.push(res.dealUrl)
        } else {
            router.refresh()
        }
    }

    const handleRejectOrWithdraw = async (bidId: string, action: 'REJECT' | 'WITHDRAW') => {
        setBusyBidId(bidId)
        setActionMessage(null)
        const res = await rejectOrWithdrawBid(bidId, action)
        setBusyBidId(null)
        if (res?.error) {
            setActionMessage({ type: 'err', text: res.error })
            return
        }
        setActionMessage({
            type: 'ok',
            text: action === 'REJECT' ? 'Bid declined.' : 'Your bid has been withdrawn.',
        })
        router.refresh()
    }

    const deadlineStr = deadline
        ? new Date(deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : null

    return (
        <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* 1. Structured RFQ Specification Card */}
            <div
                style={{
                    padding: '1.15rem 1.25rem',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, hsl(var(--bg-surface)) 100%)',
                    border: '1.5px solid rgba(37, 99, 235, 0.28)',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.85rem',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span
                            style={{
                                fontSize: '0.73rem',
                                fontWeight: 900,
                                padding: '0.24rem 0.68rem',
                                borderRadius: '999px',
                                background: '#1d4ed8',
                                color: '#fff',
                            }}
                        >
                            🎯 BUYER REQUIREMENT (RFQ)
                        </span>
                        {awardedBidId ? (
                            <span
                                style={{
                                    fontSize: '0.73rem',
                                    fontWeight: 900,
                                    padding: '0.24rem 0.68rem',
                                    borderRadius: '999px',
                                    background: '#059669',
                                    color: '#fff',
                                }}
                            >
                                🏆 DEAL AWARDED
                            </span>
                        ) : (
                            <span
                                style={{
                                    fontSize: '0.73rem',
                                    fontWeight: 850,
                                    padding: '0.22rem 0.62rem',
                                    borderRadius: '999px',
                                    background: 'rgba(16, 185, 129, 0.14)',
                                    color: '#047857',
                                }}
                            >
                                ● Accepting Seller Bids ({activeBids.length} {activeBids.length === 1 ? 'Bid' : 'Bids'})
                            </span>
                        )}
                    </div>

                    {rfqPrivacyMode !== 'OPEN' && (
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#1e40af' }}>
                            🔒 Buyer Phone Masked (Zero Spam Protection)
                        </span>
                    )}
                </div>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: '0.75rem',
                    }}
                >
                    <div style={{ padding: '0.65rem 0.8rem', borderRadius: '11px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Required Quantity
                        </div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                            {quantity ? `${quantity.toLocaleString('en-IN')} ${unit || 'Units'}` : 'As per Specs'}
                        </div>
                    </div>

                    <div style={{ padding: '0.65rem 0.8rem', borderRadius: '11px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Target Budget
                        </div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#1d4ed8' }}>
                            {formatBudgetRange(budgetMin, budgetMax, fallbackPrice, currencyCode)}
                        </div>
                    </div>

                    <div style={{ padding: '0.65rem 0.8rem', borderRadius: '11px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Delivery Timeline
                        </div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 850 }}>
                            {deliveryTimeline || 'Flexible'}
                        </div>
                    </div>

                    <div style={{ padding: '0.65rem 0.8rem', borderRadius: '11px', background: 'hsl(var(--bg-card))' }}>
                        <div style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', fontWeight: 700 }}>
                            Seller Eligibility
                        </div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 850 }}>
                            {requireGstSeller ? '✅ GSTIN Mandatory' : 'Open to All Sellers'}
                            {deadlineStr ? ` · Ends ${deadlineStr}` : ''}
                        </div>
                    </div>
                </div>
            </div>

            {actionMessage && (
                <div
                    style={{
                        padding: '0.8rem 1rem',
                        borderRadius: '12px',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        background: actionMessage.type === 'ok' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.13)',
                        color: actionMessage.type === 'ok' ? '#047857' : '#dc2626',
                        border: `1px solid ${actionMessage.type === 'ok' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                    }}
                >
                    {actionMessage.text}
                </div>
            )}

            {/* 2. BUYER VIEW: Side-by-Side Bid Comparison Matrix */}
            {isOwner && (
                <div
                    className="card"
                    style={{
                        padding: '1.25rem',
                        borderRadius: '16px',
                        border: '1.5px solid hsl(var(--border))',
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.75rem',
                            marginBottom: '1rem',
                        }}
                    >
                        <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                                📊 Side-by-Side Seller Bid Comparison ({sortedBids.length})
                            </h2>
                            <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: 'hsl(var(--text-secondary))' }}>
                                Your phone number stays hidden until you click <strong>Shortlist &amp; Negotiate</strong> or <strong>Award Deal</strong>.
                            </p>
                        </div>

                        {sortedBids.length > 1 && (
                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.74rem', fontWeight: 800 }}>Sort:</span>
                                {[
                                    { key: 'unitPrice', label: '💰 Lowest Price' },
                                    { key: 'deliveryDays', label: '⚡ Fastest Delivery' },
                                    { key: 'createdAt', label: '🕒 Latest' },
                                ].map(opt => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setSortBy(opt.key as any)}
                                        style={{
                                            padding: '0.3rem 0.62rem',
                                            borderRadius: '8px',
                                            fontSize: '0.73rem',
                                            fontWeight: 800,
                                            cursor: 'pointer',
                                            border:
                                                sortBy === opt.key
                                                    ? '1.5px solid #1d4ed8'
                                                    : '1px solid hsl(var(--border))',
                                            background:
                                                sortBy === opt.key ? 'rgba(37, 99, 235, 0.11)' : 'hsl(var(--bg-surface))',
                                            color: sortBy === opt.key ? '#1d4ed8' : 'hsl(var(--text-primary))',
                                        }}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {sortedBids.length === 0 ? (
                        <div
                            style={{
                                padding: '2rem 1rem',
                                textAlign: 'center',
                                borderRadius: '12px',
                                background: 'hsl(var(--bg-surface))',
                            }}
                        >
                            <div style={{ fontSize: '1.8rem', marginBottom: '0.35rem' }}>⏳</div>
                            <div style={{ fontWeight: 850, fontSize: '0.95rem' }}>Waiting for Seller Bids</div>
                            <p style={{ margin: '0.25rem auto 0.85rem', maxWidth: '460px', fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                                Tip: Browse the Verified Businesses Directory and click &ldquo;Invite to Bid&rdquo; on matching manufacturers or agencies for instant quotes!
                            </p>
                            <Link href="/businesses" className="btn btn-secondary btn-sm" style={{ fontWeight: 800 }}>
                                🏢 Invite Verified Sellers &rarr;
                            </Link>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            {sortedBids.map(bid => {
                                const isLowest = lowestUnitPrice !== null && bid.unitPrice === lowestUnitPrice
                                const isFastest = fastestDelivery !== null && bid.deliveryDays === fastestDelivery
                                const isAwarded = bid.status === 'ACCEPTED' || awardedBidId === bid.id
                                const isShortlisted = bid.status === 'SHORTLISTED'

                                return (
                                    <div
                                        key={bid.id}
                                        style={{
                                            padding: '1rem 1.1rem',
                                            borderRadius: '14px',
                                            border: isAwarded
                                                ? '2px solid #059669'
                                                : isShortlisted
                                                  ? '1.5px solid #2563eb'
                                                  : '1px solid hsl(var(--border))',
                                            background: isAwarded
                                                ? 'rgba(16, 185, 129, 0.07)'
                                                : 'hsl(var(--bg-surface) / 0.55)',
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexWrap: 'wrap',
                                                justifyContent: 'space-between',
                                                gap: '0.75rem',
                                                marginBottom: '0.65rem',
                                            }}
                                        >
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                                    <strong style={{ fontSize: '0.96rem' }}>
                                                        {bid.seller?.companyName || bid.seller?.name || 'Verified Seller'}
                                                    </strong>
                                                    {(bid.seller?.gstin || bid.seller?.gstVerified) && (
                                                        <span
                                                            style={{
                                                                fontSize: '0.68rem',
                                                                fontWeight: 850,
                                                                padding: '0.14rem 0.5rem',
                                                                borderRadius: '999px',
                                                                background: 'rgba(16, 185, 129, 0.14)',
                                                                color: '#047857',
                                                            }}
                                                        >
                                                            ✓ GST {maskGstinForPublic(bid.seller?.gstin) || 'Verified'}
                                                        </span>
                                                    )}
                                                    {isLowest && (
                                                        <span style={{ fontSize: '0.68rem', fontWeight: 850, padding: '0.14rem 0.5rem', borderRadius: '999px', background: 'rgba(37, 99, 235, 0.14)', color: '#1d4ed8' }}>
                                                            💰 Lowest Price
                                                        </span>
                                                    )}
                                                    {isFastest && (
                                                        <span style={{ fontSize: '0.68rem', fontWeight: 850, padding: '0.14rem 0.5rem', borderRadius: '999px', background: 'rgba(234, 88, 12, 0.14)', color: '#c2410c' }}>
                                                            ⚡ Fastest Delivery
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{ fontSize: '0.76rem', color: 'hsl(var(--text-secondary))', marginTop: '0.2rem' }}>
                                                    Terms: <strong>{bid.paymentTerms || 'Standard'}</strong>
                                                    {bid.sampleAvailable ? ' · 🧪 Sample Available' : ''}
                                                    {bid.moq ? ` · MOQ: ${bid.moq}` : ''}
                                                </div>
                                            </div>

                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#1d4ed8' }}>
                                                    {formatDealMoney(bid.unitPrice, bid.currencyCode)}
                                                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'hsl(var(--text-secondary))' }}>
                                                        {' '}/ {unit ? unit.replace(/s$/i, '') : 'unit'}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'hsl(var(--text-secondary))' }}>
                                                    {bid.totalPrice && bid.totalPrice !== bid.unitPrice
                                                        ? `Total: ${formatDealMoney(bid.totalPrice, bid.currencyCode)} · `
                                                        : ''}
                                                    {bid.gstIncluded ? `Incl. ${bid.gstPercent ?? 18}% GST` : `+ ${bid.gstPercent ?? 18}% GST`} ·{' '}
                                                    <strong>{bid.deliveryDays} Days</strong>
                                                </div>
                                            </div>
                                        </div>

                                        <p
                                            style={{
                                                margin: '0 0 0.8rem',
                                                padding: '0.6rem 0.75rem',
                                                borderRadius: '9px',
                                                background: 'hsl(var(--bg-card))',
                                                fontSize: '0.83rem',
                                                lineHeight: 1.5,
                                            }}
                                        >
                                            {bid.proposalNote}
                                        </p>

                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                                            {isAwarded ? (
                                                <>
                                                    <Link
                                                        href={`/dashboard/deals/${bid.id}`}
                                                        className="btn btn-primary btn-sm"
                                                        style={{ background: '#059669', fontWeight: 850 }}
                                                    >
                                                        📄 View / Print Deal PO
                                                    </Link>
                                                    {bid.conversationId && (
                                                        <Link
                                                            href={`/dashboard/messages?id=${bid.conversationId}`}
                                                            className="btn btn-secondary btn-sm"
                                                            style={{ fontWeight: 800 }}
                                                        >
                                                            💬 Open Deal Room
                                                        </Link>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        disabled={busyBidId === bid.id}
                                                        onClick={() => handleShortlist(bid.id)}
                                                        className="btn btn-primary btn-sm"
                                                        style={{ fontWeight: 850 }}
                                                    >
                                                        {isShortlisted
                                                            ? '💬 Open Unlocked Chat'
                                                            : '🔓 Shortlist & Unlock Chat'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busyBidId === bid.id || Boolean(awardedBidId)}
                                                        onClick={() => handleAward(bid.id)}
                                                        className="btn btn-secondary btn-sm"
                                                        style={{
                                                            fontWeight: 850,
                                                            borderColor: '#059669',
                                                            color: '#047857',
                                                        }}
                                                    >
                                                        🏆 Award Deal &amp; Generate PO
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busyBidId === bid.id}
                                                        onClick={() => handleRejectOrWithdraw(bid.id, 'REJECT')}
                                                        style={{
                                                            marginLeft: 'auto',
                                                            background: 'transparent',
                                                            border: '1px solid hsl(var(--border))',
                                                            borderRadius: '8px',
                                                            padding: '0.35rem 0.7rem',
                                                            fontSize: '0.75rem',
                                                            fontWeight: 750,
                                                            color: 'hsl(var(--danger))',
                                                            cursor: 'pointer',
                                                        }}
                                                    >
                                                        Decline
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* 3. SELLER VIEW: Submit or Update Structured Bid */}
            {!isOwner && (
                <div
                    className="card"
                    style={{
                        padding: '1.25rem',
                        borderRadius: '16px',
                        border: '1.5px solid rgba(37, 99, 235, 0.35)',
                    }}
                >
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.85rem' }}>
                        <div>
                            <h2 style={{ fontSize: '1.12rem', fontWeight: 900, margin: 0 }}>
                                {myExistingBid ? '🔨 Your Submitted Seller Bid' : `🔨 Submit Competitive Bid on "${adTitle}"`}
                            </h2>
                            <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: 'hsl(var(--text-secondary))' }}>
                                Your commercial quote is private between you and the buyer—competitors cannot read your pricing or notes.
                            </p>
                        </div>

                        {myExistingBid && (
                            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                <span
                                    style={{
                                        fontSize: '0.73rem',
                                        fontWeight: 900,
                                        padding: '0.26rem 0.68rem',
                                        borderRadius: '999px',
                                        background:
                                            myExistingBid.status === 'ACCEPTED'
                                                ? '#059669'
                                                : myExistingBid.status === 'SHORTLISTED'
                                                  ? '#1d4ed8'
                                                  : 'hsl(var(--bg-surface))',
                                        color:
                                            myExistingBid.status === 'ACCEPTED' || myExistingBid.status === 'SHORTLISTED'
                                                ? '#fff'
                                                : 'hsl(var(--text-primary))',
                                    }}
                                >
                                    Status: {myExistingBid.status}
                                </span>
                                {myExistingBid.conversationId && (
                                    <Link
                                        href={`/dashboard/messages?id=${myExistingBid.conversationId}`}
                                        className="btn btn-primary btn-sm"
                                        style={{ fontWeight: 850 }}
                                    >
                                        💬 Open Buyer Chat
                                    </Link>
                                )}
                                {myExistingBid.status === 'ACCEPTED' && (
                                    <Link
                                        href={`/dashboard/deals/${myExistingBid.id}`}
                                        className="btn btn-secondary btn-sm"
                                        style={{ fontWeight: 850, borderColor: '#059669', color: '#047857' }}
                                    >
                                        📄 View Proforma PO
                                    </Link>
                                )}
                            </div>
                        )}
                    </div>

                    {!isLoggedIn ? (
                        <div
                            style={{
                                padding: '1.25rem',
                                borderRadius: '12px',
                                background: 'hsl(var(--bg-surface))',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.85rem',
                            }}
                        >
                            <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                                Sign in to your free Seller Account to place a structured bid on this Buyer Requirement.
                            </div>
                            <Link href="/auth/login" className="btn btn-primary btn-sm" style={{ fontWeight: 850 }}>
                                Sign In to Submit Bid &rarr;
                            </Link>
                        </div>
                    ) : awardedBidId && myExistingBid?.id !== awardedBidId ? (
                        <div style={{ padding: '1rem', borderRadius: '12px', background: 'hsl(var(--bg-surface))', fontSize: '0.86rem', fontWeight: 750 }}>
                            🏆 This requirement has already been awarded to a winning bidder.{' '}
                            <Link href="/requirements" style={{ color: '#1d4ed8', fontWeight: 850 }}>
                                Browse other open Buyer RFQs &rarr;
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={handleBidSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                                    gap: '0.75rem',
                                }}
                            >
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                        Unit Bid Price ({currencyCode}) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="0.01"
                                        step="any"
                                        value={unitPrice}
                                        onChange={e => setUnitPrice(e.target.value)}
                                        placeholder="e.g. 42"
                                        className="mai-input"
                                    />
                                    {computedTotalPreview && quantity && quantity > 1 && (
                                        <div style={{ fontSize: '0.69rem', fontWeight: 800, color: '#1d4ed8', marginTop: '0.18rem' }}>
                                            Est. Total ({quantity} {unit || 'Units'}): {formatDealMoney(computedTotalPreview, currencyCode)}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                        Delivery / Completion (Days) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        value={deliveryDays}
                                        onChange={e => setDeliveryDays(e.target.value)}
                                        placeholder="e.g. 7"
                                        className="mai-input"
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                        Your MOQ ({unit || 'Units'})
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="any"
                                        value={moq}
                                        onChange={e => setMoq(e.target.value)}
                                        placeholder="Optional"
                                        className="mai-input"
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                        Payment Terms
                                    </label>
                                    <select
                                        value={paymentTerms}
                                        onChange={e => setPaymentTerms(e.target.value)}
                                        className="mai-select"
                                    >
                                        {PAYMENT_TERMS_PRESETS.map(pt => (
                                            <option key={pt} value={pt}>{pt}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                                    gap: '0.75rem',
                                    alignItems: 'center',
                                }}
                            >
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            checked={gstIncluded}
                                            onChange={e => setGstIncluded(e.target.checked)}
                                        />
                                        <span>Price Includes GST %:</span>
                                    </label>
                                    <select
                                        value={gstPercent}
                                        onChange={e => setGstPercent(e.target.value)}
                                        className="mai-select"
                                        style={{ width: '78px', padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                                    >
                                        {['0', '5', '12', '18', '28'].map(g => (
                                            <option key={g} value={g}>{g}%</option>
                                        ))}
                                    </select>
                                </div>

                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        checked={sampleAvailable}
                                        onChange={e => setSampleAvailable(e.target.checked)}
                                    />
                                    <span>🧪 Sample / Prototype Available</span>
                                </label>

                                {(requireGstSeller || sellerGstin) && (
                                    <div>
                                        <input
                                            type="text"
                                            maxLength={15}
                                            required={requireGstSeller}
                                            value={sellerGstin}
                                            onChange={e => setSellerGstin(e.target.value.toUpperCase())}
                                            placeholder={requireGstSeller ? '15-char GSTIN (Required) *' : 'Your GSTIN (Optional)'}
                                            className="mai-input"
                                            style={{ fontSize: '0.8rem', padding: '0.42rem 0.65rem' }}
                                        />
                                        {sellerGstin && (
                                            <span style={{ fontSize: '0.67rem', fontWeight: 800, color: isValidIndianGstin(sellerGstin) ? '#059669' : '#d97706' }}>
                                                {isValidIndianGstin(sellerGstin) ? '✓ Valid GSTIN' : 'Check 15-char GSTIN'}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                    Commercial Proposal &amp; Specification Notes *
                                </label>
                                <textarea
                                    required
                                    rows={3}
                                    minLength={12}
                                    value={proposalNote}
                                    onChange={e => setProposalNote(e.target.value)}
                                    placeholder="Describe material/service specs, quality certifications, warranty, dispatch city, and why the buyer should shortlist your business..."
                                    className="mai-input"
                                    style={{ width: '100%', resize: 'vertical' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                <button
                                    type="submit"
                                    disabled={submittingBid}
                                    className="btn btn-primary"
                                    style={{ fontWeight: 850, padding: '0.72rem 1.4rem', borderRadius: '11px' }}
                                >
                                    {submittingBid
                                        ? '⏳ Saving Bid...'
                                        : myExistingBid
                                          ? '🔄 Update My Bid'
                                          : '🎯 Submit Official Bid'}
                                </button>

                                {myExistingBid && myExistingBid.status !== 'ACCEPTED' && (
                                    <button
                                        type="button"
                                        disabled={busyBidId === myExistingBid.id}
                                        onClick={() => handleRejectOrWithdraw(myExistingBid.id, 'WITHDRAW')}
                                        className="btn btn-secondary btn-sm"
                                        style={{ color: 'hsl(var(--danger))', fontWeight: 750 }}
                                    >
                                        Withdraw Bid
                                    </button>
                                )}
                            </div>
                        </form>
                    )}

                    {/* Anonymized Bid Activity Strip for Transparency */}
                    {activeBids.length > 0 && (
                        <div
                            style={{
                                marginTop: '1rem',
                                paddingTop: '0.85rem',
                                borderTop: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ fontSize: '0.75rem', fontWeight: 850, color: 'hsl(var(--text-secondary))', marginBottom: '0.45rem' }}>
                                📈 Live Bidding Activity ({activeBids.length} Competing {activeBids.length === 1 ? 'Seller' : 'Sellers'} · Commercial prices hidden for fairness)
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                                {activeBids.slice(0, 6).map((b, i) => (
                                    <span
                                        key={b.id}
                                        style={{
                                            fontSize: '0.71rem',
                                            fontWeight: 750,
                                            padding: '0.22rem 0.6rem',
                                            borderRadius: '999px',
                                            background: 'hsl(var(--bg-surface))',
                                            border: '1px solid hsl(var(--border))',
                                        }}
                                    >
                                        Bidder #{i + 1} · {b.deliveryDays}d delivery
                                        {b.seller?.gstin ? ' · ✓ GST' : ''}
                                        {b.status === 'SHORTLISTED' ? ' · ⭐ Shortlisted' : ''}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
