import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Seller Storefront Plans, Bid Credits & Buyer RFQ Pricing (₹0 to ₹499/mo)',
  description:
    'Start free on NegoBid with a ₹0 Business Storefront, Product Listings & 25 Starter Bid Credits, or scale your B2B catalog & RFQ bidding with Smart Seller (₹149/mo), Pro Seller (₹299/mo), Business Hub (₹499/mo), and ₹299 Bid Credit Packs.',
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
  keywords: [
    'negobid pricing',
    'negobid seller plans',
    'b2b marketplace plans india',
    'rfq bidding credits pricing',
    'verified seller storefront plans',
    'business product catalog plans india',
  ],
  alternates: {
    canonical: `${BASE_URL}/pricing`,
  },
  openGraph: {
    title: 'Seller Storefront Plans, Bid Credits & RFQ Pricing | NegoBid',
    description:
      'Post Buyer RFQs free forever, launch your Seller Business Storefront for ₹0, or scale product catalogs & RFQ bidding from ₹149/month at 0% commission.',
    url: `${BASE_URL}/pricing`,
    type: 'website',
    locale: 'en_IN',
    siteName: 'NegoBid',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Seller Storefront Plans, Bid Credits & RFQ Pricing | NegoBid',
    description:
      'Post Buyer RFQs free forever, launch your Seller Business Storefront for ₹0, or scale product catalogs & RFQ bidding from ₹149/month.',
  },
}

const pricingFaqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is NegoBid free for buyers posting requirement RFQs?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! Posting Buyer Requirements (RFQs), masking your phone number until shortlist/award, comparing seller bids side-by-side, sending structured counter-offers, and generating Proforma POs are ₹0 free forever with 0% commission.',
      },
    },
    {
      '@type': 'Question',
      name: 'What do sellers get on the ₹0 Starter Free plan?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Every new seller account gets a public Business Storefront (/seller/id), 25 complimentary RFQ Bid Credits, up to 4 concurrent live product/catalog listings (2 posts per 30 days), structured chat counter-offers, and 0% sales commission.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is included in Smart Seller (₹149/mo), Pro Seller (₹299/mo), and Business Hub (₹499/mo)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Smart Seller (₹149/mo) unlocks 25 active product listings, +40 RFQ Bid Credits, AI Catalog Copy & Image Studio, Privacy Shield, and 1 Featured Spotlight Boost. Pro Seller (₹299/mo) unlocks 75 active product listings, +100 RFQ Bid Credits, Pro Seller badge, priority B2B directory placement, and 5 Featured Boosts. Business Hub (₹499/mo) unlocks unlimited product catalog listings, +300 RFQ Bid Credits, Business Hub badge, multi-currency export quotes, and 15 Featured Boosts.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I top up RFQ Bid Credits without buying a monthly subscription?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. You can purchase a 25 RFQ Bid Credits Top-Up Pack for ₹299 one-time whenever you want to bid on additional live Buyer Requirement posts without upgrading your monthly catalog tier.',
      },
    },
  ],
}

const pricingServiceSchema = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'NegoBid Two-Way Seller Storefront & RFQ Bidding Plans',
  provider: {
    '@type': 'Organization',
    name: 'NegoBid',
    url: 'https://negobid.com',
  },
  areaServed: {
    '@type': 'Country',
    name: 'India',
  },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'NegoBid Seller Storefront & RFQ Bidding Plans',
    itemListElement: [
      {
        '@type': 'Offer',
        name: 'Starter Free Plan',
        price: '0',
        priceCurrency: 'INR',
        description:
          'Public Business Storefront, 25 Starter RFQ Bid Credits, up to 4 active product/RFQ listings, live counter-offers, and 0% deal commission.',
      },
      {
        '@type': 'Offer',
        name: 'Smart Seller Plan',
        price: '149',
        priceCurrency: 'INR',
        description:
          '25 active product listings, +40 RFQ Bid Credits, Smart Seller badge, AI Catalog Studio, Privacy Shield, and 1 Featured Boost/month.',
      },
      {
        '@type': 'Offer',
        name: 'Pro Seller Plan',
        price: '299',
        priceCurrency: 'INR',
        description:
          '75 active product listings, +100 RFQ Bid Credits, Pro Seller badge, priority Seller Directory placement, Proforma PO tools, and 5 Featured Boosts/month.',
      },
      {
        '@type': 'Offer',
        name: 'Business Hub Plan',
        price: '499',
        priceCurrency: 'INR',
        description:
          'Unlimited product catalog & RFQ listings, +300 RFQ Bid Credits, Business Hub badge, multi-currency export quotes, and 15 Featured Boosts/month.',
      },
      {
        '@type': 'Offer',
        name: '25 RFQ Bid Credits Pack',
        price: '299',
        priceCurrency: 'INR',
        description: 'One-time top-up pack adding 25 RFQ Bid Credits that never expire.',
      },
      {
        '@type': 'Offer',
        name: 'Featured Product / Urgent RFQ Spotlight Boost',
        price: '99',
        priceCurrency: 'INR',
        description: 'Pins an active product listing or buyer RFQ to the top Featured Spotlight feed.',
      },
    ],
  },
}

const pricingBreadcrumbSchema = getBreadcrumbSchema([
  { name: 'Home', item: `${BASE_URL}/` },
  { name: 'Pricing & Plans', item: `${BASE_URL}/pricing` },
])

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingBreadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingFaqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingServiceSchema) }}
      />
      {children}
    </>
  )
}
