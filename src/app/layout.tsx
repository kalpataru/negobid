import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import ChatNotificationProvider from "@/components/chat-notification-provider";
import PwaInstallBanner from "@/components/pwa-install-banner";
import MobileBottomNav from "@/components/mobile-bottom-nav";
import CookieConsent from "@/components/cookie-consent";
import AnalyticsTracker from "@/components/analytics-tracker";
import CustomCodeInjector from "@/components/custom-code-injector";
import AdSenseRouteGuard from "@/components/adsense-route-guard";
import prisma from "@/lib/prisma";
import { getOrSetCache } from "@/lib/redis";
import { stripLegacyTrackersFromCustomCode } from "@/lib/code-injection-defaults";

import { BASE_URL, CORE_SEO_KEYWORDS, getOrganizationSchema, getWebSiteSchema } from "@/lib/seo";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ff6b00',
};

const baseUrl = BASE_URL;
const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim() || '';
const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || '';
const cfBeaconToken = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN?.trim() || '';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "NegoBid – Buyer Requirement Bidding & Verified Business Negotiation Marketplace",
    template: "%s | NegoBid",
  },
  description: "For Sellers: List your business, display products/services, bid on buyers' posted requirements, and grow your revenue and profit. For Buyers: Post your requirements to get bids or directly negotiate with trusted sellers for the lowest price and better quality.",
  applicationName: "NegoBid",
  manifest: '/manifest.json?v=6',
  icons: {
    icon: [
      { url: '/negobid-favicon-v3.svg?v=6', type: 'image/svg+xml' },
      { url: '/nb-favicon.ico?v=6', sizes: '48x48', type: 'image/x-icon' },
      { url: '/nb-favicon-32.png?v=6', sizes: '32x32', type: 'image/png' },
      { url: '/nb-favicon-48.png?v=6', sizes: '48x48', type: 'image/png' },
      { url: '/nb-icon-192.png?v=6', sizes: '192x192', type: 'image/png' },
      { url: '/nb-icon-512.png?v=6', sizes: '512x512', type: 'image/png' }
    ],
    shortcut: '/nb-favicon.ico?v=6',
    apple: [
      { url: '/nb-apple-touch-icon.png?v=6', sizes: '180x180', type: 'image/png' }
    ],
  },
  alternates: {
    types: {
      'application/rss+xml': [{ url: '/rss.xml', title: 'NegoBid Latest RFQs & Businesses RSS Feed' }]
    }
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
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
    }
  },
  keywords: CORE_SEO_KEYWORDS,
  openGraph: {
    title: 'NegoBid – List Products, Bid on Requirements & Buy at Lowest Price',
    description: 'Sellers list their business, display products/services & bid on buyer requirements to grow revenue and profit. Buyers get bids or negotiate directly with trusted sellers.',
    url: `${baseUrl}/`,
    siteName: 'NegoBid',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: `${baseUrl}/negobid-mark-v3.png`,
        width: 512,
        height: 512,
        alt: 'NegoBid Official Marketplace Logo'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NegoBid – Buyer Requirement Bidding & Verified Business Marketplace',
    description: 'Post RFQs to invite competitive seller bids or list your business for direct inquiries and structured negotiation.',
    images: [`${baseUrl}/negobid-mark-v3.png`],
    creator: '@NegoBid',
    site: '@NegoBid'
  }
};

interface LayoutSystemSettings {
  adsEnabled: boolean;
  customHeaderCode: string;
  customFooterCode: string;
  customHeaderEnabled: boolean;
  customFooterEnabled: boolean;
}

const DEFAULT_LAYOUT_SETTINGS: LayoutSystemSettings = {
  adsEnabled: true,
  customHeaderCode: '',
  customFooterCode: '',
  customHeaderEnabled: true,
  customFooterEnabled: true,
};

async function getCachedLayoutSettings(): Promise<LayoutSystemSettings> {
  try {
    return await getOrSetCache<LayoutSystemSettings>('system:layout_settings', 900, async () => {
      const timeout = new Promise<LayoutSystemSettings>((res) =>
        setTimeout(() => res(DEFAULT_LAYOUT_SETTINGS), 850)
      );
      const query = prisma.systemSetting
        .findMany({
          where: {
            key: {
              in: [
                'google_ads_enabled',
                'custom_header_code',
                'custom_footer_code',
                'custom_header_enabled',
                'custom_footer_enabled',
              ],
            },
          },
        })
        .then((rows) => {
          const map = new Map(rows.map((r) => [r.key, r.value]));
          const sanitizedHeader = stripLegacyTrackersFromCustomCode(map.get('custom_header_code'));
          const sanitizedFooter = stripLegacyTrackersFromCustomCode(map.get('custom_footer_code'));
          return {
            adsEnabled: map.get('google_ads_enabled') !== 'false',
            customHeaderCode: sanitizedHeader,
            customFooterCode: sanitizedFooter,
            customHeaderEnabled: map.get('custom_header_enabled') !== 'false',
            customFooterEnabled: map.get('custom_footer_enabled') !== 'false',
          };
        })
        .catch(() => DEFAULT_LAYOUT_SETTINGS);

      return await Promise.race([query, timeout]);
    });
  } catch {
    return DEFAULT_LAYOUT_SETTINGS;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const layoutSettings = await getCachedLayoutSettings();
  const adsEnabled = layoutSettings.adsEnabled;

  const organizationSchema = getOrganizationSchema(baseUrl);
  const websiteSchema = getWebSiteSchema(baseUrl);

  return (
    <html lang="en" data-theme="light">
      <head>
        {/* Preconnect & DNS Prefetch to accelerate CDN assets and tracking */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
        <link rel="preconnect" href="https://static.cloudflareinsights.com" />

        {/* Google Analytics 4 (GA4) with Google Consent Mode v2 default state */}
        {gaId && (
          <>
            <Script
              id="google-consent-default"
              strategy="beforeInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  (function(){
                    var c = 'granted';
                    try {
                      if (localStorage.getItem('cookie_consent') === 'essential') c = 'denied';
                    } catch(e) {}
                    gtag('consent', 'default', {
                      ad_storage: c,
                      ad_user_data: c,
                      ad_personalization: c,
                      analytics_storage: c,
                      wait_for_update: 500
                    });
                  })();
                `
              }}
            />
            <Script
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            />
            <Script
              id="google-gtag-init"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', { page_path: window.location.pathname });
                `
              }}
            />
          </>
        )}
        {/* Google Search Favicon Guidelines Standard (Multiple of 48px square) */}
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />

        {/* RSS Feed for Fast Search Engine Discovery */}
        <link rel="alternate" type="application/rss+xml" title="NegoBid RFQs, Sellers & Products RSS Feed" href="/rss.xml" />

        <meta name="theme-color" content="#ff6b00" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="NegoBid" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />

        {/* Global Schema.org JSON-LD (Search Site Name, Sitelinks Searchbox & Logo Recognition) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />

        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('negobid_ui_theme');var t=(s==='dark')?'dark':'light';document.documentElement.setAttribute('data-theme',t);if(t==='dark'){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}})();`
          }}
        />
        {adsenseClientId && (
          <meta name="google-adsense-account" content={adsenseClientId} />
        )}
        {/* Admin Custom Header Code Injection (<head>) */}
        {layoutSettings.customHeaderEnabled && layoutSettings.customHeaderCode && (
          <CustomCodeInjector html={layoutSettings.customHeaderCode} location="head" />
        )}
      </head>
      <body className={`${inter.variable} ${plusJakarta.variable} ${geistMono.variable}`}>
        <a href="#main-content" className="skip-to-main-link">
          Skip to main content
        </a>
        <ChatNotificationProvider>
          <AdSenseRouteGuard />
          <AnalyticsTracker />
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Navbar />
            <main id="main-content" tabIndex={-1} style={{ flex: 1, outline: 'none' }}>{children}</main>
            <Footer />
          </div>
          <PwaInstallBanner />
          <MobileBottomNav />
          <CookieConsent />
        </ChatNotificationProvider>

        {/* Cloudflare Web Analytics */}
        {cfBeaconToken && (
          <Script
            id="cloudflare-web-analytics"
            strategy="lazyOnload"
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: cfBeaconToken })}
          />
        )}
        {/* End Cloudflare Web Analytics */}

        {/* Admin Custom Footer Code Injection (Before </body>) */}
        {layoutSettings.customFooterEnabled && layoutSettings.customFooterCode && (
          <CustomCodeInjector html={layoutSettings.customFooterCode} location="footer" />
        )}
      </body>
    </html>
  );
}
