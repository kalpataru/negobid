'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
    inviteModeratorByEmail,
    cancelModeratorInvite,
    updateUserRoleAndMembership,
} from '@/app/actions/admin'

export interface PendingModeratorInvite {
    token: string
    email: string
    userName?: string | null
    userExists?: boolean
    invitedBy?: string
    createdAt: string
    expiresAt: string
    inviteLink: string
}

export interface ActiveModeratorItem {
    id: string
    name: string | null
    email: string
}

export default function ModeratorInvitePanel({
    pendingInvites = [],
    activeModerators = [],
}: {
    pendingInvites?: PendingModeratorInvite[]
    activeModerators?: ActiveModeratorItem[]
}) {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [sending, setSending] = useState(false)
    const [busyId, setBusyId] = useState<string | null>(null)
    const [copiedLink, setCopiedLink] = useState<string | null>(null)
    const [feedback, setFeedback] = useState<{
        ok: boolean
        message: string
        inviteLink?: string
    } | null>(null)

    const handleInviteSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (sending || !email.trim()) return
        setSending(true)
        setFeedback(null)

        try {
            const fd = new FormData()
            fd.set('email', email.trim())
            const res = await inviteModeratorByEmail(fd)
            setFeedback({
                ok: res.ok,
                message: res.message,
                inviteLink: res.inviteLink,
            })
            if (res.ok) {
                setEmail('')
                router.refresh()
            }
        } catch {
            setFeedback({
                ok: false,
                message: 'Network error while sending moderator invitation.',
            })
        } finally {
            setSending(false)
        }
    }

    const handleCopyLink = async (link: string) => {
        try {
            await navigator.clipboard.writeText(link)
            setCopiedLink(link)
            setTimeout(() => setCopiedLink(prev => (prev === link ? null : prev)), 2500)
        } catch {
            // fallback ignored
        }
    }

    const handleCancelInvite = async (token: string, invitedEmail: string) => {
        if (typeof window !== 'undefined' && !window.confirm(`Cancel pending moderator invite for ${invitedEmail}?`)) {
            return
        }
        setBusyId(token)
        try {
            await cancelModeratorInvite(token)
            router.refresh()
        } finally {
            setBusyId(null)
        }
    }

    const handleRevokeModerator = async (userId: string, modEmail: string) => {
        if (
            typeof window !== 'undefined' &&
            !window.confirm(`Remove Moderator access from ${modEmail} and revert them to a regular User account?`)
        ) {
            return
        }
        setBusyId(userId)
        try {
            await updateUserRoleAndMembership(userId, 'FREE')
            router.refresh()
        } finally {
            setBusyId(null)
        }
    }

    return (
        <div
            className="admin-panel"
            style={{
                border: '1.5px solid rgba(37, 99, 235, 0.35)',
                background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.05) 0%, hsl(var(--bg-card)) 100%)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.95rem',
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                            🛡️ Invite User as Moderator by Email
                        </h2>
                        <span
                            className="badge"
                            style={{
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                background: 'rgba(37, 99, 235, 0.14)',
                                color: '#2563eb',
                            }}
                        >
                            {activeModerators.length} Active {activeModerators.length === 1 ? 'Moderator' : 'Moderators'}
                        </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.45 }}>
                        Enter any user&apos;s email address to send an official Moderator invitation link (works for both existing users and new staff).
                    </p>
                </div>
            </div>

            <form
                onSubmit={handleInviteSubmit}
                style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}
            >
                <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter user email address (e.g. moderator@example.com)..."
                    aria-label="User email address to invite as moderator"
                    style={{
                        flex: '1 1 260px',
                        padding: '0.58rem 0.9rem',
                        fontSize: '0.85rem',
                        borderRadius: '10px',
                        border: '1.5px solid hsl(var(--border))',
                        background: 'hsl(var(--bg-card))',
                    }}
                />
                <button
                    type="submit"
                    disabled={sending}
                    className="btn btn-primary btn-sm"
                    style={{
                        padding: '0.6rem 1.2rem',
                        fontWeight: 850,
                        fontSize: '0.82rem',
                        borderRadius: '10px',
                        background: '#2563eb',
                        border: 'none',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {sending ? '⏳ Sending Invite...' : '📨 Send Moderator Invite'}
                </button>
            </form>

            {feedback && (
                <div
                    role="status"
                    style={{
                        padding: '0.75rem 0.95rem',
                        borderRadius: '10px',
                        background: feedback.ok ? 'hsl(142 70% 45% / 0.12)' : 'hsl(var(--danger) / 0.1)',
                        border: `1px solid ${feedback.ok ? 'hsl(142 70% 45% / 0.35)' : 'hsl(var(--danger) / 0.3)'}`,
                        color: feedback.ok ? 'hsl(142 72% 28%)' : 'hsl(var(--danger))',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                    }}
                >
                    <div>
                        {feedback.ok ? '✅ ' : '⚠️ '}
                        {feedback.message}
                    </div>
                    {feedback.inviteLink && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <input
                                type="text"
                                readOnly
                                value={feedback.inviteLink}
                                style={{
                                    flex: '1 1 220px',
                                    padding: '0.35rem 0.6rem',
                                    fontSize: '0.75rem',
                                    borderRadius: '8px',
                                    background: 'hsl(var(--bg-card))',
                                    color: 'hsl(var(--text-primary))',
                                    border: '1px solid hsl(var(--border))',
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => handleCopyLink(feedback.inviteLink!)}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', fontWeight: 800 }}
                            >
                                {copiedLink === feedback.inviteLink ? '✓ Copied!' : '📋 Copy Invite Link'}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Pending Moderator Invitations */}
            {pendingInvites.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)' }}>
                        ⏳ Pending Moderator Invitations ({pendingInvites.length})
                    </div>
                    <div style={{ display: 'grid', gap: '0.45rem' }}>
                        {pendingInvites.map(inv => (
                            <div
                                key={inv.token}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '0.6rem',
                                    flexWrap: 'wrap',
                                    padding: '0.55rem 0.8rem',
                                    borderRadius: '10px',
                                    background: 'hsl(var(--bg-card))',
                                    border: '1px solid hsl(var(--border))',
                                    fontSize: '0.8rem',
                                }}
                            >
                                <div style={{ minWidth: 0 }}>
                                    <strong style={{ color: 'hsl(var(--text-primary))' }}>{inv.email}</strong>
                                    {inv.userName && <span style={{ color: 'var(--muted)' }}> ({inv.userName})</span>}
                                    <div style={{ fontSize: '0.71rem', color: 'var(--muted)' }}>
                                        Expires {new Date(inv.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <button
                                        type="button"
                                        onClick={() => handleCopyLink(inv.inviteLink)}
                                        className="btn btn-secondary btn-sm"
                                        style={{ padding: '0.28rem 0.65rem', fontSize: '0.73rem', fontWeight: 750 }}
                                    >
                                        {copiedLink === inv.inviteLink ? '✓ Copied' : '📋 Copy Link'}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={busyId === inv.token}
                                        onClick={() => handleCancelInvite(inv.token, inv.email)}
                                        className="btn btn-sm"
                                        style={{
                                            padding: '0.28rem 0.65rem',
                                            fontSize: '0.73rem',
                                            fontWeight: 750,
                                            background: 'hsl(var(--danger) / 0.1)',
                                            color: 'hsl(var(--danger))',
                                            border: '1px solid hsl(var(--danger) / 0.25)',
                                        }}
                                    >
                                        {busyId === inv.token ? '...' : '✕ Cancel'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Active Moderators Quick List */}
            {activeModerators.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--muted)' }}>
                        🛡️ Active Moderators ({activeModerators.length})
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {activeModerators.map(mod => (
                            <div
                                key={mod.id}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.38rem 0.65rem',
                                    borderRadius: '999px',
                                    background: 'hsl(var(--bg-card))',
                                    border: '1px solid hsl(var(--border))',
                                    fontSize: '0.77rem',
                                }}
                            >
                                <span style={{ fontWeight: 800, color: 'hsl(var(--text-primary))' }}>
                                    🛡️ {mod.name || 'Moderator'}
                                </span>
                                <span style={{ color: 'var(--muted)' }}>({mod.email})</span>
                                <button
                                    type="button"
                                    disabled={busyId === mod.id}
                                    onClick={() => handleRevokeModerator(mod.id, mod.email)}
                                    title="Remove Moderator Access"
                                    style={{
                                        border: 'none',
                                        background: 'hsl(var(--danger) / 0.12)',
                                        color: 'hsl(var(--danger))',
                                        borderRadius: '999px',
                                        padding: '0.12rem 0.45rem',
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {busyId === mod.id ? '...' : 'Revoke'}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
