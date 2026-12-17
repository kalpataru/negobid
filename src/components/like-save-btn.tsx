'use client'

import { useState } from 'react'

interface LikeSaveButtonProps {
    adId: string
    initialFavorited?: boolean
    initialCount?: number
    variant?: 'card' | 'button' | 'icon-text'
    style?: React.CSSProperties
    className?: string
}

export default function LikeSaveButton({
    adId,
    initialFavorited = false,
    initialCount = 0,
    variant = 'card',
    style,
    className
}: LikeSaveButtonProps) {
    const [favorited, setFavorited] = useState(initialFavorited)
    const [count, setCount] = useState(initialCount)
    const [animating, setAnimating] = useState(false)
    const [loading, setLoading] = useState(false)

    const handleToggle = async (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()

        if (loading) return

        // Optimistic update
        const nextState = !favorited
        setFavorited(nextState)
        setCount(prev => nextState ? prev + 1 : Math.max(0, prev - 1))
        setAnimating(true)
        setTimeout(() => setAnimating(false), 400)
        setLoading(true)

        try {
            const res = await fetch('/api/favorites/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ adId })
            })

            if (res.ok) {
                const data = await res.json()
                setFavorited(data.isFavorited)
                if (typeof data.count === 'number') {
                    setCount(data.count)
                }
            } else if (res.status === 401) {
                // Not logged in -> Rollback and redirect to login
                setFavorited(!nextState)
                setCount(prev => !nextState ? prev + 1 : Math.max(0, prev - 1))
                window.location.href = `/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`
            } else {
                // Rollback on error
                setFavorited(!nextState)
                setCount(prev => !nextState ? prev + 1 : Math.max(0, prev - 1))
            }
        } catch (err) {
            setFavorited(!nextState)
            setCount(prev => !nextState ? prev + 1 : Math.max(0, prev - 1))
            console.error('Like toggle failed:', err)
        } finally {
            setLoading(false)
        }
    }

    if (variant === 'button') {
        return (
            <button
                type="button"
                onClick={handleToggle}
                className={className || 'btn btn-ghost'}
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    color: favorited ? '#ef4444' : 'hsl(var(--text-secondary))',
                    transition: 'all 0.2s ease',
                    transform: animating ? 'scale(1.06)' : 'scale(1)',
                    ...style
                }}
                title={favorited ? 'Remove from Favorites' : 'Save to Favorites'}
            >
                <span style={{
                    fontSize: '1.2rem',
                    filter: favorited ? 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.4))' : 'none',
                    transition: 'transform 0.2s ease',
                    transform: animating ? 'scale(1.25)' : 'scale(1)'
                }}>
                    {favorited ? '❤️' : '🤍'}
                </span>
                <span>{favorited ? 'Saved in Favorites' : 'Save to Favorites'}</span>
                {count > 0 && (
                    <span className="badge badge-secondary" style={{ fontSize: '0.72rem', padding: '0.1rem 0.45rem' }}>
                        {count}
                    </span>
                )}
            </button>
        )
    }

    // Default 'card' variant: Sleek floating badge on top right of ad card
    return (
        <button
            type="button"
            onClick={handleToggle}
            aria-label={favorited ? 'Remove from favorites' : 'Save ad to favorites'}
            style={{
                position: 'absolute',
                top: '0.6rem',
                right: '0.6rem',
                zIndex: 5,
                background: favorited ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.68)',
                border: favorited ? '1.5px solid rgba(239, 68, 68, 0.45)' : '1px solid rgba(255, 255, 255, 0.22)',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.22)',
                transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.18s ease',
                transform: animating ? 'scale(1.22)' : 'scale(1)',
                padding: 0,
                ...style
            }}
            title={favorited ? 'Saved' : 'Save'}
        >
            <span style={{
                fontSize: '0.92rem',
                lineHeight: 1,
                filter: favorited ? 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.6))' : 'none'
            }}>
                {favorited ? '❤️' : '🤍'}
            </span>
        </button>
    )
}
