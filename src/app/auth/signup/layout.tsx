import type { Metadata } from 'next'
import { BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: {
        absolute: 'Create Free Account – Seller Storefront & Buyer RFQ Bidding | NegoBid',
    },
    description:
        'Create your free NegoBid account to launch a Seller Business Storefront with 25 complimentary RFQ Bid Credits, list products, or post Buyer Requirements to get competitive supplier quotes.',
    alternates: {
        canonical: `${BASE_URL}/auth/signup`,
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
        title: 'Create Free Account – Seller Storefront & Buyer RFQ Bidding | NegoBid',
        description:
            'Join NegoBid free to list your business & products, bid on live buyer RFQs, and negotiate deals at 0% commission.',
        url: `${BASE_URL}/auth/signup`,
        siteName: 'NegoBid',
        locale: 'en_IN',
        type: 'website',
        images: [
            {
                url: `${BASE_URL}/negobid-mark-v2.png`,
                width: 512,
                height: 512,
                alt: 'Create Free Account on NegoBid',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Create Free Account | NegoBid',
        description: 'Launch your free Business Storefront or post Buyer RFQs on NegoBid.',
        images: [`${BASE_URL}/negobid-mark-v2.png`],
    },
}

export default function SignupLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
