import type { Metadata } from 'next'
import FaqClient from './FaqClient'
import { FAQ_DATA } from '@/lib/faq-data'
import { getFaqSchema, getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'FAQ – Frequently Asked Questions',
    description: 'Find fast answers to FAQs on MyAdsIndia. Learn how to post free ads, contact sellers safely, manage listings, and buy used items across India.',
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
    alternates: {
        canonical: 'https://myadsindia.com/faq',
    },
    openGraph: {
        title: 'FAQ – MyAdsIndia Help Center',
        description: 'Answers to the most common questions about using MyAdsIndia.',
        url: 'https://myadsindia.com/faq',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'FAQ – MyAdsIndia Help Center',
        description: 'Answers to the most common questions about using MyAdsIndia.',
    },
}

export default function FaqPage() {
    const allFaqs = FAQ_DATA.flatMap(cat => cat.items)
    const faqSchema = getFaqSchema(allFaqs)
    const breadcrumbSchema = getBreadcrumbSchema([
        { name: 'Home', item: `${BASE_URL}/` },
        { name: 'FAQ', item: `${BASE_URL}/faq` },
    ])

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
            />
            <FaqClient />
        </>
    )
}
