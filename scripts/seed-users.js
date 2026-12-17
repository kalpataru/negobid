const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    const rawAdminId = (
        process.env.ADMIN_LOGIN_ID ||
        process.env.ADMIN_EMAIL ||
        'admin@negobid.com'
    )
        .split(',')[0]
        .trim()
        .toLowerCase()

    const adminEmail = rawAdminId.includes('@') ? rawAdminId : `${rawAdminId}@negobid.com`
    const adminPasswordPlain = (process.env.ADMIN_PASSWORD || 'pass@123').trim()
    const defaultPasswordHash = await bcrypt.hash('pass@123', 10)
    const adminPasswordHash = await bcrypt.hash(adminPasswordPlain, 10)

    const users = [
        {
            email: adminEmail,
            username: rawAdminId.includes('@') ? undefined : rawAdminId,
            name: 'NegoBid Admin',
            role: 'ADMIN',
            passwordHash: adminPasswordHash,
        },
        {
            email: 'moderator@negobid.com',
            name: 'NegoBid Moderator',
            role: 'MODERATOR',
            passwordHash: defaultPasswordHash,
        },
        {
            email: 'buyer@negobid.com',
            name: 'Demo Buyer & Seller',
            role: 'USER',
            passwordHash: defaultPasswordHash,
        },
    ]

    for (const u of users) {
        const user = await prisma.user.upsert({
            where: { email: u.email },
            update: {
                role: u.role,
                password: u.passwordHash,
                name: u.name,
                emailVerified: true,
                ...(u.username ? { username: u.username } : {}),
            },
            create: {
                email: u.email,
                name: u.name,
                password: u.passwordHash,
                role: u.role,
                emailVerified: true,
                ...(u.username ? { username: u.username } : {}),
            },
        })
        console.log(`User ${user.email} with role ${user.role} is ready.`)
    }
}

main()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
