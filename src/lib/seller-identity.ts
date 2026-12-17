import prisma from '@/lib/prisma'
import { getOrSetCache } from '@/lib/redis'
import { resolveSellerIdentityTier, SellerIdentityTier } from '@/lib/seller-badge-meta'

/**
 * Enriches an array of ad records with `sellerTier` ('ADMIN' | 'BUSINESS_HUB' | 'PRO_SELLER' | 'SMART_SELLER' | 'FREE')
 * using a cached map of active seller plans so browse/home/detail pages do not execute repeated SystemSetting queries.
 */
async function getCachedSellerPlanMap(): Promise<Map<string, string>> {
  const entries = await getOrSetCache<[string, string][]>('system:all_seller_plans_v1', 120, async () => {
    const rows = await prisma.systemSetting.findMany({
      where: { key: { startsWith: 'user_plan_' } },
      select: { key: true, value: true },
    })
    const pairs: [string, string][] = []
    for (const row of rows) {
      const uid = row.key.replace(/^user_plan_/, '')
      try {
        const parsed = JSON.parse(row.value)
        if (parsed?.planType) {
          pairs.push([uid, String(parsed.planType)])
        }
      } catch {
        // ignore malformed setting
      }
    }
    return pairs
  }).catch(() => [] as [string, string][])

  return new Map(entries)
}

export async function attachSellerIdentitiesToAds<T extends Record<string, any>>(
  ads: T[]
): Promise<(T & { sellerTier: SellerIdentityTier })[]> {
  if (!ads || ads.length === 0) return []

  const planByUserId = await getCachedSellerPlanMap()

  return ads.map(ad => {
    const uid = ad.user?.id || ad.userId || ''
    const role = ad.user?.role || null
    const savedPlan = uid ? planByUserId.get(uid) || null : null
    return {
      ...ad,
      sellerTier: resolveSellerIdentityTier(role, savedPlan),
    }
  })
}

export async function getUserSellerTier(
  userId?: string | null,
  role?: string | null
): Promise<SellerIdentityTier> {
  if (role === 'ADMIN') return 'ADMIN'
  if (role === 'MODERATOR') return 'MODERATOR'
  if (!userId) return resolveSellerIdentityTier(role, null)

  try {
    const planMap = await getCachedSellerPlanMap()
    return resolveSellerIdentityTier(role, planMap.get(userId) || null)
  } catch {
    // ignore
  }
  return resolveSellerIdentityTier(role, null)
}
