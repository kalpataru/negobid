const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const email = process.argv[2]
    if (!email) {
        console.log('Please provide email: node scripts/make-admin.js <email>')
        return
    }

    const user = await prisma.user.update({
        where: { email },
        data: { role: 'ADMIN' },
    })

    console.log(`User ${user.email} is now an ADMIN`)
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
