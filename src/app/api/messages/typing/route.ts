import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import prisma from '@/lib/prisma'
import { setTypingStatus } from '@/lib/typing-store'

export async function POST(request: Request) {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const body = await request.json()
        const { conversationId, isTyping } = body

        if (!conversationId) {
            return NextResponse.json({ error: 'Conversation ID required' }, { status: 400 })
        }

        // Fetch user name
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { name: true }
        })

        // Update user lastSeenAt as heartbeat
        await prisma.user.update({
            where: { id: session.userId },
            data: { lastSeenAt: new Date() }
        }).catch(() => {})

        setTypingStatus(conversationId, session.userId, user?.name || 'User', !!isTyping)

        return NextResponse.json({ success: true })
    } catch (err) {
        console.error('Typing handler error:', err)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
