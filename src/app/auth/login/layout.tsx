import type { Metadata } from 'next'
import { BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: {
        absolute: 'Sign In to NegoBid – Manage Storefront, RFQs & Bids | NegoBid',
    },
    description:
        'Sign in to your NegoBid account to manage your Seller Business Storefront, Product Catalog, Buyer Requirement RFQs, supplier bids, and live negotiations.',
    alternates: {
        canonical: `${BASE_URL}/auth/login`,
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    openGraph: {
        title: 'Sign In to Your Account – Seller Storefront & RFQ Bidding | NegoBid',
        description:
            'Sign in to your NegoBid account to manage products, submit supplier bids on buyer RFQs, and negotiate live deals.',
        url: `${BASE_URL}/auth/login`,
        siteName: 'NegoBid',
        locale: 'en_IN',
        type: 'website',
        images: [
            {
                url: `${BASE_URL}/negobid-mark-v2.png`,
                width: 512,
                height: 512,
                alt: 'NegoBid Login',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Sign In to Your Account | NegoBid',
        description: 'Sign in to manage your Seller Storefront, Product Listings, and Buyer RFQs on NegoBid.',
        images: [`${BASE_URL}/negobid-mark-v2.png`],
    },
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
