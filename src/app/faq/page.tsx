import type { Metadata } from 'next'
import FaqClient from './FaqClient'
import { FAQ_DATA } from '@/lib/faq-data'
import { getFaqSchema, getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'FAQ – Seller Storefronts, Buyer RFQs & Deal Negotiation Help',
    description:
        'Clear answers on using NegoBid: how to list your business & product catalog, post masked-phone Buyer Requirements (RFQs), compare supplier bids, use Bid Credits, and close 0% commission B2B deals.',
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
        canonical: 'https://negobid.com/faq',
    },
    openGraph: {
        title: 'FAQ – NegoBid Help Center',
        description: 'Answers to the most common questions about using NegoBid.',
        url: 'https://negobid.com/faq',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'FAQ – NegoBid Help Center',
        description: 'Answers to the most common questions about using NegoBid.',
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
