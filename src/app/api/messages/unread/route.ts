import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'

export async function GET() {
    const session = await getSession()
    if (!session) return NextResponse.json({ unreadCount: 0, latestUnread: null })

    try {
        // Find conversations the current user is a participant in
        const userConversations = await prisma.conversation.findMany({
            where: {
                participants: { some: { id: session.userId } }
            },
            select: { id: true }
        })

        const conversationIds = userConversations.map(c => c.id)

        if (conversationIds.length === 0) {
            return NextResponse.json({ unreadCount: 0, latestUnread: null })
        }

        // Count unread messages sent by OTHER participants in these conversations
        const unreadCount = await prisma.message.count({
            where: {
                conversationId: { in: conversationIds },
                senderId: { not: session.userId },
                read: false
            }
        })

        // Fetch latest unread message for popup toast display
        const latestUnread = await prisma.message.findFirst({
            where: {
                conversationId: { in: conversationIds },
                senderId: { not: session.userId },
                read: false
            },
            orderBy: { createdAt: 'desc' },
            include: {
                sender: {
                    select: { id: true, name: true }
                }
            }
        })

        return NextResponse.json({
            unreadCount,
            latestUnread: latestUnread ? {
                id: latestUnread.id,
                content: latestUnread.content,
                conversationId: latestUnread.conversationId,
                senderId: latestUnread.senderId,
                senderName: latestUnread.sender.name || 'User',
                createdAt: latestUnread.createdAt
            } : null
        })
    } catch (err) {
        console.error('Unread messages API error:', err)
        return NextResponse.json({ unreadCount: 0, latestUnread: null }, { status: 500 })
    }
}
