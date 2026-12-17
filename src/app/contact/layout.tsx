import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    title: 'Contact Us & Help',
    description: 'Contact the NegoBid support team. Get assistance with your Seller Business Storefront, Product Catalog, Buyer Requirement RFQs, Bid Credits, or B2B partnerships.',
    alternates: {
        canonical: 'https://negobid.com/contact',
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
        title: 'Contact Us & Help | NegoBid',
        description: 'Need help with your Seller Storefront, Buyer RFQ, or account? Reach out to our NegoBid customer support team.',
        url: 'https://negobid.com/contact',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Contact Us & Help | NegoBid',
        description: 'Need help with your Seller Storefront, Buyer RFQ, or account? Reach out to our NegoBid customer support team.',
    },
}

const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact NegoBid Support',
    description: 'Contact the NegoBid customer support and compliance team.',
    url: `${BASE_URL}/contact`,
}

const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Home', item: `${BASE_URL}/` },
    { name: 'Contact Us', item: `${BASE_URL}/contact` },
])

export default function ContactLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            {children}
        </>
    )
}
