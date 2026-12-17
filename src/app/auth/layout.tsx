import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Account Authentication | NegoBid',
    description:
        'Sign in or register on NegoBid to manage your Seller Business Storefront, Product Catalog, Buyer RFQs, and live B2B negotiations.',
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
