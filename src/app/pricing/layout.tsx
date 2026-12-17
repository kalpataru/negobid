import type { Metadata } from 'next'
import { getBreadcrumbSchema, BASE_URL } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Free Ad Posting Site Plans & Seller Pricing (₹0 Free to ₹499/mo)',
  description:
    'Post free ads on MyAdsIndia (₹0 Starter Free plan) or scale with Smart Seller (₹149/mo), Pro Seller (₹299/mo), Business Hub (₹499/mo), and ₹99 Featured Spotlight Boosts across India.',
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
    'free ad posting sites in india',
    'ads posting site',
    'free classified site',
    'post free ads',
    'post ads',
    'free ads',
    'post free classified ads india',
    'myadsindia subscription plans',
    'seller plans classifieds india',
    'featured ad boost india',
    'free online classifieds membership',
  ],
  alternates: {
    canonical: `${BASE_URL}/pricing`,
  },
  openGraph: {
    title: 'Seller Plans & Pricing | MyAdsIndia',
    description:
      'List personal items free (4 live ads, 2 posts per 30 days) or upgrade to Smart Seller (₹149/mo), Pro Seller (₹299/mo), or Business Hub (₹499/mo).',
    url: `${BASE_URL}/pricing`,
    type: 'website',
    locale: 'en_IN',
    siteName: 'MyAdsIndia',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Seller Plans & Pricing | MyAdsIndia',
    description:
      'List personal items free (4 live ads, 2 posts per 30 days) or upgrade to Smart, Pro, or Business seller plans from ₹149/month.',
  },
}

const pricingFaqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is MyAdsIndia really free to start selling?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! Starter Free is ₹0 forever and includes up to 2 classified ads every 30 days, up to 4 live listings at once, up to 6 photos per ad, 90-day validity, and direct buyer inquiries via in-app chat at 0% commission.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is included in Smart Seller (₹149/mo), Pro Seller (₹299/mo), and Business Hub (₹499/mo)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Smart Seller (₹149/mo) gives 15 posts/30d, max 25 active ads, up to 8 HD photos/ad, AI Ad Studio, and 1 free boost. Pro Seller (₹299/mo) gives 40 posts/30d, max 75 active ads, up to 9 HD photos/ad, AI Ad Studio, 5 free boosts, and a Pro badge. Business Hub (₹499/mo) unlocks unlimited monthly and active ads, up to 10 HD photos/ad, AI Ad Studio, and 15 free boosts.',
      },
    },
    {
      '@type': 'Question',
      name: 'How can I hide my address and personal details from public listings?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can unlock the Address & Personal Details Privacy Shield for a one-time ₹99 pass, or get it included free with Smart Seller (₹149/mo), Pro Seller (₹299/mo), or Business Hub (₹499/mo) to hide your exact locality address, phone number, real name, and public profile link.',
      },
    },
    {
      '@type': 'Question',
      name: 'How much do I save with the 20% Annual Plan discount?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Annual billing gives 20% off every paid plan: Smart Seller is ₹119/mo (₹1,428/yr), Pro Seller is ₹239/mo (₹2,868/yr), and Business Hub is ₹399/mo (₹4,788/yr).',
      },
    },
  ],
}

const pricingServiceSchema = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'MyAdsIndia Free Classifieds & Seller Subscription Plans',
  provider: {
    '@type': 'Organization',
    name: 'MyAdsIndia',
    url: 'https://myadsindia.com',
  },
  areaServed: {
    '@type': 'Country',
    name: 'India',
  },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'MyAdsIndia 4-Tier Seller Plans',
    itemListElement: [
      {
        '@type': 'Offer',
        name: 'Starter Free Plan',
        price: '0',
        priceCurrency: 'INR',
        description: '2 ads per 30 days, max 4 live ads, up to 6 photos per ad, free live ad views, and 0% sales commission.',
      },
      {
        '@type': 'Offer',
        name: 'Smart Seller Plan',
        price: '149',
        priceCurrency: 'INR',
        description: '15 ads per 30 days, max 25 active ads, up to 8 HD photos per ad, AI Ad Studio, and 1 free boost ad.',
      },
      {
        '@type': 'Offer',
        name: 'Pro Seller Plan',
        price: '299',
        priceCurrency: 'INR',
        description: '40 ads per 30 days, max 75 active ads, up to 9 HD photos per ad, AI Ad Studio, 5 free boost ads, and Pro Seller badge.',
      },
      {
        '@type': 'Offer',
        name: 'Business Hub Plan',
        price: '499',
        priceCurrency: 'INR',
        description: 'Unlimited monthly and active ads, up to 10 HD photos per ad, 15 free boost ads, Business badge, and priority pan-India visibility.',
      },
      {
        '@type': 'Offer',
        name: 'Single-Post Featured Spotlight Boost',
        price: '99',
        priceCurrency: 'INR',
        description: 'Pins an active listing to Featured Spotlight at the top of category and city results.',
      },
    ],
  },
}

const pricingBreadcrumbSchema = getBreadcrumbSchema([
  { name: 'Home', item: `${BASE_URL}/` },
  { name: 'Pricing Plans', item: `${BASE_URL}/pricing` },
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
