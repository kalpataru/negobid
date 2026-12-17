const { execSync } = require('child_process')

console.log('[DB-SYNC] Starting automatic database schema synchronization check...')

const dbUrl = process.env.DATABASE_URL || ''
if (!dbUrl) {
    console.warn('[DB-SYNC] ⚠️ Warning: DATABASE_URL is not set. Skipping schema synchronization.')
    process.exit(0)
}

try {
    console.log('[DB-SYNC] Synchronizing Prisma schema to PostgreSQL database...')
    // Execute prisma db push to ensure all tables, columns, and indexes exist
    execSync('npx prisma db push --skip-generate --accept-data-loss', {
        stdio: 'inherit',
        timeout: 45000,
        env: process.env
    })
    console.log('[DB-SYNC] ✅ PostgreSQL schema synchronized successfully!')
} catch (err) {
    console.warn('[DB-SYNC] ⚠️ Notice: Automatic schema push encountered an issue:')
    console.warn(err.message || err)
    console.warn('[DB-SYNC] Server will continue starting. You can diagnose database status at /api/db-check.')
}
