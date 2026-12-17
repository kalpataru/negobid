import { redirect } from 'next/navigation'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { adHasRealImage } from '@/lib/image-helper'
import { cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'
import {
  detectPhoneOrUrlInAd,
  evaluateListingSafety,
  isParasiteSeoOrFakeAdSpam,
} from '@/lib/scam-filter'
import { getActiveAdWhere } from '@/lib/ad-quality'
import { BUYER_GUIDES } from '@/lib/buyer-guides-data'
import AdminAdSenseAuditClient, {
  type FlaggedAdAuditItem,
  type FlagReasonCode,
  type AdSenseReadinessSummary,
} from '@/components/admin/admin-adsense-audit-client'

export const dynamic = 'force-dynamic'

const SEO_BACKLINK_SPAM_REGEX =
  /\b(guest\s*post|do-?follow\s*backlink|buy\s*backlinks?|seo\s*rank(ing)?\s*service|link\s*building\s*package|pbn\s*links?|casino\s*bonus|online\s*betting\s*id|cricket\s*betting|instant\s*personal\s*loan\s*without\s*cibil|guaranteed\s*first\s*page\s*google)\b/i

function hasKeywordStuffing(text: string): boolean {
  if (!text) return false
  const commaCount = (text.match(/,/g) || []).length
  const words = text.trim().split(/\s+/).filter(Boolean).length
  if (words >= 15 && commaCount >= 10 && commaCount / words > 0.28) {
    return true
  }
  return false
}

export default async function AdminAdSenseAuditPage() {
  const session = await getSession()
  if (!session) redirect('/auth/login')
  if (session.role !== 'ADMIN') redirect('/dashboard')

  let activeAds: Array<{
    id: string
    slug: string | null
    title: string
    description: string
    category: string
    city: string | null
    state: string | null
    locality: string | null
    images: string
    isFeatured: boolean
    createdAt: Date
    user: { name: string | null; email: string; role: string }
  }> = []

  try {
    activeAds = await prisma.ad.findMany({
      where: getActiveAdWhere(),
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        category: true,
        city: true,
        state: true,
        locality: true,
        images: true,
        isFeatured: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 1500,
    })
  } catch (err) {
    console.error('Error loading active ads for AdSense audit:', err)
  }

  // Count duplicate normalized titles across active ads
  const titleFrequency = new Map<string, number>()
  for (const ad of activeAds) {
    const normTitle = ad.title.trim().toLowerCase().replace(/\s+/g, ' ')
    if (normTitle) {
      titleFrequency.set(normTitle, (titleFrequency.get(normTitle) || 0) + 1)
    }
  }

  const activeCategories = new Set<string>()
  const activeCities = new Set<string>()
  const flaggedItems: FlaggedAdAuditItem[] = []
  let qualityActiveAds = 0
  let highSeverityCount = 0

  for (const ad of activeAds) {
    if (ad.category) activeCategories.add(ad.category.trim().toLowerCase())
    if (ad.city) activeCities.add(ad.city.trim().toLowerCase())

    const cleanBody = cleanDescriptionWithoutSpecs(ad.description).replace(/\s+/g, ' ').trim()
    const words = cleanBody ? cleanBody.split(/\s+/).filter(Boolean).length : 0
    const isAutoFallback = /located in .+\. Contact seller for more information and price inquiry\.?$/i.test(
      cleanBody
    )
    const hasImg = adHasRealImage(ad.images)
    const phoneOrUrl = detectPhoneOrUrlInAd({
      title: ad.title,
      description: cleanBody,
      locality: ad.locality || '',
    })
    const safety = evaluateListingSafety(ad.title, cleanBody)
    const combinedText = `${ad.title} ${cleanBody}`
    const isSeoSpam =
      SEO_BACKLINK_SPAM_REGEX.test(combinedText) ||
      hasKeywordStuffing(cleanBody) ||
      isParasiteSeoOrFakeAdSpam(ad.title, cleanBody)
    const normTitle = ad.title.trim().toLowerCase().replace(/\s+/g, ' ')
    const isDuplicateTitle = (titleFrequency.get(normTitle) || 0) > 1
    const isStaffOrBoosted =
      ad.isFeatured || ad.user.role === 'ADMIN' || ad.user.role === 'MODERATOR'

    const reasons: FlagReasonCode[] = []
    if (phoneOrUrl.hasUrl) reasons.push('EXTERNAL_URL')
    if (isSeoSpam) reasons.push('SEO_SPAM')
    if (safety.riskScore >= 50) reasons.push('SAFETY_RISK')
    if (!hasImg) reasons.push('NO_IMAGE')
    if (words < 25 || isAutoFallback) reasons.push('THIN_CONTENT')
    if (isDuplicateTitle) reasons.push('DUPLICATE_TITLE')

    if (reasons.length === 0) {
      qualityActiveAds++
    } else {
      const isHigh =
        reasons.includes('EXTERNAL_URL') ||
        reasons.includes('SEO_SPAM') ||
        reasons.includes('SAFETY_RISK') ||
        reasons.includes('NO_IMAGE')
      if (isHigh) highSeverityCount++

      flaggedItems.push({
        id: ad.id,
        slug: ad.slug,
        title: ad.title,
        category: ad.category,
        city: ad.city,
        state: ad.state,
        wordCount: words,
        hasRealImage: hasImg,
        isFeatured: ad.isFeatured,
        createdAt: ad.createdAt.toISOString(),
        sellerName: ad.user.name || 'Seller',
        sellerEmail: ad.user.email,
        snippet: cleanBody.length > 220 ? `${cleanBody.slice(0, 217)}...` : cleanBody,
        detectedMatches: phoneOrUrl.matches,
        reasons,
        severity: isHigh ? 'HIGH' : 'MEDIUM',
      })
    }
  }

  // Sort HIGH severity first
  flaggedItems.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'HIGH' ? -1 : 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  // Readiness Score out of 100:
  // - 40 pts for Technical Safeguards & Editorial Guides (already fixed in codebase!)
  // - 35 pts for Quality Active Ad Volume (scaled 0..50 quality ads)
  // - 25 pts for Cleanliness (penalized by high-severity spam & thin ratio)
  const volumePts = Math.min(35, Math.round((qualityActiveAds / 50) * 35))
  const spamPenalty = Math.min(25, highSeverityCount * 4 + Math.round((flaggedItems.length - highSeverityCount) * 1.5))
  const cleanlinessPts = Math.max(0, 25 - spamPenalty)
  const readinessScore = Math.min(100, 40 + volumePts + cleanlinessPts)

  const summary: AdSenseReadinessSummary = {
    totalActiveAds: activeAds.length,
    qualityActiveAds,
    flaggedActiveAds: flaggedItems.length,
    highSeverityCount,
    activeCategoriesCount: activeCategories.size,
    activeCitiesCount: activeCities.size,
    publishedGuidesCount: BUYER_GUIDES.length,
    readinessScore,
  }

  return (
    <div className="container" style={{ maxWidth: '1120px', padding: '1.75rem 1rem 4rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.1rem',
        }}
      >
        <Link
          href="/dashboard/admin"
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: '999px', fontWeight: 800, fontSize: '0.78rem' }}
        >
          &larr; Back to Admin Command Center
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link
            href="/guides"
            target="_blank"
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px', fontWeight: 750, fontSize: '0.76rem' }}
          >
            📘 View Buyer Guides ↗
          </Link>
          <Link
            href="/sitemap.xml"
            target="_blank"
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px', fontWeight: 750, fontSize: '0.76rem' }}
          >
            🗺️ Inspect Sitemap ↗
          </Link>
        </div>
      </div>

      <AdminAdSenseAuditClient summary={summary} initialItems={flaggedItems} />
    </div>
  )
}
