import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'

/**
 * Reads configured Admin Login IDs from environment variables:
 * - ADMIN_LOGIN_ID (primary)
 * - ADMIN_EMAIL (alias / fallback)
 * Supports comma-separated values (e.g. "admin@negobid.com,founder@negobid.com" or "admin").
 */
export function getConfiguredAdminLoginIds(): string[] {
    const raw = [process.env.ADMIN_LOGIN_ID, process.env.ADMIN_EMAIL]
        .filter(Boolean)
        .join(',')

    if (!raw.trim()) return []

    const seen = new Set<string>()
    for (const part of raw.split(',')) {
        const cleaned = part.trim().toLowerCase()
        if (cleaned) {
            seen.add(cleaned)
        }
    }
    return Array.from(seen)
}

/**
 * Checks whether a supplied login identifier (email or username) matches
 * the configured ADMIN_LOGIN_ID / ADMIN_EMAIL environment variable.
 */
export function isConfiguredAdminLoginId(identifier?: string | null): boolean {
    if (!identifier) return false
    const normalized = identifier.trim().toLowerCase()
    if (!normalized) return false

    const adminIds = getConfiguredAdminLoginIds()
    if (adminIds.length === 0) return false

    return adminIds.includes(normalized)
}

/**
 * Constant-time check against optional ADMIN_PASSWORD environment variable.
 */
export function matchesConfiguredAdminPassword(plainPassword: string): boolean {
    const envPass = process.env.ADMIN_PASSWORD
    if (!envPass || !envPass.trim() || !plainPassword) return false

    const expected = Buffer.from(envPass.trim(), 'utf8')
    const provided = Buffer.from(plainPassword, 'utf8')
    if (expected.length !== provided.length) return false

    return crypto.timingSafeEqual(expected, provided)
}

/**
 * Resolves an identifier to a canonical email + optional username for DB storage
 * when ADMIN_LOGIN_ID is a non-email username (e.g. "admin").
 */
export function resolveCanonicalAdminEmail(loginId: string): {
    email: string
    username: string | null
} {
    const clean = loginId.trim().toLowerCase()
    if (clean.includes('@')) {
        return { email: clean, username: null }
    }
    const safeUsername = clean.replace(/[^a-z0-9._-]/g, '') || 'admin'
    return {
        email: `${safeUsername}@negobid.com`,
        username: safeUsername,
    }
}

/**
 * Looks up a user by email OR username, and if the login ID matches ADMIN_LOGIN_ID / ADMIN_EMAIL:
 * 1. If the user does not exist yet AND ADMIN_PASSWORD is set and matches `plainPassword`,
 *    automatically bootstraps/creates the ADMIN user in PostgreSQL.
 * 2. If the user exists and matches `ADMIN_LOGIN_ID` / `ADMIN_EMAIL`, ensures their role is
 *    promoted to 'ADMIN' (and emailVerified = true) once credentials are validated (either via
 *    their stored bcrypt hash or via ADMIN_PASSWORD if set).
 */
export async function resolveUserWithEnvAdminSupport(
    loginIdentifier: string,
    plainPassword: string
): Promise<{
    user: Awaited<ReturnType<typeof prisma.user.findUnique>>
    authenticatedViaEnvPassword: boolean
}> {
    const cleanId = loginIdentifier.trim().toLowerCase()
    const isEnvAdmin = isConfiguredAdminLoginId(cleanId)

    let user = await prisma.user.findUnique({ where: { email: cleanId } })
    if (!user) {
        user = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: { equals: cleanId, mode: 'insensitive' } },
                    { username: { equals: cleanId, mode: 'insensitive' } },
                ],
            },
        })
    }

    // Also check canonical admin email if ADMIN_LOGIN_ID was configured as a username (e.g. "admin")
    if (!user && isEnvAdmin && !cleanId.includes('@')) {
        const { email: canonicalEmail } = resolveCanonicalAdminEmail(cleanId)
        user = await prisma.user.findFirst({
            where: { email: { equals: canonicalEmail, mode: 'insensitive' } },
        })
    }

    const envPasswordMatches = isEnvAdmin && matchesConfiguredAdminPassword(plainPassword)

    // Bootstrap missing admin account automatically when ADMIN_LOGIN_ID + ADMIN_PASSWORD match
    if (!user && isEnvAdmin && envPasswordMatches) {
        const { email: canonicalEmail, username } = resolveCanonicalAdminEmail(cleanId)
        const hashedPassword = await bcrypt.hash(plainPassword, 10)
        user = await prisma.user.create({
            data: {
                email: canonicalEmail,
                ...(username ? { username } : {}),
                name: 'NegoBid Admin',
                password: hashedPassword,
                role: 'ADMIN',
                emailVerified: true,
                bidCredits: 999,
            },
        })
        return { user, authenticatedViaEnvPassword: true }
    }

    if (user && isEnvAdmin) {
        const storedHashMatches = await bcrypt.compare(plainPassword, user.password)
        if (storedHashMatches || envPasswordMatches) {
            const updates: Record<string, unknown> = {}
            if (user.role !== 'ADMIN') updates.role = 'ADMIN'
            if (!user.emailVerified) {
                updates.emailVerified = true
                updates.emailVerifyToken = null
                updates.emailVerifyExpires = null
            }
            if (!storedHashMatches && envPasswordMatches) {
                updates.password = await bcrypt.hash(plainPassword, 10)
            }
            if (Object.keys(updates).length > 0) {
                user = await prisma.user.update({
                    where: { id: user.id },
                    data: updates,
                })
            }
            return { user, authenticatedViaEnvPassword: true }
        }
    }

    return { user, authenticatedViaEnvPassword: false }
}
