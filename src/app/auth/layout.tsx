import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Account Authentication | MyAdsIndia',
    description: 'Sign in or register for MyAdsIndia to manage your classified advertisements and messages.',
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
