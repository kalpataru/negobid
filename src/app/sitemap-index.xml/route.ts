import { NextResponse } from 'next/server'
import { SITEMAP_PARTS, buildAllSitemapSections } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const sections = await buildAllSitemapSections()
  const lastmodIso = sections.generatedAt.toISOString()

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SITEMAP_PARTS.map(
  part => `  <sitemap>
    <loc>${sections.baseUrl}/sitemaps/${part}.xml</loc>
    <lastmod>${lastmodIso}</lastmod>
  </sitemap>`
).join('\n')}
</sitemapindex>`

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
      'X-Robots-Tag': 'noindex',
    },
  })
}
