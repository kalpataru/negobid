'use client'

import { useActionState } from 'react'
import { acceptModeratorInviteAction } from '@/app/actions/auth'

export default function AcceptModeratorForm({
    token,
    email,
    userExists,
    existingUserName,
    invitedBy,
}: {
    token: string
    email: string
    userExists: boolean
    existingUserName?: string | null
    invitedBy?: string
}) {
    const [state, dispatch, isPending] = useActionState(acceptModeratorInviteAction, null)

    return (
        <form action={dispatch} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input type="hidden" name="token" value={token} />

            {state?.error && (
                <div
                    role="alert"
                    style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        background: 'hsl(var(--danger) / 0.12)',
                        border: '1.5px solid hsl(var(--danger) / 0.3)',
                        color: 'hsl(var(--danger))',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                    }}
                >
                    ⚠️ {state.error}
                </div>
            )}

            <div
                style={{
                    padding: '0.9rem 1.05rem',
                    borderRadius: '12px',
                    background: 'hsl(215 90% 50% / 0.08)',
                    border: '1px solid hsl(215 90% 50% / 0.25)',
                    fontSize: '0.84rem',
                    lineHeight: 1.55,
                    color: 'hsl(var(--text-primary))',
                }}
            >
                <div>
                    <strong>Invited Email:</strong> {email}
                </div>
                {invitedBy && (
                    <div style={{ color: 'var(--muted)', fontSize: '0.78rem', marginTop: '0.2rem' }}>
                        Invited by {invitedBy}
                    </div>
                )}
            </div>

            {userExists ? (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.55 }}>
                    Hi <strong>{existingUserName || email}</strong>! Your MyAdsIndia account was found. Click the button below to upgrade your account to an official <strong>Moderator</strong>.
                </p>
            ) : (
                <>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                        No existing account was found for <strong>{email}</strong>. Enter your name and choose a password below to create your Moderator account immediately:
                    </p>

                    <div>
                        <label htmlFor="mod-name" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 700 }}>
                            Full Name
                        </label>
                        <input
                            id="mod-name"
                            name="name"
                            type="text"
                            required
                            placeholder="Enter your full name"
                        />
                    </div>

                    <div>
                        <label htmlFor="mod-password" style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 700 }}>
                            Create Password (min 6 characters)
                        </label>
                        <input
                            id="mod-password"
                            name="password"
                            type="password"
                            required
                            minLength={6}
                            placeholder="••••••••"
                        />
                    </div>
                </>
            )}

            <button
                type="submit"
                disabled={isPending}
                className="btn btn-primary"
                style={{
                    width: '100%',
                    padding: '0.82rem 1rem',
                    fontWeight: 850,
                    fontSize: '0.94rem',
                    borderRadius: '12px',
                }}
            >
                {isPending ? '⏳ Activating Moderator Access...' : '🛡️ Accept Moderator Invitation'}
            </button>
        </form>
    )
}
