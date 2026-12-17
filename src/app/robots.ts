import { MetadataRoute } from 'next'
import { getSitemapBaseUrl } from '@/lib/sitemap-data'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSitemapBaseUrl()
  const privatePaths = ['/dashboard/', '/api/', '/auth/reset-password', '/auth/verify-email']

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: privatePaths,
      },
      {
        userAgent: [
          'Googlebot',
          'Googlebot-Image',
          'Googlebot-Mobile',
          'Googlebot-News',
          'Googlebot-Video',
          'Storebot-Google',
          'Google-InspectionTool',
          'GoogleOther',
          'Google-Extended',
          'Bingbot',
          'AdIdxBot',
          'BingPreview',
          'msnbot',
          'Slurp',
          'DuckDuckBot',
          'Baiduspider',
          'Yandex',
          'YandexBot',
          'YandexImages',
          'Applebot',
          'Applebot-Extended',
          'facebookexternalhit',
          'Facebot',
          'Twitterbot',
          'LinkedInBot',
          'WhatsApp',
          'TelegramBot',
          'Discordbot',
          'Pinterestbot',
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-Web',
          'PerplexityBot',
          'Amazonbot',
        ],
        allow: '/',
        disallow: privatePaths,
      },
      {
        userAgent: ['Mediapartners-Google', 'AdsBot-Google', 'AdsBot-Google-Mobile'],
        allow: '/',
      },
    ],
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/sitemap-index.xml`],
  }
}
