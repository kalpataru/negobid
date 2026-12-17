// In-memory lightweight typing state store for active chat conversations

interface TypingUser {
    userId: string
    userName: string
    timestamp: number
}

// Global typing registry (conversationId -> Map of userId -> TypingUser)
const globalTypingMap: Map<string, Map<string, TypingUser>> = new Map()

const TYPING_TIMEOUT_MS = 3500 // Typing status expires after 3.5 seconds

export function setTypingStatus(conversationId: string, userId: string, userName: string, isTyping: boolean) {
    if (!globalTypingMap.has(conversationId)) {
        globalTypingMap.set(conversationId, new Map())
    }

    const convMap = globalTypingMap.get(conversationId)!

    if (isTyping) {
        convMap.set(userId, {
            userId,
            userName,
            timestamp: Date.now()
        })
    } else {
        convMap.delete(userId)
    }
}

export function getTypingUsers(conversationId: string, excludeUserId: string): string[] {
    const convMap = globalTypingMap.get(conversationId)
    if (!convMap) return []

    const now = Date.now()
    const activeTypingNames: string[] = []

    for (const [userId, info] of convMap.entries()) {
        if (now - info.timestamp > TYPING_TIMEOUT_MS) {
            convMap.delete(userId)
        } else if (userId !== excludeUserId) {
            activeTypingNames.push(info.userName || 'User')
        }
    }

    return activeTypingNames
}
