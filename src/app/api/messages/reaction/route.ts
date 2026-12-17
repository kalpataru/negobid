import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'

export async function POST(request: Request) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const body = await request.json()
        const { messageId, emoji } = body

        if (!messageId || !emoji) {
            return NextResponse.json({ error: 'Missing messageId or emoji' }, { status: 400 })
        }

        const message = await prisma.message.findUnique({
            where: { id: messageId },
            include: {
                conversation: {
                    include: { participants: { select: { id: true } } }
                }
            }
        })

        if (!message) {
            return NextResponse.json({ error: 'Message not found' }, { status: 404 })
        }

        // Verify user is a conversation participant
        const isParticipant = message.conversation.participants.some(p => p.id === session.userId)
        if (!isParticipant) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        // Parse existing reactions: { [emoji: string]: string[] (userIds) }
        let reactions: Record<string, string[]> = {}
        if (message.reactions) {
            try {
                reactions = JSON.parse(message.reactions)
            } catch (e) {
                reactions = {}
            }
        }

        const userList = reactions[emoji] || []
        const userIndex = userList.indexOf(session.userId)

        if (userIndex > -1) {
            // Remove reaction if already reacted with this emoji
            userList.splice(userIndex, 1)
            if (userList.length === 0) {
                delete reactions[emoji]
            } else {
                reactions[emoji] = userList
            }
        } else {
            // Add user's reaction
            reactions[emoji] = [...userList, session.userId]
        }

        const updated = await prisma.message.update({
            where: { id: messageId },
            data: { reactions: JSON.stringify(reactions) }
        })

        return NextResponse.json({
            success: true,
            reactions: updated.reactions
        })
    } catch (err) {
        console.error('Reaction error:', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
