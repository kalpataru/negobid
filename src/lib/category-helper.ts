import prisma from '@/lib/prisma'
import { getOrSetCache } from '@/lib/redis'
import { getActiveAdWhere } from '@/lib/ad-quality'
import {
    CATEGORIES,
    rankCategoriesByAdsAndDemand,
    type RankedSidebarCategory,
} from '@/lib/categories-data'

export async function getSidebarCategoriesWithCounts(): Promise<{
    categories: RankedSidebarCategory[]
    totalActiveAds: number
}> {
    try {
        return await getOrSetCache<{
            categories: RankedSidebarCategory[]
            totalActiveAds: number
        }>('home:categories-sidebar-v4', 180, async () => {
            const [dbCategories, groupedCounts] = await Promise.all([
                prisma.category
                    .findMany({
                        select: { name: true },
                    })
                    .catch(() => []),
                prisma.ad
                    .groupBy({
                        by: ['category'],
                        _count: { _all: true },
                        where: getActiveAdWhere(),
                    })
                    .catch(() => []),
            ])

            const countMap = new Map<string, number>()
            let totalActiveAds = 0
            for (const item of groupedCounts) {
                if (item.category) {
                    countMap.set(item.category.trim().toLowerCase(), item._count._all)
                    totalActiveAds += item._count._all
                }
            }

            const dbNames = dbCategories.map(c => c.name)
            const categories = rankCategoriesByAdsAndDemand(
                dbNames.length > 0 ? dbNames : CATEGORIES,
                countMap
            )

            return {
                categories,
                totalActiveAds,
            }
        })
    } catch (err) {
        console.error('Error building ranked sidebar categories:', err)
        return {
            categories: rankCategoriesByAdsAndDemand(CATEGORIES, new Map()),
            totalActiveAds: 0,
        }
    }
}

export async function getActiveCategories(): Promise<string[]> {
    const { categories } = await getSidebarCategoriesWithCounts()
    return categories.map(c => c.name)
}
