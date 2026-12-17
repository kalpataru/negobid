import { NextResponse } from 'next/server'
import { buildAllSitemapSections, buildUrlSetXml } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const sections = await buildAllSitemapSections()
  const xml = buildUrlSetXml(sections.all)

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
      'X-Robots-Tag': 'noindex',
    },
  })
}
