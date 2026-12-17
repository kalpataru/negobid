import { NextResponse } from 'next/server'
import {
  buildAllSitemapSections,
  buildUrlSetXml,
  SitemapPartName,
  SITEMAP_PARTS,
} from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: Request,
  context: { params: Promise<{ part: string }> }
) {
  const { part: rawPart } = await context.params
  const part = rawPart.replace(/\.xml$/i, '').toLowerCase() as SitemapPartName

  if (!SITEMAP_PARTS.includes(part)) {
    return new NextResponse('Sitemap part not found', { status: 404 })
  }

  const sections = await buildAllSitemapSections()
  const entries = sections[part] || []

  return new NextResponse(buildUrlSetXml(entries), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
      'X-Robots-Tag': 'noindex',
    },
  })
}
