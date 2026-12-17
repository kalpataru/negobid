'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { playChatSound, isSoundEnabled } from '@/lib/sound'
import { respondToOffer, sendCounterOfferInChat, unsendMessage } from '@/app/actions/chat'
import { formatPrice } from '@/lib/formatters'
import { PAYMENT_TERMS_PRESETS, QUANTITY_UNITS } from '@/lib/negobid-meta'
import { uploadImage } from '@/app/actions/upload'
import { compressImage } from '@/lib/image-compressor'

interface Sender {
    id: string
    name: string | null
}

interface Message {
    id: string
    content: string
    imageUrl?: string | null
    createdAt: string | Date
    senderId: string
    sender: Sender
    delivered?: boolean
    read?: boolean
    reactions?: string | null
    inquiryType?: string | null
    offerPrice?: number | null
    offerQuantity?: number | null
    offerUnit?: string | null
    offerDeliveryDays?: number | null
    offerPaymentTerms?: string | null
    offerStatus?: 'PENDING' | 'ACCEPTED' | 'DECLINED' | null
    offerAdId?: string | null
}

interface RecipientPresence {
    recipientId?: string
    recipientName?: string
    isOnline: boolean
    lastSeenAt: string | null
    isTyping: boolean
    typingUserNames: string[]
}

interface ChatAreaProps {
    conversationId: string
    currentUserId: string
    recipientName: string
    initialMessages: Message[]
}

const SUGGESTED_QUICK_TEXTS = [
    'Can you share your best bulk rate?',
    'Is trial sample dispatch available?',
    'Please confirm GST % & dispatch lead time',
    'Sending a revised counter-offer',
    'Can we do 30% advance & 70% before dispatch?',
    'We accept — please share GST / Proforma details',
    'Ready in stock for immediate dispatch',
    'Price is negotiable based on order quantity',
]

const REACTION_EMOJIS = ['❤️', '👍', '😂', '🙏', '🔥', '😮', '👏', '🤝']

const COMMON_EMOJIS = [
    '👍', '🙏', '😊', '🤝', '❤️', '👌', '✅', '🎉',
    '😂', '🔥', '📍', '📞', '💰', '📦', '🚗', '🏠',
]

export default function ChatArea({ conversationId, currentUserId, recipientName, initialMessages }: ChatAreaProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages)
    const [content, setContent] = useState('')
    const [sending, setSending] = useState(false)
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [showOfferDrawer, setShowOfferDrawer] = useState(false)
    const [counterPrice, setCounterPrice] = useState('')
    const [counterQty, setCounterQty] = useState('100')
    const [counterUnit, setCounterUnit] = useState('Pieces')
    const [counterDays, setCounterDays] = useState('7')
    const [counterTerms, setCounterTerms] = useState<string>(PAYMENT_TERMS_PRESETS[1])
    const [counterNote, setCounterNote] = useState('')
    const [sendingOffer, setSendingOffer] = useState(false)
    const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null)
    const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null)
    const [presence, setPresence] = useState<RecipientPresence>({
        isOnline: false,
        lastSeenAt: null,
        isTyping: false,
        typingUserNames: []
    })

    // Image upload & Lightbox states
    const [selectedImage, setSelectedImage] = useState<File | null>(null)
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
    const [uploadInfo, setUploadInfo] = useState<string | null>(null)
    const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const containerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const prevCountRef = useRef(initialMessages.length)
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const isTypingRef = useRef(false)
    const lastTapRef = useRef<{ id: string; time: number } | null>(null)
    // Smart scroll refs (only scroll when new messages actually arrive or user sends)
    const isAtBottomRef = useRef(true)
    const shouldScrollRef = useRef(true)
    const mountedRef = useRef(false)
    const lastRenderedCountRef = useRef(initialMessages.length)

    // Check if the scroll container is near the bottom (within 90px)
    const checkIsAtBottom = () => {
        const el = containerRef.current
        if (!el) return true
        return el.scrollHeight - el.scrollTop - el.clientHeight < 90
    }

    // Scroll messages container to bottom without hijacking outer window scroll
    const scrollToBottom = (smooth = false) => {
        const el = containerRef.current
        if (!el) return
        el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'instant' })
    }

    // Update isAtBottomRef whenever the user manually scrolls
    const handleScroll = () => {
        isAtBottomRef.current = checkIsAtBottom()
    }

    // Smart auto-scroll: ONLY runs when message count grows or user sends a message (never yanks user scroll on 2s polls)
    useEffect(() => {
        if (!mountedRef.current) {
            mountedRef.current = true
            lastRenderedCountRef.current = messages.length
            scrollToBottom(false)
            return
        }

        const hasNewMessages = messages.length > lastRenderedCountRef.current
        lastRenderedCountRef.current = messages.length

        if (shouldScrollRef.current) {
            shouldScrollRef.current = false
            scrollToBottom(true)
        } else if (hasNewMessages && isAtBottomRef.current) {
            scrollToBottom(true)
        }
    }, [messages.length])

    // Send typing notification helper
    const sendTypingStatus = useCallback(async (isTyping: boolean) => {
        try {
            await fetch('/api/messages/typing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversationId, isTyping })
            })
        } catch (err) {
            // Ignore network drop
        }
    }, [conversationId])

    // Handle Input change with typing emitter
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value
        setContent(val)

        if (val.trim()) {
            if (!isTypingRef.current) {
                isTypingRef.current = true
                sendTypingStatus(true)
            }

            // Reset typing timeout debounce (2.5s)
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
            typingTimeoutRef.current = setTimeout(() => {
                isTypingRef.current = false
                sendTypingStatus(false)
            }, 2500)
        } else if (isTypingRef.current) {
            isTypingRef.current = false
            sendTypingStatus(false)
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
        }
    }

    // Insert emoji into input
    const handleInsertEmoji = (emoji: string) => {
        setContent(prev => prev + emoji)
        inputRef.current?.focus()
    }

    // Fill predefined suggested quick text into input (and focus ready to send or edit)
    const handleSelectQuickText = (phrase: string) => {
        setContent(phrase)
        setShowEmojiPicker(false)
        inputRef.current?.focus()
    }

    // Toggle message reaction
    const handleToggleReaction = async (messageId: string, emoji: string) => {
        setSelectedMessageId(null)
        // Optimistic update
        setMessages(prev => prev.map(m => {
            if (m.id !== messageId) return m
            let reactions: Record<string, string[]> = {}
            if (m.reactions) {
                try {
                    reactions = JSON.parse(m.reactions)
                } catch (e) {
                    reactions = {}
                }
            }
            const userList = reactions[emoji] || []
            const userIndex = userList.indexOf(currentUserId)
            if (userIndex > -1) {
                userList.splice(userIndex, 1)
                if (userList.length === 0) delete reactions[emoji]
                else reactions[emoji] = userList
            } else {
                reactions[emoji] = [...userList, currentUserId]
            }
            return { ...m, reactions: JSON.stringify(reactions) }
        }))

        try {
            const res = await fetch('/api/messages/reaction', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messageId, emoji })
            })
            if (res.ok) {
                const data = await res.json()
                setMessages(prev => prev.map(m => m.id === messageId ? { ...m, reactions: data.reactions } : m))
            }
        } catch (err) {
            console.error('Reaction toggle failed:', err)
        }
    }

    const [respondingOfferId, setRespondingOfferId] = useState<string | null>(null)

    const handleSendCounterOffer = async (e: React.FormEvent) => {
        e.preventDefault()
        const priceNum = parseFloat(counterPrice)
        if (!priceNum || isNaN(priceNum) || priceNum <= 0 || sendingOffer) return
        setSendingOffer(true)
        try {
            const res = await sendCounterOfferInChat({
                conversationId,
                offerPrice: priceNum,
                offerQuantity: parseFloat(counterQty) || null,
                offerUnit: counterUnit,
                offerDeliveryDays: parseInt(counterDays, 10) || null,
                offerPaymentTerms: counterTerms,
                note: counterNote,
            })
            if (res?.success && res.message) {
                shouldScrollRef.current = true
                setMessages(prev => [...prev, res.message as any])
                setShowOfferDrawer(false)
                setCounterPrice('')
                setCounterNote('')
            } else if (res?.error) {
                alert(res.error)
            }
        } catch (err) {
            console.error('Counter-offer error:', err)
        } finally {
            setSendingOffer(false)
        }
    }

    // Handle accepting or declining buyer price offer
    const handleRespondOffer = async (messageId: string, response: 'ACCEPTED' | 'DECLINED') => {
        setRespondingOfferId(messageId)
        try {
            const res = await respondToOffer(messageId, response)
            if (res?.success) {
                setMessages(prev => prev.map(m => m.id === messageId ? { ...m, offerStatus: response } : m))
            }
        } catch (e) {
            console.error('Failed to respond to offer:', e)
        } finally {
            setRespondingOfferId(null)
        }
    }

    // Double tap or click handler on message
    const handleMessageTap = (messageId: string) => {
        const now = Date.now()
        if (lastTapRef.current && lastTapRef.current.id === messageId && (now - lastTapRef.current.time) < 350) {
            // Double tap detected -> quick Heart reaction!
            handleToggleReaction(messageId, '❤️')
            lastTapRef.current = null
        } else {
            lastTapRef.current = { id: messageId, time: now }
            setSelectedMessageId(prev => prev === messageId ? null : messageId)
        }
    }

    // Poll for new messages, presence, and typing status with visibility-aware throttling & in-flight lock
    useEffect(() => {
        let intervalId: NodeJS.Timeout | null = null
        let inFlight = false
        let isUnmounted = false

        const fetchChatState = async () => {
            if (inFlight || isUnmounted) return
            inFlight = true
            try {
                const res = await fetch(`/api/messages?conversationId=${conversationId}`, {
                    cache: 'no-store',
                    signal: AbortSignal.timeout(8000),
                })
                if (res.ok && !isUnmounted) {
                    const data = await res.json()

                    // Update messages only when changed so routine polls never cause re-renders or interrupt scrolling/typing
                    if (data.messages) {
                        const newMsgs: Message[] = data.messages
                        if (newMsgs.length > prevCountRef.current) {
                            const last = newMsgs[newMsgs.length - 1]
                            if (last && last.senderId !== currentUserId) {
                                playChatSound()
                            }
                            prevCountRef.current = newMsgs.length
                        } else if (newMsgs.length < prevCountRef.current) {
                            prevCountRef.current = newMsgs.length
                        }
                        setMessages(prev => {
                            if (
                                prev.length === newMsgs.length &&
                                prev.every(
                                    (m, idx) =>
                                        m.id === newMsgs[idx]?.id &&
                                        m.read === newMsgs[idx]?.read &&
                                        m.delivered === newMsgs[idx]?.delivered &&
                                        m.reactions === newMsgs[idx]?.reactions &&
                                        m.offerStatus === newMsgs[idx]?.offerStatus
                                )
                            ) {
                                return prev
                            }
                            return newMsgs
                        })
                    }

                    // Shallow-compare recipient presence so identical presence payloads never re-render mobile keyboard input
                    if (data.recipientPresence) {
                        const nextP: RecipientPresence = data.recipientPresence
                        setPresence(prev => {
                            const prevTypingKey = (prev.typingUserNames || []).join(',')
                            const nextTypingKey = (nextP.typingUserNames || []).join(',')
                            if (
                                prev.isOnline === nextP.isOnline &&
                                prev.isTyping === nextP.isTyping &&
                                prev.lastSeenAt === nextP.lastSeenAt &&
                                prevTypingKey === nextTypingKey
                            ) {
                                return prev
                            }
                            return nextP
                        })
                    }
                }
            } catch {
                // Ignore transient mobile network timeout
            } finally {
                inFlight = false
            }
        }

        const startPolling = () => {
            if (intervalId) clearInterval(intervalId)
            const delay = document.hidden ? 15000 : 3200
            intervalId = setInterval(fetchChatState, delay)
        }

        const handleVisibilityChange = () => {
            if (!document.hidden) {
                fetchChatState()
            }
            startPolling()
        }

        fetchChatState()
        startPolling()
        document.addEventListener('visibilitychange', handleVisibilityChange)

        return () => {
            isUnmounted = true
            if (intervalId) clearInterval(intervalId)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
            if (isTypingRef.current) {
                sendTypingStatus(false)
            }
        }
    }, [conversationId, currentUserId, sendTypingStatus])

    // Image selection handler
    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (file.size > 15 * 1024 * 1024) {
            alert('File size exceeds maximum limit of 15MB.')
            return
        }

        setSelectedImage(file)
        setImagePreviewUrl(URL.createObjectURL(file))
        setUploadInfo(null)
    }

    const handleRemoveImage = () => {
        setSelectedImage(null)
        setImagePreviewUrl(null)
        setUploadInfo(null)
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    // Unsend / Delete message handler
    const handleUnsendMessage = async (messageId: string) => {
        // Optimistic delete
        setMessages(prev => prev.filter(m => m.id !== messageId))
        setSelectedMessageId(null)
        setHoveredMessageId(null)

        try {
            const res = await fetch(`/api/messages?messageId=${messageId}`, {
                method: 'DELETE'
            })
            if (!res.ok) {
                console.error('Failed to unsend message on server')
            }
        } catch (err) {
            console.error('Error unsending message:', err)
        }
    }

    // Send handler (supports text and/or images)
    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        if ((!content.trim() && !selectedImage) || sending) return

        const messageText = content.trim()
        const attachedFile = selectedImage
        const previewUrl = imagePreviewUrl

        setContent('')
        handleRemoveImage()
        setShowEmojiPicker(false)
        setSending(true)

        // Clear typing status immediately on send
        if (isTypingRef.current) {
            isTypingRef.current = false
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
            sendTypingStatus(false)
        }

        // Optimistic UI Update: Render message locally immediately
        const tempId = `temp-${Date.now()}`
        const optimisticMsg: Message = {
            id: tempId,
            content: messageText || (attachedFile ? '📷 Photo' : ''),
            imageUrl: previewUrl,
            createdAt: new Date(),
            senderId: currentUserId,
            sender: { id: currentUserId, name: 'You' },
            delivered: presence.isOnline,
            read: false
        }
        // Mark that we should force-scroll after this send
        shouldScrollRef.current = true
        setMessages(prev => [...prev, optimisticMsg])

        try {
            let uploadedUrl: string | undefined = undefined

            // If image is attached, compress and upload to Cloudinary
            if (attachedFile) {
                setUploadInfo('Optimizing photo...')
                const compressed = await compressImage(attachedFile, 1400, 1400, 0.82)
                const formData = new FormData()
                formData.append('file', compressed)

                setUploadInfo('Uploading...')
                const uploadRes = await uploadImage(formData)
                if (uploadRes?.url) {
                    uploadedUrl = uploadRes.url
                } else {
                    throw new Error(uploadRes?.error || 'Image upload failed')
                }
            }

            const res = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    conversationId,
                    content: messageText,
                    imageUrl: uploadedUrl
                })
            })

            if (res.ok) {
                const data = await res.json()
                setMessages(prev => prev.map(m => m.id === tempId ? data.message : m))
            } else {
                setMessages(prev => prev.filter(m => m.id !== tempId))
                alert('Failed to send message. Please try again.')
            }
        } catch (err: any) {
            setMessages(prev => prev.filter(m => m.id !== tempId))
            console.error('Send error:', err)
            alert(err?.message || 'Failed to send message.')
        } finally {
            setSending(false)
            setUploadInfo(null)
        }
    }

    const formatTime = (dateInput: string | Date) => {
        try {
            const d = new Date(dateInput)
            return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        } catch (e) {
            return ''
        }
    }

    const formatLastSeen = (lastSeenStr: string | null) => {
        if (!lastSeenStr) return 'Offline'
        try {
            const date = new Date(lastSeenStr)
            const diffMin = Math.floor((Date.now() - date.getTime()) / 60000)
            if (diffMin < 1) return 'Just now'
            if (diffMin < 60) return `Last seen ${diffMin}m ago`
            const diffHours = Math.floor(diffMin / 60)
            if (diffHours < 24) return `Last seen ${diffHours}h ago`
            return `Last seen ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}`
        } catch (e) {
            return 'Offline'
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0, width: '100%', position: 'relative' }}>
            {/* ── Chat Header ── */}
            <div style={{
                padding: '0.6rem 0.85rem',
                borderBottom: '1px solid hsl(var(--border))',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                background: 'hsl(var(--bg-card))',
                flexShrink: 0,
                zIndex: 10,
                minWidth: 0
            }}>
                {/* Left group: back btn + avatar + name/status */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, flex: 1 }}>
                    {/* Mobile Back Button */}
                    <Link
                        href="/dashboard/messages"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.78rem', display: 'none', fontWeight: 800, alignItems: 'center', gap: '0.2rem', flexShrink: 0, whiteSpace: 'nowrap' }}
                        id="chat-mobile-back-btn"
                        title="Back to All Chats"
                    >
                        <span>←</span>
                        <span>Chats</span>
                    </Link>

                    {/* Avatar with Status Ring */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                        <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, hsl(var(--primary) / 0.15) 0%, hsl(var(--accent) / 0.15) 100%)',
                            color: 'hsl(var(--primary))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 850,
                            fontSize: '0.9rem',
                            border: '1.5px solid hsl(var(--border))'
                        }}>
                            {recipientName.charAt(0).toUpperCase()}
                        </div>
                        {/* Online / Offline Dot Indicator */}
                        <span style={{
                            position: 'absolute',
                            bottom: '0',
                            right: '0',
                            width: '9px',
                            height: '9px',
                            borderRadius: '50%',
                            background: presence.isOnline ? 'hsl(var(--success))' : 'hsl(220 15% 65%)',
                            border: '2px solid hsl(var(--bg-card))',
                            boxShadow: presence.isOnline ? '0 0 8px hsl(var(--success) / 0.7)' : 'none'
                        }} title={presence.isOnline ? 'Online' : 'Offline'} />
                    </div>

                    {/* Recipient Name and Status — fixed to not truncate name */}
                    <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <div style={{
                            fontSize: '0.9rem',
                            fontWeight: 800,
                            color: 'hsl(var(--text-primary))',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            lineHeight: 1.3
                        }}>
                            {recipientName}
                        </div>

                        <div style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            lineHeight: 1.3,
                            color: presence.isTyping
                                ? 'hsl(var(--primary))'
                                : presence.isOnline
                                    ? 'hsl(var(--success))'
                                    : 'hsl(var(--text-muted))'
                        }}>
                            {presence.isTyping ? (
                                <span className="typing-pulse">✍️ typing...</span>
                            ) : presence.isOnline ? (
                                '● Online'
                            ) : (
                                formatLastSeen(presence.lastSeenAt)
                            )}
                        </div>
                    </div>
                </div>

                {/* Clean Safety Reminder Link */}
                <div style={{ flexShrink: 0 }}>
                    <Link
                        href="/safety"
                        className="badge badge-secondary"
                        style={{ fontSize: '0.65rem', padding: '0.2rem 0.5rem', whiteSpace: 'nowrap', textDecoration: 'none' }}
                        title="Buyer & Seller Safety Tips"
                    >
                        🛡️ Safety Tips
                    </Link>
                </div>
            </div>

            {/* ── Messages Stream (Smooth scrolling; chains naturally to page headers when scrolling up) ── */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                style={{
                    flex: 1,
                    minHeight: 0,
                    overflowY: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    padding: '0.9rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    background: 'hsl(var(--bg-surface) / 0.4)'
                }}
            >
                {messages.length === 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'hsl(var(--text-muted))', gap: '0.65rem', textAlign: 'center', padding: '1.25rem' }}>
                        <span style={{ fontSize: '2.2rem' }}>👋</span>
                        <h4 style={{ margin: 0, fontWeight: 800, color: 'hsl(var(--text-primary))' }}>
                            Say Hello to {recipientName.split(' ')[0]}
                        </h4>
                        <p style={{ fontSize: '0.82rem', maxWidth: '290px', margin: 0 }}>
                            Tap one of the quick questions below or type your message to start chatting.
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.4rem', maxWidth: '380px', marginTop: '0.35rem' }}>
                            {SUGGESTED_QUICK_TEXTS.slice(0, 4).map(phrase => (
                                <button
                                    key={phrase}
                                    type="button"
                                    onClick={() => handleSelectQuickText(phrase)}
                                    style={{
                                        background: 'hsl(var(--bg-card))',
                                        border: '1px solid hsl(var(--primary) / 0.35)',
                                        color: 'hsl(var(--primary-dark))',
                                        borderRadius: '999px',
                                        padding: '0.32rem 0.72rem',
                                        fontSize: '0.76rem',
                                        fontWeight: 750,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {phrase}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.senderId === currentUserId
                        const isOptimistic = msg.id.startsWith('temp-')

                        // Parse reactions
                        let parsedReactions: Record<string, string[]> = {}
                        if (msg.reactions) {
                            try {
                                parsedReactions = JSON.parse(msg.reactions)
                            } catch (e) {
                                parsedReactions = {}
                            }
                        }

                        const hasReactions = Object.keys(parsedReactions).length > 0
                        const isHovered = hoveredMessageId === msg.id
                        const isSelected = selectedMessageId === msg.id
                        const showReactionsMenu = (isHovered || isSelected) && !isOptimistic

                        return (
                            <div
                                key={msg.id}
                                onMouseEnter={() => setHoveredMessageId(msg.id)}
                                onMouseLeave={() => setHoveredMessageId(null)}
                                style={{
                                    alignSelf: isMe ? 'flex-end' : 'flex-start',
                                    maxWidth: 'min(86%, 480px)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: isMe ? 'flex-end' : 'flex-start',
                                    gap: '0.25rem',
                                    position: 'relative'
                                }}
                            >
                                {/* Quick Reaction Bar (Hover or Mobile Tap) */}
                                {showReactionsMenu && (
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                        background: 'hsl(var(--bg-card))',
                                        border: '1.5px solid hsl(var(--border))',
                                        borderRadius: '24px',
                                        padding: '0.25rem 0.55rem',
                                        boxShadow: 'var(--shadow-md)',
                                        marginBottom: '0.15rem',
                                        animation: 'slideUp 0.15s ease',
                                        zIndex: 10
                                    }}>
                                        {REACTION_EMOJIS.map(emoji => (
                                            <button
                                                key={emoji}
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleToggleReaction(msg.id, emoji)
                                                }}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    fontSize: '1.05rem',
                                                    padding: '0.15rem 0.25rem',
                                                    lineHeight: 1,
                                                    transition: 'transform 0.15s ease',
                                                    borderRadius: '6px'
                                                }}
                                                title={`React ${emoji}`}
                                            >
                                                {emoji}
                                            </button>
                                        ))}

                                        {/* Unsend / Delete button for sender */}
                                        {isMe && !isOptimistic && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    if (window.confirm('Unsend this message for everyone?')) {
                                                        handleUnsendMessage(msg.id)
                                                    }
                                                }}
                                                style={{
                                                    background: 'hsl(var(--danger) / 0.12)',
                                                    border: '1px solid hsl(var(--danger) / 0.3)',
                                                    borderRadius: '16px',
                                                    color: 'hsl(var(--danger))',
                                                    fontSize: '0.74rem',
                                                    fontWeight: 800,
                                                    padding: '0.2rem 0.5rem',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.2rem',
                                                    marginLeft: '0.25rem'
                                                }}
                                                title="Unsend message for everyone"
                                            >
                                                <span>🗑️</span>
                                                <span>Unsend</span>
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Message Bubble (Tap to open reactions / Double-tap to Heart) */}
                                <div
                                    onClick={() => handleMessageTap(msg.id)}
                                    style={{
                                        background: isMe
                                            ? 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)'
                                            : 'hsl(var(--bg-card))',
                                        color: isMe ? '#ffffff' : 'hsl(var(--text-primary))',
                                        padding: msg.imageUrl && (!msg.content || msg.content === '📷 Photo') ? '0.35rem' : '0.65rem 0.95rem',
                                        borderRadius: '16px',
                                        borderBottomRightRadius: isMe ? '3px' : '16px',
                                        borderBottomLeftRadius: isMe ? '16px' : '3px',
                                        boxShadow: isMe ? '0 3px 12px hsl(var(--primary) / 0.25)' : 'var(--shadow-xs)',
                                        fontSize: '0.94rem',
                                        lineHeight: '1.45',
                                        border: isMe ? 'none' : '1.5px solid hsl(var(--border))',
                                        wordBreak: 'break-word',
                                        whiteSpace: 'pre-wrap',
                                        cursor: 'pointer',
                                        userSelect: 'text',
                                        WebkitUserSelect: 'text',
                                        position: 'relative',
                                        maxWidth: '100%'
                                    }}
                                >
                                    {/* Image Attachment in Chat Bubble */}
                                    {msg.imageUrl && (
                                        <div style={{
                                            marginBottom: (msg.content && msg.content !== '📷 Photo') ? '0.45rem' : '0',
                                            overflow: 'hidden',
                                            borderRadius: '12px'
                                        }}>
                                            <img
                                                src={msg.imageUrl}
                                                alt="Chat attachment"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    setLightboxImageUrl(msg.imageUrl!)
                                                }}
                                                style={{
                                                    maxWidth: '100%',
                                                    width: 'auto',
                                                    maxHeight: '260px',
                                                    borderRadius: '12px',
                                                    objectFit: 'cover',
                                                    cursor: 'zoom-in',
                                                    display: 'block',
                                                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                                                }}
                                                loading="lazy"
                                            />
                                        </div>
                                    )}

                                    {msg.offerPrice ? (
                                        <div style={{ padding: '0.25rem 0', minWidth: 'min(265px, 68vw)' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                                                <span style={{ fontSize: '0.73rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: '0.04em', opacity: 0.92 }}>
                                                    🤝 Counter-Offer Deal Card
                                                </span>
                                                <span style={{
                                                    fontSize: '0.69rem',
                                                    fontWeight: 850,
                                                    padding: '0.14rem 0.48rem',
                                                    borderRadius: '6px',
                                                    background: msg.offerStatus === 'ACCEPTED' ? '#059669' : msg.offerStatus === 'DECLINED' ? 'hsl(var(--danger))' : '#1d4ed8',
                                                    color: 'white'
                                                }}>
                                                    {msg.offerStatus === 'ACCEPTED' ? '✓ Deal Accepted' : msg.offerStatus === 'DECLINED' ? '✕ Declined' : '⏳ Awaiting Reply'}
                                                </span>
                                            </div>

                                            <div style={{ fontSize: '1.28rem', fontWeight: 900, marginBottom: '0.35rem', color: isMe ? '#ffffff' : 'hsl(var(--primary))' }}>
                                                {formatPrice(msg.offerPrice)}
                                                {msg.offerUnit ? <span style={{ fontSize: '0.78rem', fontWeight: 750, opacity: 0.85 }}> / {msg.offerUnit.replace(/s$/i, '')}</span> : null}
                                            </div>

                                            {(msg.offerQuantity || msg.offerDeliveryDays || msg.offerPaymentTerms) && (
                                                <div style={{
                                                    display: 'flex',
                                                    flexWrap: 'wrap',
                                                    gap: '0.32rem',
                                                    marginBottom: '0.45rem',
                                                }}>
                                                    {msg.offerQuantity ? (
                                                        <span style={{
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            padding: '0.14rem 0.45rem',
                                                            borderRadius: '6px',
                                                            background: isMe ? 'rgba(255,255,255,0.18)' : 'hsl(var(--bg-surface))',
                                                        }}>
                                                            📦 Qty: {msg.offerQuantity} {msg.offerUnit || 'Units'}
                                                        </span>
                                                    ) : null}
                                                    {msg.offerDeliveryDays ? (
                                                        <span style={{
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            padding: '0.14rem 0.45rem',
                                                            borderRadius: '6px',
                                                            background: isMe ? 'rgba(255,255,255,0.18)' : 'hsl(var(--bg-surface))',
                                                        }}>
                                                            🚚 {msg.offerDeliveryDays} Days
                                                        </span>
                                                    ) : null}
                                                    {msg.offerPaymentTerms ? (
                                                        <span style={{
                                                            fontSize: '0.7rem',
                                                            fontWeight: 750,
                                                            padding: '0.14rem 0.45rem',
                                                            borderRadius: '6px',
                                                            background: isMe ? 'rgba(255,255,255,0.18)' : 'hsl(var(--bg-surface))',
                                                        }}>
                                                            💳 {msg.offerPaymentTerms}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            )}

                                            <div style={{ fontSize: '0.84rem', opacity: 0.95, whiteSpace: 'pre-wrap' }}>
                                                {msg.content}
                                            </div>

                                            {/* Action buttons for recipient on pending counter-offer */}
                                            {!isMe && msg.offerStatus === 'PENDING' && (
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid ' + (isMe ? 'rgba(255,255,255,0.2)' : 'hsl(var(--border))') }}>
                                                    <button
                                                        type="button"
                                                        disabled={respondingOfferId === msg.id}
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            handleRespondOffer(msg.id, 'ACCEPTED')
                                                        }}
                                                        className="btn btn-sm"
                                                        style={{ background: '#059669', color: 'white', fontWeight: 850, padding: '0.35rem 0.72rem', fontSize: '0.76rem', borderRadius: 'var(--radius-md)', border: 'none' }}
                                                    >
                                                        ✓ Accept
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            setCounterPrice(String(msg.offerPrice || ''))
                                                            if (msg.offerQuantity) setCounterQty(String(msg.offerQuantity))
                                                            if (msg.offerUnit) setCounterUnit(msg.offerUnit)
                                                            if (msg.offerDeliveryDays) setCounterDays(String(msg.offerDeliveryDays))
                                                            if (msg.offerPaymentTerms) setCounterTerms(msg.offerPaymentTerms)
                                                            setShowOfferDrawer(true)
                                                        }}
                                                        className="btn btn-secondary btn-sm"
                                                        style={{ fontWeight: 800, padding: '0.35rem 0.68rem', fontSize: '0.76rem', borderRadius: 'var(--radius-md)' }}
                                                    >
                                                        🤝 Counter
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={respondingOfferId === msg.id}
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            handleRespondOffer(msg.id, 'DECLINED')
                                                        }}
                                                        className="btn btn-ghost btn-sm"
                                                        style={{ background: 'hsl(var(--danger) / 0.1)', color: 'hsl(var(--danger))', fontWeight: 800, padding: '0.35rem 0.6rem', fontSize: '0.76rem', borderRadius: 'var(--radius-md)' }}
                                                    >
                                                        Decline
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        (!msg.imageUrl || (msg.content && msg.content !== '📷 Photo')) && (
                                            <div>{msg.content}</div>
                                        )
                                    )}
                                </div>

                                {/* Reactions Pills (Tap to toggle) */}
                                {hasReactions && (
                                    <div style={{
                                        display: 'flex',
                                        gap: '0.25rem',
                                        flexWrap: 'wrap',
                                        marginTop: '-0.35rem',
                                        zIndex: 2,
                                        alignSelf: isMe ? 'flex-end' : 'flex-start'
                                    }}>
                                        {Object.entries(parsedReactions).map(([emoji, userIds]) => {
                                            const iReacted = userIds.includes(currentUserId)
                                            return (
                                                <button
                                                    key={emoji}
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleToggleReaction(msg.id, emoji)
                                                    }}
                                                    style={{
                                                        background: iReacted ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--bg-card))',
                                                        border: iReacted ? '1.5px solid hsl(var(--primary) / 0.6)' : '1px solid hsl(var(--border))',
                                                        borderRadius: '12px',
                                                        padding: '0.12rem 0.4rem',
                                                        fontSize: '0.74rem',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '0.2rem',
                                                        cursor: 'pointer',
                                                        color: 'hsl(var(--text-primary))',
                                                        boxShadow: 'var(--shadow-xs)',
                                                        transition: 'all 0.15s ease'
                                                    }}
                                                    title={iReacted ? `You and ${userIds.length - 1} other(s) reacted` : `${userIds.length} reacted`}
                                                >
                                                    <span>{emoji}</span>
                                                    <span style={{ fontWeight: 800, fontSize: '0.68rem' }}>{userIds.length}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}

                                {/* Timestamp + Status Ticks (Sent, Delivered, Read) */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    fontSize: '0.68rem',
                                    color: 'hsl(var(--text-muted))',
                                    padding: '0 0.25rem'
                                }}>
                                    <span>{formatTime(msg.createdAt)}</span>

                                    {isMe && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', marginLeft: '0.15rem' }}>
                                            {isOptimistic ? (
                                                <span title="Sending..." style={{ fontSize: '0.65rem', opacity: 0.7 }}>🕒</span>
                                            ) : msg.read ? (
                                                <span title="Read" style={{ color: '#00d2ff', fontWeight: 900, fontSize: '0.85rem', letterSpacing: '-2px', textShadow: '0 0 6px rgba(0, 210, 255, 0.4)' }}>
                                                    ✓✓
                                                </span>
                                            ) : msg.delivered ? (
                                                <span title="Delivered" style={{ color: 'hsl(var(--text-muted))', fontWeight: 800, fontSize: '0.85rem', letterSpacing: '-2px' }}>
                                                    ✓✓
                                                </span>
                                            ) : (
                                                <span title="Sent" style={{ color: 'hsl(var(--text-muted))', fontWeight: 800, fontSize: '0.85rem' }}>
                                                    ✓
                                                </span>
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )
                    })
                )}

                {/* Typing Bubble in Message Stream */}
                {presence.isTyping && (
                    <div style={{
                        alignSelf: 'flex-start',
                        background: 'hsl(var(--bg-card))',
                        border: '1.5px solid hsl(var(--border))',
                        borderRadius: '16px',
                        borderBottomLeftRadius: '3px',
                        padding: '0.6rem 0.9rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: 'var(--shadow-xs)',
                        animation: 'fadeIn 0.2s ease'
                    }}>
                        <span style={{ fontSize: '0.74rem', color: 'hsl(var(--text-secondary))', fontWeight: 700, marginRight: '0.2rem' }}>
                            {recipientName} is typing
                        </span>
                        <span className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'hsl(var(--primary))' }} />
                        <span className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'hsl(var(--primary))', animationDelay: '0.2s' }} />
                        <span className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'hsl(var(--primary))', animationDelay: '0.4s' }} />
                    </div>
                )}
            </div>

            {/* ── Predefined Suggested Quick Replies Bar (1-Tap Fill) ── */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.38rem 0.65rem',
                background: 'hsl(var(--bg-surface))',
                borderTop: '1px solid hsl(var(--border))',
                flexShrink: 0,
                minWidth: 0
            }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    overflowX: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                    flex: 1,
                    paddingBottom: '1px'
                }}>
                    {SUGGESTED_QUICK_TEXTS.map(phrase => (
                        <button
                            key={phrase}
                            type="button"
                            onClick={() => handleSelectQuickText(phrase)}
                            style={{
                                background: content === phrase ? 'hsl(var(--primary) / 0.14)' : 'hsl(var(--bg-card))',
                                border: content === phrase ? '1.5px solid hsl(var(--primary))' : '1px solid hsl(var(--border))',
                                color: content === phrase ? 'hsl(var(--primary-dark))' : 'hsl(var(--text-primary))',
                                cursor: 'pointer',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                padding: '0.28rem 0.65rem',
                                borderRadius: '999px',
                                flexShrink: 0,
                                whiteSpace: 'nowrap',
                                lineHeight: 1.25,
                                transition: 'all 0.12s ease'
                            }}
                        >
                            {phrase}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Compact Emoji Picker Drawer (when toggled) ── */}
            {showEmojiPicker && (
                <div style={{
                    padding: '0.6rem 0.85rem',
                    background: 'hsl(var(--bg-card))',
                    borderTop: '1px solid hsl(var(--border))',
                    display: 'flex',
                    gap: '0.35rem',
                    flexWrap: 'wrap',
                    flexShrink: 0,
                }}>
                    {COMMON_EMOJIS.map(e => (
                        <button
                            key={e}
                            type="button"
                            onClick={() => handleInsertEmoji(e)}
                            style={{
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                                padding: '0.3rem 0.5rem',
                                fontSize: '1.1rem',
                                cursor: 'pointer',
                                lineHeight: 1
                            }}
                        >
                            {e}
                        </button>
                    ))}
                </div>
            )}

            {/* ── Structured Two-Way Counter-Offer Drawer ── */}
            {showOfferDrawer && (
                <form
                    onSubmit={handleSendCounterOffer}
                    style={{
                        padding: '0.75rem 0.85rem',
                        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, hsl(var(--bg-card)) 100%)',
                        borderTop: '1.5px solid rgba(5, 150, 105, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                        flexShrink: 0,
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 900, color: '#047857' }}>
                            🤝 Send Structured Counter-Offer Card
                        </span>
                        <button
                            type="button"
                            onClick={() => setShowOfferDrawer(false)}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem', color: 'var(--muted)' }}
                        >
                            ✕ Close
                        </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.45rem' }}>
                        <input
                            type="number"
                            required
                            min="1"
                            step="any"
                            value={counterPrice}
                            onChange={e => setCounterPrice(e.target.value)}
                            placeholder="Offer Rate (₹) *"
                            style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
                        />
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <input
                                type="number"
                                min="1"
                                step="any"
                                value={counterQty}
                                onChange={e => setCounterQty(e.target.value)}
                                placeholder="Qty"
                                style={{ padding: '0.45rem 0.55rem', fontSize: '0.82rem', borderRadius: '8px', flex: 1 }}
                            />
                            <select
                                value={counterUnit}
                                onChange={e => setCounterUnit(e.target.value)}
                                style={{ padding: '0.4rem', fontSize: '0.78rem', borderRadius: '8px', width: '82px' }}
                            >
                                {QUANTITY_UNITS.map(u => (
                                    <option key={u} value={u}>{u}</option>
                                ))}
                            </select>
                        </div>
                        <input
                            type="number"
                            min="1"
                            value={counterDays}
                            onChange={e => setCounterDays(e.target.value)}
                            placeholder="Dispatch Days"
                            style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
                        />
                        <select
                            value={counterTerms}
                            onChange={e => setCounterTerms(e.target.value)}
                            style={{ padding: '0.45rem 0.55rem', fontSize: '0.78rem', borderRadius: '8px' }}
                        >
                            {PAYMENT_TERMS_PRESETS.map(pt => (
                                <option key={pt} value={pt}>{pt}</option>
                            ))}
                        </select>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <input
                            type="text"
                            value={counterNote}
                            onChange={e => setCounterNote(e.target.value)}
                            placeholder="Optional terms note (GST inclusive, packaging, sample, etc.)"
                            style={{ flex: 1, padding: '0.45rem 0.65rem', fontSize: '0.82rem', borderRadius: '8px' }}
                        />
                        <button
                            type="submit"
                            disabled={sendingOffer || !counterPrice}
                            className="btn btn-primary btn-sm"
                            style={{ background: '#059669', fontWeight: 850, borderRadius: '8px', padding: '0.45rem 0.95rem' }}
                        >
                            {sendingOffer ? 'Sending...' : 'Send Offer →'}
                        </button>
                    </div>
                </form>
            )}

            {/* ── Input Form Footer ── */}
            <div style={{
                padding: '0.5rem 0.65rem max(0.5rem, env(safe-area-inset-bottom))',
                borderTop: '1px solid hsl(var(--border))',
                background: 'hsl(var(--bg-card))',
                flexShrink: 0
            }}>
                {/* Pre-Send Image Preview Bar */}
                {imagePreviewUrl && (
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'hsl(var(--bg-surface))',
                        border: '1.5px solid hsl(var(--border))',
                        borderRadius: '12px',
                        padding: '0.45rem 0.75rem',
                        marginBottom: '0.45rem',
                        animation: 'fadeIn 0.15s ease'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                            <div style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '8px',
                                overflow: 'hidden',
                                flexShrink: 0,
                                border: '1px solid hsl(var(--border))'
                            }}>
                                <img
                                    src={imagePreviewUrl}
                                    alt="Upload preview"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            </div>
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '0.82rem', fontWeight: 750, color: 'hsl(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {selectedImage?.name || 'Photo selected'}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                    {selectedImage ? `${Math.round(selectedImage.size / 1024)} KB` : ''} • Ready to send
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleRemoveImage}
                            style={{
                                background: 'hsl(var(--danger) / 0.1)',
                                border: 'none',
                                color: 'hsl(var(--danger))',
                                borderRadius: '50%',
                                width: '26px',
                                height: '26px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1rem',
                                fontWeight: 800
                            }}
                            title="Remove attached photo"
                        >
                            &times;
                        </button>
                    </div>
                )}

                <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    {/* Hidden Image File Input */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        style={{ display: 'none' }}
                    />

                    {/* Photo Attachment Button */}
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                            background: selectedImage ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--bg-surface))',
                            border: '1.5px solid hsl(var(--border))',
                            borderRadius: '10px',
                            padding: '0.6rem 0.65rem',
                            fontSize: '1.05rem',
                            cursor: 'pointer',
                            color: selectedImage ? 'hsl(var(--primary))' : 'hsl(var(--text-primary))',
                            flexShrink: 0,
                            lineHeight: 1,
                            transition: 'all 0.15s ease'
                        }}
                        title="Attach Photo"
                    >
                        📷
                    </button>

                    {/* Structured Counter-Offer Toggle Button */}
                    <button
                        type="button"
                        onClick={() => {
                            setShowOfferDrawer(prev => !prev)
                            setShowEmojiPicker(false)
                        }}
                        style={{
                            background: showOfferDrawer ? 'rgba(16, 185, 129, 0.16)' : 'hsl(var(--bg-surface))',
                            border: showOfferDrawer ? '1.5px solid #059669' : '1.5px solid hsl(var(--border))',
                            borderRadius: '10px',
                            padding: '0.58rem 0.68rem',
                            fontSize: '0.78rem',
                            fontWeight: 850,
                            cursor: 'pointer',
                            color: showOfferDrawer ? '#047857' : 'hsl(var(--text-primary))',
                            flexShrink: 0,
                            lineHeight: 1,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            transition: 'all 0.15s ease',
                        }}
                        title="Send Structured Counter-Offer"
                    >
                        <span>🤝</span>
                        <span className="hide-on-mobile">Offer</span>
                    </button>

                    {/* Emoji Toggle Button */}
                    <button
                        type="button"
                        onClick={() => setShowEmojiPicker(prev => !prev)}
                        style={{
                            background: showEmojiPicker ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--bg-surface))',
                            border: '1.5px solid hsl(var(--border))',
                            borderRadius: '10px',
                            padding: '0.6rem 0.65rem',
                            fontSize: '1.05rem',
                            cursor: 'pointer',
                            color: 'hsl(var(--text-primary))',
                            flexShrink: 0,
                            lineHeight: 1,
                            transition: 'all 0.15s ease'
                        }}
                        title="Toggle Emoji Picker"
                    >
                        😊
                    </button>

                    <input
                        ref={inputRef}
                        type="text"
                        value={content}
                        onChange={handleInputChange}
                        placeholder={selectedImage ? "Add a caption… (optional)" : `Message ${recipientName.split(' ')[0]}…`}
                        required={!selectedImage}
                        autoComplete="off"
                        style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '0.65rem 0.85rem',
                            borderRadius: '10px',
                            border: '1.5px solid hsl(var(--border))',
                            fontSize: '0.95rem',
                            background: 'hsl(var(--bg-surface))',
                            color: 'hsl(var(--text-primary))'
                        }}
                    />
                    <button
                        type="submit"
                        disabled={sending || (!content.trim() && !selectedImage)}
                        className="btn btn-primary"
                        style={{
                            padding: '0.65rem 1rem',
                            borderRadius: '10px',
                            fontWeight: 800,
                            boxShadow: '0 4px 12px hsl(var(--primary) / 0.25)',
                            flexShrink: 0,
                            fontSize: '0.88rem',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {sending ? (uploadInfo || '…') : 'Send'}
                    </button>
                </form>
            </div>

            {/* ── Fullscreen Image Lightbox Modal ── */}
            {lightboxImageUrl && (
                <div
                    onClick={() => setLightboxImageUrl(null)}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.9)',
                        backdropFilter: 'blur(8px)',
                        zIndex: 99999,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1.5rem',
                        animation: 'fadeIn 0.2s ease'
                    }}
                >
                    {/* Top action bar */}
                    <div style={{
                        position: 'absolute',
                        top: '1.25rem',
                        right: '1.5rem',
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'center',
                        zIndex: 10
                    }}>
                        <a
                            href={lightboxImageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            onClick={(e) => e.stopPropagation()}
                            className="btn btn-secondary btn-sm"
                            style={{ background: 'rgba(255, 255, 255, 0.18)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', fontWeight: 750 }}
                        >
                            ⬇️ Open Original
                        </a>
                        <button
                            type="button"
                            onClick={() => setLightboxImageUrl(null)}
                            style={{
                                background: 'rgba(255, 255, 255, 0.22)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                width: '40px',
                                height: '40px',
                                fontSize: '1.4rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                            title="Close viewer"
                        >
                            &times;
                        </button>
                    </div>

                    <img
                        src={lightboxImageUrl}
                        alt="Enlarged chat photo"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            maxWidth: '92vw',
                            maxHeight: '85vh',
                            borderRadius: '14px',
                            objectFit: 'contain',
                            boxShadow: '0 16px 48px rgba(0,0,0,0.7)'
                        }}
                    />
                </div>
            )}
        </div>
    )
}

