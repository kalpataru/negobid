import Link from 'next/link'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { formatBudgetRange, formatDealMoney } from '@/lib/negobid-meta'

export const dynamic = 'force-dynamic'

export default async function UserBidsAndRfqCenterPage() {
    const session = await getSession()
    if (!session?.userId) {
        redirect('/auth/login')
    }

    const [user, myRfqs, mySubmittedBids] = await Promise.all([
        prisma.user.findUnique({
            where: { id: session.userId },
            select: { name: true, companyName: true, gstin: true, bidCredits: true, role: true },
        }),
        prisma.ad.findMany({
            where: {
                userId: session.userId,
                listingType: 'BUYER_REQUIREMENT',
                deletedAt: null,
            },
            orderBy: { createdAt: 'desc' },
            include: {
                bids: {
                    where: { status: { notIn: ['WITHDRAWN', 'REJECTED'] } },
                    orderBy: { unitPrice: 'asc' },
                    take: 3,
                },
            },
        }),
        prisma.bid.findMany({
            where: { sellerId: session.userId },
            orderBy: { updatedAt: 'desc' },
            include: {
                ad: {
                    select: {
                        id: true,
                        slug: true,
                        title: true,
                        category: true,
                        quantity: true,
                        unit: true,
                        city: true,
                        state: true,
                        status: true,
                    },
                },
            },
        }),
    ])

    const totalIncomingBids = myRfqs.reduce((acc, r) => acc + (r.bidCount || r.bids.length), 0)
    const wonBidsCount = mySubmittedBids.filter(b => b.status === 'ACCEPTED').length

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            {/* Header */}
            <div
                className="card"
                style={{
                    padding: '1.35rem 1.5rem',
                    borderRadius: '18px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                }}
            >
                <div>
                    <h1 style={{ fontSize: '1.4rem', fontWeight: 900, margin: '0 0 0.25rem' }}>
                        🔨 Bids &amp; RFQ Deal Center
                    </h1>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>
                        Compare incoming seller quotes on your Buyer Requirements and track bids you placed as a Seller.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <Link
                        href="/dashboard/user/post?type=BUYER_REQUIREMENT"
                        className="btn btn-primary btn-sm"
                        style={{ fontWeight: 850, borderRadius: '10px' }}
                    >
                        + Post Buyer RFQ
                    </Link>
                    <Link
                        href="/requirements"
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 800, borderRadius: '10px' }}
                    >
                        🎯 Find RFQs to Bid
                    </Link>
                </div>
            </div>

            {/* KPI Strip */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '0.85rem',
                }}
            >
                <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'hsl(var(--text-muted))' }}>
                        My Posted RFQs
                    </div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#1d4ed8' }}>{myRfqs.length}</div>
                </div>
                <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'hsl(var(--text-muted))' }}>
                        Incoming Seller Bids
                    </div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#059669' }}>{totalIncomingBids}</div>
                </div>
                <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'hsl(var(--text-muted))' }}>
                        Bids Placed by Me
                    </div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 900 }}>{mySubmittedBids.length}</div>
                </div>
                <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'hsl(var(--text-muted))' }}>
                        Deals Won / Bid Credits
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#047857' }}>
                        🏆 {wonBidsCount} Won · ⚡ {user?.bidCredits ?? 25} Credits
                    </div>
                </div>
            </div>

            {/* Section 1: My Posted Buyer Requirements */}
            <div className="card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 900, margin: '0 0 0.85rem' }}>
                    🎯 My Buyer Requirements &amp; Incoming Quotes ({myRfqs.length})
                </h2>

                {myRfqs.length === 0 ? (
                    <div style={{ padding: '1.35rem', borderRadius: '12px', background: 'hsl(var(--bg-surface))', fontSize: '0.86rem' }}>
                        You haven&apos;t posted a Buyer Requirement yet.{' '}
                        <Link href="/dashboard/user/post?type=BUYER_REQUIREMENT" style={{ color: '#1d4ed8', fontWeight: 850 }}>
                            Post your first RFQ &rarr;
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {myRfqs.map(rfq => (
                            <div
                                key={rfq.id}
                                style={{
                                    padding: '0.95rem 1.1rem',
                                    borderRadius: '12px',
                                    border: '1px solid hsl(var(--border))',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '0.75rem',
                                }}
                            >
                                <div>
                                    <div style={{ fontWeight: 850, fontSize: '0.95rem' }}>{rfq.title}</div>
                                    <div style={{ fontSize: '0.77rem', color: 'hsl(var(--text-secondary))', marginTop: '0.18rem' }}>
                                        {rfq.category} · Budget:{' '}
                                        <strong>
                                            {formatBudgetRange(rfq.budgetMin, rfq.budgetMax, rfq.price, rfq.currencyCode)}
                                        </strong>
                                        {rfq.quantity ? ` · Qty: ${rfq.quantity} ${rfq.unit || 'Units'}` : ''}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                                    <span
                                        style={{
                                            fontSize: '0.74rem',
                                            fontWeight: 850,
                                            padding: '0.25rem 0.65rem',
                                            borderRadius: '999px',
                                            background: rfq.awardedBidId
                                                ? 'rgba(16, 185, 129, 0.14)'
                                                : 'rgba(37, 99, 235, 0.12)',
                                            color: rfq.awardedBidId ? '#047857' : '#1d4ed8',
                                        }}
                                    >
                                        {rfq.awardedBidId ? '🏆 Awarded' : `🔨 ${rfq.bidCount} Bids`}
                                    </span>
                                    {rfq.awardedBidId && (
                                        <Link
                                            href={`/dashboard/deals/${rfq.awardedBidId}`}
                                            className="btn btn-secondary btn-sm"
                                            style={{ fontWeight: 850 }}
                                        >
                                            📄 Deal PO
                                        </Link>
                                    )}
                                    <Link
                                        href={`/ads/${rfq.slug || rfq.id}`}
                                        className="btn btn-primary btn-sm"
                                        style={{ fontWeight: 850 }}
                                    >
                                        Compare Bids &rarr;
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Section 2: Bids Submitted by Me as Seller */}
            <div className="card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 900, margin: '0 0 0.85rem' }}>
                    🏢 Seller Bids I Submitted ({mySubmittedBids.length})
                </h2>

                {mySubmittedBids.length === 0 ? (
                    <div style={{ padding: '1.35rem', borderRadius: '12px', background: 'hsl(var(--bg-surface))', fontSize: '0.86rem' }}>
                        You haven&apos;t bid on any Buyer Requirements yet.{' '}
                        <Link href="/requirements" style={{ color: '#059669', fontWeight: 850 }}>
                            Browse live Buyer RFQs &rarr;
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {mySubmittedBids.map(bid => (
                            <div
                                key={bid.id}
                                style={{
                                    padding: '0.95rem 1.1rem',
                                    borderRadius: '12px',
                                    border: '1px solid hsl(var(--border))',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '0.75rem',
                                }}
                            >
                                <div>
                                    <div style={{ fontWeight: 850, fontSize: '0.95rem' }}>{bid.ad.title}</div>
                                    <div style={{ fontSize: '0.77rem', color: 'hsl(var(--text-secondary))', marginTop: '0.18rem' }}>
                                        My Quote: <strong>{formatDealMoney(bid.unitPrice, bid.currencyCode)}/unit</strong>
                                        {bid.totalPrice ? ` (Total: ${formatDealMoney(bid.totalPrice, bid.currencyCode)})` : ''} ·{' '}
                                        Delivery: <strong>{bid.deliveryDays} days</strong>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <span
                                        style={{
                                            fontSize: '0.72rem',
                                            fontWeight: 900,
                                            padding: '0.24rem 0.65rem',
                                            borderRadius: '999px',
                                            background:
                                                bid.status === 'ACCEPTED'
                                                    ? '#059669'
                                                    : bid.status === 'SHORTLISTED'
                                                      ? '#1d4ed8'
                                                      : 'hsl(var(--bg-surface))',
                                            color:
                                                bid.status === 'ACCEPTED' || bid.status === 'SHORTLISTED'
                                                    ? '#fff'
                                                    : 'hsl(var(--text-primary))',
                                        }}
                                    >
                                        {bid.status}
                                    </span>

                                    {bid.conversationId && (
                                        <Link
                                            href={`/dashboard/messages?id=${bid.conversationId}`}
                                            className="btn btn-primary btn-sm"
                                            style={{ fontWeight: 850 }}
                                        >
                                            💬 Buyer Chat
                                        </Link>
                                    )}
                                    {bid.status === 'ACCEPTED' && (
                                        <Link
                                            href={`/dashboard/deals/${bid.id}`}
                                            className="btn btn-secondary btn-sm"
                                            style={{ fontWeight: 850, borderColor: '#059669', color: '#047857' }}
                                        >
                                            📄 Print PO
                                        </Link>
                                    )}
                                    <Link
                                        href={`/ads/${bid.ad.slug || bid.ad.id}`}
                                        className="btn btn-secondary btn-sm"
                                        style={{ fontWeight: 750 }}
                                    >
                                        View RFQ
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
