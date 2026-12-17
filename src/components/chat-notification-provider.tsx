'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { playChatSound, isSoundEnabled, setSoundEnabled } from '@/lib/sound'

interface ToastMessage {
    id: string
    content: string
    conversationId: string
    senderName: string
}

export default function ChatNotificationProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastMessage | null>(null)
    const [soundOn, setSoundOn] = useState<boolean>(true)
    const lastNotifiedMsgIdRef = useRef<string | null>(null)
    const originalTitleRef = useRef<string>('')

    // Initialize sound preference state
    useEffect(() => {
        setSoundOn(isSoundEnabled())
        if (typeof document !== 'undefined') {
            originalTitleRef.current = document.title || 'MyAdsIndia'
        }

        const handleSoundToggle = (e: any) => {
            if (e.detail && typeof e.detail.enabled === 'boolean') {
                setSoundOn(e.detail.enabled)
            }
        }
        window.addEventListener('chat_sound_toggled', handleSoundToggle)
        return () => window.removeEventListener('chat_sound_toggled', handleSoundToggle)
    }, [])

    // Real-time unread poll listener (guarded against overlapping requests so browser connections never saturate)
    useEffect(() => {
        let isMounted = true
        let inFlight = false

        const checkUnread = async () => {
            if (inFlight || !isMounted) return
            if (typeof document !== 'undefined') {
                if (document.visibilityState === 'hidden') return
                if (!document.cookie.includes('client_user=')) return
                // Skip duplicate background unread poll when user is already viewing the live Messages screen
                if (typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard/messages')) {
                    return
                }
            }

            inFlight = true
            try {
                const res = await fetch('/api/messages/unread', {
                    cache: 'no-store',
                    signal: AbortSignal.timeout(5000),
                })
                if (!res.ok) return
                const data = await res.json()

                if (!isMounted) return

                const count = data.unreadCount || 0
                const latest = data.latestUnread

                // Dispatch event for Navbar badge updates
                window.dispatchEvent(new CustomEvent('chat_unread_count_updated', { detail: { count } }))

                // Tab Title alert if unread messages exist and tab is unfocused/minimized
                if (count > 0 && document.hidden) {
                    document.title = `(${count}) 💬 New Message | MyAdsIndia`
                } else if (!document.hidden && originalTitleRef.current) {
                    // Restore original title when user returns to tab
                    document.title = originalTitleRef.current
                }

                // If a new message arrived that hasn't been notified yet
                if (latest && latest.id !== lastNotifiedMsgIdRef.current) {
                    lastNotifiedMsgIdRef.current = latest.id

                    // Display Popup Toast
                    setToast({
                        id: latest.id,
                        content: latest.content,
                        conversationId: latest.conversationId,
                        senderName: latest.senderName
                    })

                    // Play Chime Sound (even if tab is minimized or in background)
                    playChatSound()

                    // Auto-hide toast after 8 seconds
                    setTimeout(() => {
                        if (isMounted) setToast(prev => (prev?.id === latest.id ? null : prev))
                    }, 8000)
                }
            } catch {
                // Ignore silent network/timeout errors
            } finally {
                inFlight = false
            }
        }

        checkUnread()
        const interval = setInterval(checkUnread, 8000)

        // Clear title notification on tab focus
        const handleFocus = () => {
            if (originalTitleRef.current) document.title = originalTitleRef.current
        }
        window.addEventListener('focus', handleFocus)

        return () => {
            isMounted = false
            clearInterval(interval)
            window.removeEventListener('focus', handleFocus)
        }
    }, [])

    return (
        <>
            {children}

            {/* Floating Popup Toast Notification */}
            {toast && (
                <div style={{
                    position: 'fixed',
                    bottom: '1.5rem',
                    right: '1.5rem',
                    background: 'hsl(var(--bg-card))',
                    color: 'hsl(var(--text-primary))',
                    borderRadius: 'var(--radius-lg)',
                    border: '1.5px solid hsl(var(--primary) / 0.4)',
                    boxShadow: '0 20px 35px -10px rgba(0, 0, 0, 0.45)',
                    padding: '1rem 1.25rem',
                    maxWidth: '350px',
                    zIndex: 99999,
                    animation: 'slideUp 0.3s cubic-bezier(0, 0, 0.2, 1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, fontSize: '0.9rem', color: 'hsl(var(--primary))' }}>
                            <span style={{ fontSize: '1.2rem' }}>💬</span>
                            <span>New Message from {toast.senderName}</span>
                        </div>
                        <button
                            onClick={() => setToast(null)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: '1rem', padding: '0.2rem' }}
                            title="Dismiss notification"
                        >
                            ✕
                        </button>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4, wordBreak: 'break-word' }}>
                        "{toast.content.length > 90 ? toast.content.slice(0, 90) + '...' : toast.content}"
                    </p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                        <button
                            onClick={() => {
                                const newSoundState = !soundOn
                                setSoundOn(newSoundState)
                                setSoundEnabled(newSoundState)
                            }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                            title={soundOn ? 'Mute notification sound' : 'Unmute notification sound'}
                        >
                            <span>{soundOn ? '🔔 Sound On' : '🔕 Muted'}</span>
                        </button>

                        <Link
                            href={`/dashboard/messages?id=${toast.conversationId}`}
                            onClick={() => setToast(null)}
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem', fontWeight: 700 }}
                        >
                            Reply Now ⚡
                        </Link>
                    </div>
                </div>
            )}
        </>
    )
}
