import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { getTypingUsers, setTypingStatus } from '@/lib/typing-store'

// Throttle user `lastSeenAt` DB writes to once per 45s per user to eliminate 30x/min DB write contention during active chat
const lastSeenWriteCache = new Map<string, number>()

export async function GET(request: Request) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const conversationId = searchParams.get('conversationId')
    if (!conversationId) return NextResponse.json({ error: 'Conversation ID required' }, { status: 400 })

    try {
        const nowMs = Date.now()
        const lastWrite = lastSeenWriteCache.get(session.userId) || 0
        if (nowMs - lastWrite >= 45000) {
            lastSeenWriteCache.set(session.userId, nowMs)
            prisma.user
                .update({
                    where: { id: session.userId },
                    data: { lastSeenAt: new Date(nowMs) },
                })
                .catch(() => {})
        }

        // Fetch conversation membership and latest 150 messages in parallel
        const [conversation, rawMessages] = await Promise.all([
            prisma.conversation.findFirst({
                where: {
                    id: conversationId,
                    participants: { some: { id: session.userId } },
                },
                include: {
                    participants: {
                        select: { id: true, name: true, lastSeenAt: true },
                    },
                },
            }),
            prisma.message.findMany({
                where: { conversationId },
                orderBy: { createdAt: 'desc' },
                take: 150,
                include: {
                    sender: {
                        select: { id: true, name: true },
                    },
                },
            }),
        ])

        if (!conversation) {
            return NextResponse.json({ error: 'Conversation not found or unauthorized' }, { status: 404 })
        }

        const messages = rawMessages.reverse()
        const recipient = conversation.participants.find(p => p.id !== session.userId)
        const isOnline = Boolean(
            recipient?.lastSeenAt && nowMs - new Date(recipient.lastSeenAt).getTime() < 120000
        )

        // Only issue DB writes if there are actually unread/undelivered messages to update
        const hasIncomingUnread = messages.some(
            m => m.senderId !== session.userId && (!m.read || !m.delivered)
        )
        const hasOutgoingUndelivered =
            isOnline && messages.some(m => m.senderId === session.userId && !m.delivered)

        if (hasIncomingUnread || hasOutgoingUndelivered) {
            await Promise.all([
                hasIncomingUnread
                    ? prisma.message.updateMany({
                          where: {
                              conversationId,
                              senderId: { not: session.userId },
                              OR: [{ read: false }, { delivered: false }],
                          },
                          data: { delivered: true, read: true },
                      })
                    : Promise.resolve(),
                hasOutgoingUndelivered
                    ? prisma.message.updateMany({
                          where: {
                              conversationId,
                              senderId: session.userId,
                              delivered: false,
                          },
                          data: { delivered: true },
                      })
                    : Promise.resolve(),
            ])

            for (const m of messages) {
                if (m.senderId !== session.userId) {
                    m.read = true
                    m.delivered = true
                } else if (isOnline) {
                    m.delivered = true
                }
            }
        }

        const typingUsers = getTypingUsers(conversationId, session.userId)

        return NextResponse.json({
            messages,
            recipientPresence: {
                recipientId: recipient?.id,
                recipientName: recipient?.name,
                isOnline,
                lastSeenAt: recipient?.lastSeenAt ? recipient.lastSeenAt.toISOString() : null,
                isTyping: typingUsers.length > 0,
                typingUserNames: typingUsers,
            },
        })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const body = await request.json()
        const { conversationId, content, imageUrl } = body

        const cleanContent = typeof content === 'string' ? content.trim() : ''
        const cleanImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : null

        if (!conversationId || (!cleanContent && !cleanImageUrl)) {
            return NextResponse.json({ error: 'Missing message content or image' }, { status: 400 })
        }

        // Update current user lastSeenAt & clear typing status on send
        await Promise.all([
            prisma.user.update({
                where: { id: session.userId },
                data: { lastSeenAt: new Date() }
            }).catch(() => {}),
            setTypingStatus(conversationId, session.userId, '', false)
        ])

        // Verify participant & check recipient online status for instant delivery mark
        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                participants: { some: { id: session.userId } }
            },
            include: {
                participants: {
                    select: { id: true, lastSeenAt: true }
                }
            }
        })

        if (!conversation) {
            return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
        }

        const recipient = conversation.participants.find(p => p.id !== session.userId)
        const isRecipientOnline = Boolean(recipient?.lastSeenAt && (Date.now() - new Date(recipient.lastSeenAt).getTime() < 120000))

        const message = await prisma.message.create({
            data: {
                content: cleanContent || (cleanImageUrl ? '📷 Photo' : ''),
                imageUrl: cleanImageUrl,
                conversationId,
                senderId: session.userId,
                delivered: isRecipientOnline, // automatically marked delivered if recipient is currently active
                read: false
            },
            include: {
                sender: {
                    select: { id: true, name: true }
                }
            }
        })

        // Update conversation timestamp
        await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() }
        })

        return NextResponse.json({ message })
    } catch (err) {
        console.error(err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const { searchParams } = new URL(request.url)
        let messageId = searchParams.get('messageId')

        if (!messageId) {
            const body = await request.json().catch(() => ({}))
            messageId = body.messageId
        }

        if (!messageId) {
            return NextResponse.json({ error: 'Message ID is required' }, { status: 400 })
        }

        const message = await prisma.message.findUnique({
            where: { id: messageId },
            include: { sender: true }
        })

        if (!message) {
            return NextResponse.json({ error: 'Message not found' }, { status: 404 })
        }

        // Only sender or ADMIN / MODERATOR can unsend/delete message
        const isSender = message.senderId === session.userId
        const isStaff = session.role === 'ADMIN' || session.role === 'MODERATOR'

        if (!isSender && !isStaff) {
            return NextResponse.json({ error: 'You are not authorized to unsend this message.' }, { status: 403 })
        }

        await prisma.message.delete({
            where: { id: messageId }
        })

        await prisma.conversation.update({
            where: { id: message.conversationId },
            data: { updatedAt: new Date() }
        }).catch(() => {})

        return NextResponse.json({ success: true, messageId })
    } catch (err) {
        console.error('Delete message error:', err)
        return NextResponse.json({ error: 'Failed to delete message' }, { status: 500 })
    }
}

