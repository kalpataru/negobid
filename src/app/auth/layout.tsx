import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Account Authentication | NegoBid',
    description: 'Sign in or register for NegoBid to manage your classified advertisements and messages.',
    robots: {
        index: false,
        follow: false,
        googleBot: {
            index: false,
            follow: false,
        },
    },
}

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="auth-page-shell">
            <div className="auth-card-wrap">
                {children}
            </div>
        </div>
    )
}
