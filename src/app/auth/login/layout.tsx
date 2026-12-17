import type { Metadata } from 'next'
import { BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: {
        absolute: 'My Ads Login – Manage Your Listings & Post Free Ads | MyAdsIndia',
    },
    description:
        'Sign in to MyAdsIndia (My Ads) to view my ads, post free classified ads, manage listings, reply to buyer inquiries, chat live, and renew ads across India.',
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
        title: 'Login to Your Account – Manage & Post Free Ads | MyAdsIndia',
        description:
            'Sign in to your MyAdsIndia account to manage your free classified listings and connect directly with buyers across India.',
        url: `${BASE_URL}/auth/login`,
        siteName: 'MyAdsIndia',
        locale: 'en_IN',
        type: 'website',
        images: [
            {
                url: `${BASE_URL}/logo-icon.png`,
                width: 1024,
                height: 1024,
                alt: 'MyAdsIndia Login',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Login to Your Account – Manage & Post Free Ads | MyAdsIndia',
        description: 'Sign in to manage your free classified listings on MyAdsIndia.',
        images: [`${BASE_URL}/logo-icon.png`],
    },
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
