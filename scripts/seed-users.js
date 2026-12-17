const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    const password = await bcrypt.hash('pass@123', 10)

    const users = [
        { email: 'kalpataru.mallick@gmail.com', name: 'Admin User', role: 'ADMIN' },
        { email: 'kalpa@gmail.com', name: 'Moderator User', role: 'MODERATOR' },
        { email: 'kalpa1@gmail.com', name: 'Standard User', role: 'USER' },
    ]

    for (const u of users) {
        const user = await prisma.user.upsert({
            where: { email: u.email },
            update: {
                role: u.role,
                password: password,
                name: u.name
            },
            create: {
                email: u.email,
                name: u.name,
                password: password,
                role: u.role,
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
