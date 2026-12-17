import prisma from '@/lib/prisma'
import Link from 'next/link'
import AcceptModeratorForm from './accept-moderator-form'

export const dynamic = 'force-dynamic'

export default async function AcceptModeratorPage({
    searchParams,
}: {
    searchParams: Promise<{ token?: string }>
}) {
    const { token: rawToken } = await searchParams
    const token = (rawToken || '').trim()

    if (!token) {
        return (
            <div className="card auth-form-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>⚠️</div>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 850, marginBottom: '0.4rem' }}>
                    Invalid Invitation Link
                </h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                    This moderator invitation link is missing a security token. Please use the full link sent to your email.
                </p>
                <Link href="/auth/login" className="btn btn-primary" style={{ width: '100%', fontWeight: 800 }}>
                    Go to Sign In
                </Link>
            </div>
        )
    }

    let inviteData: {
        email: string
        invitedBy?: string
        expiresAt?: string
    } | null = null

    try {
        const row = await prisma.systemSetting.findUnique({
            where: { key: `mod_invite_${token}` },
        })
        if (row?.value) {
            inviteData = JSON.parse(row.value)
        }
    } catch {
        inviteData = null
    }

    const isExpired = Boolean(
        inviteData?.expiresAt && new Date(inviteData.expiresAt).getTime() < Date.now()
    )

    if (!inviteData?.email || isExpired) {
        return (
            <div className="card auth-form-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>{isExpired ? '⏰' : '🛡️'}</div>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 850, marginBottom: '0.4rem' }}>
                    {isExpired ? 'Invitation Expired' : 'Invitation Unavailable'}
                </h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                    {isExpired
                        ? 'This moderator invitation link has expired (valid for 7 days). Please ask the Admin to send a fresh invitation.'
                        : 'This moderator invitation has already been accepted, cancelled, or is invalid.'}
                </p>
                <Link href="/auth/login" className="btn btn-primary" style={{ width: '100%', fontWeight: 800 }}>
                    Sign In to Dashboard
                </Link>
            </div>
        )
    }

    let existingUser: { id: string; name: string | null } | null = null
    try {
        existingUser = await prisma.user.findFirst({
            where: { email: { equals: inviteData.email.trim().toLowerCase(), mode: 'insensitive' } },
            select: { id: true, name: true },
        })
    } catch {
        existingUser = null
    }

    return (
        <div className="card auth-form-card">
            <div style={{ textAlign: 'center', marginBottom: '1.15rem' }}>
                <div
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.2rem 0.7rem',
                        borderRadius: '999px',
                        background: 'rgba(37, 99, 235, 0.12)',
                        color: '#2563eb',
                        fontSize: '0.73rem',
                        fontWeight: 850,
                        marginBottom: '0.5rem',
                    }}
                >
                    <span>🛡️</span>
                    <span>Official Moderator Invitation</span>
                </div>
                <h1 style={{ margin: '0 0 0.3rem 0', fontSize: '1.5rem', fontWeight: 900 }}>
                    Join Moderation Team
                </h1>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.86rem' }}>
                    Accept your invitation to review &amp; moderate listings on MyAdsIndia
                </p>
            </div>

            <AcceptModeratorForm
                token={token}
                email={inviteData.email}
                userExists={Boolean(existingUser)}
                existingUserName={existingUser?.name}
                invitedBy={inviteData.invitedBy}
            />
        </div>
    )
}
