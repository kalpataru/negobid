import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function DashboardRootPage() {
    const session = await getSession().catch(() => null)

    if (!session) {
        redirect('/auth/login')
    }

    if (session.role === 'ADMIN') {
        redirect('/dashboard/moderator?tab=pending')
    }

    if (session.role === 'MODERATOR') {
        redirect('/dashboard/moderator?tab=pending')
    }

    redirect('/dashboard/user')
}
