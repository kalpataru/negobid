import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { formatDealMoney } from '@/lib/negobid-meta'
import PrintPoButton from '@/components/print-po-button'

export const dynamic = 'force-dynamic'

export default async function ProformaDealMemoPage({
    params,
}: {
    params: Promise<{ bidId: string }>
}) {
    const session = await getSession()
    if (!session?.userId) {
        redirect('/auth/login')
    }

    const { bidId } = await params
    const bid = await prisma.bid.findUnique({
        where: { id: bidId },
        include: {
            ad: {
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            companyName: true,
                            email: true,
                            phone: true,
                            gstin: true,
                        },
                    },
                },
            },
            seller: {
                select: {
                    id: true,
                    name: true,
                    companyName: true,
                    email: true,
                    phone: true,
                    gstin: true,
                },
            },
        },
    })

    if (!bid) notFound()

    const isParticipant =
        session.userId === bid.ad.userId ||
        session.userId === bid.sellerId ||
        session.role === 'ADMIN'

    if (!isParticipant) {
        notFound()
    }

    const qty = bid.ad.quantity && bid.ad.quantity > 0 ? bid.ad.quantity : bid.moq || 1
    const unitLabel = bid.ad.unit || 'Units'
    const agreedTotal = bid.totalPrice || Number((bid.unitPrice * qty).toFixed(2))
    const poNumber = `NB-PO-${bid.id.slice(-8).toUpperCase()}`

    return (
        <div className="container" style={{ padding: '2rem 1rem 4rem', maxWidth: '880px' }}>
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    marginBottom: '1.25rem',
                }}
            >
                <Link href="/dashboard/user/bids" style={{ fontSize: '0.85rem', fontWeight: 800, color: 'hsl(var(--primary))', textDecoration: 'none' }}>
                    &larr; Back to Bids &amp; RFQ Center
                </Link>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    {bid.conversationId && (
                        <Link
                            href={`/dashboard/messages?id=${bid.conversationId}`}
                            className="btn btn-secondary"
                            style={{ fontWeight: 800, borderRadius: '11px' }}
                        >
                            💬 Open Deal Chat
                        </Link>
                    )}
                    <PrintPoButton />
                </div>
            </div>

            <div
                className="card"
                style={{
                    padding: 'clamp(1.5rem, 4vw, 2.5rem)',
                    borderRadius: '18px',
                    border: '2px solid hsl(var(--border))',
                }}
            >
                {/* Header */}
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        paddingBottom: '1.25rem',
                        borderBottom: '2px solid hsl(var(--border))',
                        marginBottom: '1.35rem',
                    }}
                >
                    <div>
                        <div style={{ fontSize: '1.45rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
                            <span style={{ color: '#1d4ed8' }}>Nego</span>
                            <span style={{ color: '#059669' }}>Bid</span>{' '}
                            <span style={{ fontSize: '1rem', fontWeight: 800, color: 'hsl(var(--text-secondary))' }}>
                                Proforma Deal Memo / PO
                            </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', marginTop: '0.2rem' }}>
                            Generated via NegoBid.com Structured RFQ Bidding Engine
                        </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.92rem', fontWeight: 900 }}>Ref: {poNumber}</div>
                        <div style={{ fontSize: '0.78rem', color: 'hsl(var(--text-secondary))' }}>
                            Date: {new Date(bid.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <span
                            style={{
                                display: 'inline-block',
                                marginTop: '0.3rem',
                                padding: '0.18rem 0.6rem',
                                borderRadius: '999px',
                                fontSize: '0.72rem',
                                fontWeight: 900,
                                background: bid.status === 'ACCEPTED' ? '#059669' : '#1d4ed8',
                                color: '#fff',
                            }}
                        >
                            {bid.status === 'ACCEPTED' ? '🏆 AWARDED DEAL' : `STATUS: ${bid.status}`}
                        </span>
                    </div>
                </div>

                {/* Buyer & Seller Party Blocks */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                        gap: '1.1rem',
                        marginBottom: '1.5rem',
                    }}
                >
                    <div style={{ padding: '1rem', borderRadius: '12px', background: 'hsl(var(--bg-surface))' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#1d4ed8', marginBottom: '0.35rem' }}>
                            BUYER (PROCURING PARTY)
                        </div>
                        <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
                            {bid.ad.user.companyName || bid.ad.user.name || 'Verified Buyer'}
                        </div>
                        {bid.ad.user.gstin && (
                            <div style={{ fontSize: '0.8rem', fontWeight: 750 }}>GSTIN: {bid.ad.user.gstin}</div>
                        )}
                        <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', marginTop: '0.2rem' }}>
                            Delivery Location: {[bid.ad.city, bid.ad.state].filter(Boolean).join(', ') || bid.ad.location || 'India'}
                        </div>
                        {bid.contactUnlocked && (
                            <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                                Email: {bid.ad.user.email}
                                {bid.ad.user.phone ? ` · Tel: ${bid.ad.user.phone}` : ''}
                            </div>
                        )}
                    </div>

                    <div style={{ padding: '1rem', borderRadius: '12px', background: 'hsl(var(--bg-surface))' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#047857', marginBottom: '0.35rem' }}>
                            AWARDED SELLER / SUPPLIER
                        </div>
                        <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
                            {bid.seller.companyName || bid.seller.name || 'Verified Seller'}
                        </div>
                        {bid.seller.gstin && (
                            <div style={{ fontSize: '0.8rem', fontWeight: 750 }}>GSTIN: {bid.seller.gstin}</div>
                        )}
                        {bid.contactUnlocked && (
                            <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                                Email: {bid.seller.email}
                                {bid.seller.phone ? ` · Tel: ${bid.seller.phone}` : ''}
                            </div>
                        )}
                    </div>
                </div>

                {/* Line Item Commercial Summary */}
                <div style={{ overflowX: 'auto', marginBottom: '1.35rem' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid hsl(var(--border))', textAlign: 'left' }}>
                                <th style={{ padding: '0.65rem 0.5rem' }}>Requirement / Item Description</th>
                                <th style={{ padding: '0.65rem 0.5rem' }}>Qty</th>
                                <th style={{ padding: '0.65rem 0.5rem' }}>Unit Rate</th>
                                <th style={{ padding: '0.65rem 0.5rem' }}>GST</th>
                                <th style={{ padding: '0.65rem 0.5rem', textAlign: 'right' }}>Agreed Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                                <td style={{ padding: '0.85rem 0.5rem' }}>
                                    <div style={{ fontWeight: 850 }}>{bid.ad.title}</div>
                                    <div style={{ fontSize: '0.76rem', color: 'hsl(var(--text-secondary))', marginTop: '0.2rem' }}>
                                        Category: {bid.ad.category}
                                    </div>
                                </td>
                                <td style={{ padding: '0.85rem 0.5rem', fontWeight: 750 }}>
                                    {qty.toLocaleString('en-IN')} {unitLabel}
                                </td>
                                <td style={{ padding: '0.85rem 0.5rem', fontWeight: 750 }}>
                                    {formatDealMoney(bid.unitPrice, bid.currencyCode)}
                                </td>
                                <td style={{ padding: '0.85rem 0.5rem' }}>
                                    {bid.gstIncluded
                                        ? `Incl. (${bid.gstPercent ?? 18}%)`
                                        : `+ ${bid.gstPercent ?? 18}%`}
                                </td>
                                <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right', fontWeight: 900, fontSize: '1rem', color: '#047857' }}>
                                    {formatDealMoney(agreedTotal, bid.currencyCode)}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Commercial Terms */}
                <div
                    style={{
                        padding: '1rem',
                        borderRadius: '12px',
                        background: 'hsl(var(--bg-surface))',
                        fontSize: '0.84rem',
                        lineHeight: 1.65,
                    }}
                >
                    <div><strong>Agreed Delivery Timeline:</strong> Within {bid.deliveryDays} Days</div>
                    <div><strong>Payment Terms:</strong> {bid.paymentTerms || 'As mutually agreed'}</div>
                    <div><strong>Sample Commitment:</strong> {bid.sampleAvailable ? 'Sample / Prototype Available' : 'Direct Production / Standard'}</div>
                    <div style={{ marginTop: '0.4rem' }}>
                        <strong>Seller Proposal Notes:</strong> {bid.proposalNote}
                    </div>
                </div>
            </div>
        </div>
    )
}
