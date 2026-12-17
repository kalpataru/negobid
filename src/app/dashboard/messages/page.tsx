import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import ChatArea from '@/components/chat-area'

export const dynamic = 'force-dynamic'

// Handle starting a deal-scoped conversation (called via ?create=<recipientId>&adId=<adId>)
async function handleStartConversation(recipientId: string, currentUserId: string, adId?: string) {
    let conversationId: string | null = null

    try {
        const existing = await prisma.conversation.findFirst({
            where: {
                ...(adId ? { adId } : {}),
                AND: [
                    { participants: { some: { id: currentUserId } } },
                    { participants: { some: { id: recipientId } } }
                ]
            }
        })

        if (existing) {
            conversationId = existing.id
        } else {
            const conv = await prisma.conversation.create({
                data: {
                    contextType: adId ? 'BUSINESS_INQUIRY' : 'DIRECT',
                    adId: adId || null,
                    dealStatus: 'NEGOTIATING',
                    participants: {
                        connect: [{ id: currentUserId }, { id: recipientId }]
                    }
                }
            })
            conversationId = conv.id
        }
    } catch (err) {
        console.error('Error starting conversation:', err)
    }

    if (conversationId) {
        redirect(`/dashboard/messages?id=${conversationId}`)
    }
}

export default async function MessagesPage({
    searchParams,
}: {
    searchParams: Promise<{ id?: string; create?: string; adId?: string }>
}) {
    let session = null
    try {
        session = await getSession()
    } catch (e) {
        // Silent
    }
    if (!session) redirect('/auth/login')

    const { id, create, adId } = await searchParams

    // Handle conversation creation — redirect() inside stops execution here
    if (create) {
        await handleStartConversation(create, session.userId, adId)
    }

    let conversations: any[] = []
    let activeConversation: any = null

    try {
        const [convList, activeConv] = await Promise.all([
            prisma.conversation.findMany({
                where: {
                    participants: { some: { id: session.userId } },
                },
                include: {
                    participants: {
                        where: { id: { not: session.userId } },
                        select: { id: true, name: true, companyName: true },
                    },
                    ad: {
                        select: { id: true, title: true, slug: true, listingType: true },
                    },
                    messages: {
                        take: 1,
                        orderBy: { createdAt: 'desc' },
                    },
                },
                orderBy: { updatedAt: 'desc' },
                take: 80,
            }),
            id
                ? prisma.conversation.findFirst({
                      where: {
                          id,
                          participants: { some: { id: session.userId } },
                      },
                      include: {
                          ad: {
                              select: { id: true, title: true, slug: true, listingType: true },
                          },
                          messages: {
                              orderBy: { createdAt: 'desc' },
                              take: 150,
                              include: { sender: { select: { id: true, name: true } } },
                          },
                          participants: {
                              select: { id: true, name: true, companyName: true },
                          },
                      },
                  })
                : Promise.resolve(null),
        ])

        conversations = convList || []
        if (activeConv) {
            activeConversation = {
                ...activeConv,
                messages: [...activeConv.messages].reverse(),
            }
        }
    } catch (err) {
        console.error('Error fetching messages in MessagesPage:', err)
    }

    const formatMsgTime = (date: Date) => {
        const sec = Math.floor((Date.now() - date.getTime()) / 1000)
        if (sec < 60) return 'Just now'
        if (sec < 3600) return `${Math.floor(sec / 60)}m`
        if (sec < 86400) return `${Math.floor(sec / 3600)}h`
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }

    return (
        <div className="chat-container">
            {/* ── Conversation List Sidebar (Hidden on mobile when chat is open) ── */}
            <div className={`card chat-sidebar-card ${activeConversation ? 'hide-on-mobile-chat' : ''}`} style={{ padding: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                <div style={{
                    padding: '1rem 1.25rem',
                    borderBottom: '1px solid hsl(var(--border))',
                    position: 'sticky',
                    top: 0,
                    background: 'hsl(var(--bg-card))',
                    zIndex: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '1.15rem' }}>🤝</span>
                        <h2 style={{ fontSize: '1.02rem', fontWeight: 850, margin: 0, color: 'hsl(var(--text-primary))' }}>
                            Deal Negotiations
                        </h2>
                    </div>
                    <span className="badge badge-primary" style={{ fontSize: '0.72rem', fontWeight: 750 }}>
                        {conversations.length}
                    </span>
                </div>

                <div style={{ flex: 1, overflowY: 'auto' }}>
                    {conversations.length === 0 ? (
                        <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
                            <span style={{ fontSize: '2.25rem', display: 'block', marginBottom: '0.6rem' }}>🤝</span>
                            <h4 style={{ margin: '0 0 0.25rem 0', color: 'hsl(var(--text-primary))', fontWeight: 800 }}>No Deal Threads Yet</h4>
                            <p style={{ fontSize: '0.82rem', margin: 0 }}>Open any seller product to send a counter-offer, or shortlist a seller bid on your Buyer RFQ.</p>
                            <Link href="/businesses" className="btn btn-secondary btn-sm" style={{ marginTop: '0.9rem' }}>
                                Explore Sellers &amp; Products
                            </Link>
                        </div>
                    ) : (
                        conversations.map(c => {
                            const otherUser = c.participants[0]
                            const isActive = c.id === id
                            const lastMsg = c.messages[0]
                            const initial = (otherUser?.name || 'U').charAt(0).toUpperCase()

                            return (
                                <Link
                                    href={`/dashboard/messages?id=${c.id}`}
                                    key={c.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.85rem',
                                        padding: '0.95rem 1.25rem',
                                        borderBottom: '1px solid hsl(var(--border))',
                                        background: isActive ? 'hsl(var(--primary) / 0.12)' : 'transparent',
                                        borderLeft: isActive ? '4px solid hsl(var(--primary))' : '4px solid transparent',
                                        textDecoration: 'none',
                                        color: 'inherit',
                                        transition: 'background 0.15s ease'
                                    }}
                                >
                                    <div style={{
                                        width: '42px',
                                        height: '42px',
                                        borderRadius: '50%',
                                        background: isActive ? 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))' : 'hsl(var(--bg-surface))',
                                        color: isActive ? 'white' : 'hsl(var(--primary))',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 850,
                                        fontSize: '1rem',
                                        flexShrink: 0,
                                        border: '1px solid hsl(var(--border))'
                                    }}>
                                        {initial}
                                    </div>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.15rem' }}>
                                            <span style={{ fontWeight: 800, fontSize: '0.92rem', color: 'hsl(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {otherUser?.companyName || otherUser?.name || 'Business Partner'}
                                            </span>
                                            {lastMsg && (
                                                <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', flexShrink: 0 }}>
                                                    {formatMsgTime(lastMsg.createdAt)}
                                                </span>
                                            )}
                                        </div>
                                        {c.ad && (
                                            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: c.ad.listingType === 'BUYER_REQUIREMENT' ? '#1d4ed8' : '#047857', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '0.1rem' }}>
                                                {c.ad.listingType === 'BUYER_REQUIREMENT' ? '🎯 RFQ:' : '🏢 Biz:'} {c.ad.title}
                                            </div>
                                        )}
                                        <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {lastMsg?.content || 'Tap to start chatting...'}
                                        </div>
                                    </div>
                                </Link>
                            )
                        })
                    )}
                </div>
            </div>

            {/* ── Active Chat Area (Hidden on mobile when no conversation is selected) ── */}
            <div className={`card chat-main-card ${!activeConversation ? 'hide-on-mobile-chat' : ''}`} style={{ display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', height: '100%' }}>
                {activeConversation ? (
                    <>
                        {(activeConversation.ad || activeConversation.bidId) && (
                            <div
                                style={{
                                    padding: '0.55rem 1rem',
                                    background: 'hsl(var(--bg-surface))',
                                    borderBottom: '1px solid hsl(var(--border))',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '0.5rem',
                                    fontSize: '0.78rem',
                                }}
                            >
                                <div style={{ fontWeight: 800, minWidth: 0 }}>
                                    {activeConversation.ad ? (
                                        <Link
                                            href={`/ads/${activeConversation.ad.slug || activeConversation.ad.id}`}
                                            style={{ color: 'hsl(var(--primary))', textDecoration: 'none' }}
                                        >
                                            {activeConversation.ad.listingType === 'BUYER_REQUIREMENT' ? '🎯 Buyer RFQ:' : '🏢 Business:'}{' '}
                                            {activeConversation.ad.title} &rarr;
                                        </Link>
                                    ) : (
                                        <span>🤝 Deal Negotiation Thread</span>
                                    )}
                                </div>
                                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                                    {activeConversation.dealStatus === 'DEAL_AGREED' && (
                                        <span style={{ padding: '0.15rem 0.55rem', borderRadius: '999px', background: '#059669', color: '#fff', fontSize: '0.68rem', fontWeight: 900 }}>
                                            🏆 DEAL AGREED
                                        </span>
                                    )}
                                    {activeConversation.bidId && (
                                        <Link
                                            href={`/dashboard/deals/${activeConversation.bidId}`}
                                            style={{
                                                padding: '0.2rem 0.6rem',
                                                borderRadius: '8px',
                                                background: 'rgba(37, 99, 235, 0.12)',
                                                color: '#1d4ed8',
                                                fontWeight: 850,
                                                fontSize: '0.72rem',
                                                textDecoration: 'none',
                                            }}
                                        >
                                            📄 View Deal PO
                                        </Link>
                                    )}
                                </div>
                            </div>
                        )}
                        <ChatArea
                        conversationId={activeConversation.id}
                        currentUserId={session.userId}
                        recipientName={
                            activeConversation.participants.find((p: any) => p.id !== session.userId)?.companyName ||
                            activeConversation.participants.find((p: any) => p.id !== session.userId)?.name ||
                            'Business Partner'
                        }
                        initialMessages={activeConversation.messages.map((msg: any) => ({
                            id: msg.id,
                            content: msg.content,
                            createdAt: msg.createdAt ? new Date(msg.createdAt).toISOString() : new Date().toISOString(),
                            senderId: msg.senderId,
                            delivered: msg.delivered,
                            read: msg.read,
                            reactions: msg.reactions,
                            offerPrice: msg.offerPrice,
                            offerStatus: msg.offerStatus,
                            offerAdId: msg.offerAdId,
                            sender: {
                                id: msg.sender?.id || msg.senderId,
                                name: msg.sender?.name || 'User'
                            }
                        }))}
                    />
                    </>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'hsl(var(--text-muted))', gap: '0.6rem', padding: '2rem', textAlign: 'center' }}>
                        <span style={{ fontSize: '2.6rem' }}>💬</span>
                        <h3 style={{ margin: 0, fontWeight: 800, color: 'hsl(var(--text-primary))' }}>Select a Chat</h3>
                        <p style={{ margin: 0, fontSize: '0.86rem', maxWidth: '280px' }}>
                            Pick a conversation on the left to read and reply to messages.
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
