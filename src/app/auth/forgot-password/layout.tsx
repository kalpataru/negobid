import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Forgot Password – Reset Account Access | MyAdsIndia',
    description: 'Reset your MyAdsIndia account password securely. Enter your registered email address to receive an instant password recovery link.',
    alternates: {
        canonical: 'https://myadsindia.com/auth/forgot-password',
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
        title: 'Forgot Password | MyAdsIndia',
        description: 'Reset your MyAdsIndia account password securely.',
        url: 'https://myadsindia.com/auth/forgot-password',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Forgot Password | MyAdsIndia',
        description: 'Reset your MyAdsIndia account password securely.',
    },
}

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
