import type { Metadata } from 'next'
import { BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: {
        absolute: 'Create Free Account & Post Classified Ads in India | MyAdsIndia',
    },
    description:
        'Create your free MyAdsIndia account to post classified ads and buy or sell used cars, bikes, mobiles, electronics, flats, furniture, and jobs across India.',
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
        title: 'Create Free Account & Post Classified Ads in India | MyAdsIndia',
        description:
            'Join MyAdsIndia for free to post classified ads and connect directly with local buyers and sellers across 36 Indian states.',
        url: `${BASE_URL}/auth/signup`,
        siteName: 'MyAdsIndia',
        locale: 'en_IN',
        type: 'website',
        images: [
            {
                url: `${BASE_URL}/logo-icon.png`,
                width: 1024,
                height: 1024,
                alt: 'Create Free Account on MyAdsIndia',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Create Free Account & Post Classified Ads in India | MyAdsIndia',
        description: 'Join MyAdsIndia to post free classified ads across India.',
        images: [`${BASE_URL}/logo-icon.png`],
    },
}

export default function SignupLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
