import { redirect } from 'next/navigation'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { CATEGORIES as DEFAULT_CATEGORIES } from '@/lib/seo'
import { getCategoryImageLibrary } from '@/lib/category-images'
import { getAiModerationConfig } from '@/lib/ai-moderation'
import { adHasRealImage } from '@/lib/image-helper'
import AdminCategoryImagesClient, {
    type NoImageAdQueueItem,
} from '@/components/admin/admin-category-images-client'

export const dynamic = 'force-dynamic'

export default async function AdminCategoryImagesPage({
    searchParams,
}: {
    searchParams?: Promise<{ tab?: string }>
}) {
    const session = await getSession()
    if (!session) redirect('/auth/login')
    if (session.role !== 'ADMIN') redirect('/dashboard')

    const params = searchParams ? await searchParams : {}
    const rawTab = params.tab
    const initialTab: 'library' | 'ai' | 'upload' | 'unpublished' =
        rawTab === 'ai' || rawTab === 'upload' || rawTab === 'unpublished' ? rawTab : 'library'

    const images = await getCategoryImageLibrary({ includeInactive: true })

    let dbCategories: string[] = []
    let noImageAds: NoImageAdQueueItem[] = []
    let hasActiveGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim())
    let hasActiveOpenAiKey = Boolean(process.env.OPENAI_API_KEY?.trim())

    try {
        const [cats, candidateAds, aiConfig] = await Promise.all([
            prisma.category.findMany({ select: { name: true }, orderBy: { name: 'asc' } }),
            prisma.ad.findMany({
                where: {
                    status: { in: ['UNPUBLISHED', 'PENDING'] },
                    deletedAt: null,
                },
                select: {
                    id: true,
                    slug: true,
                    title: true,
                    category: true,
                    city: true,
                    state: true,
                    price: true,
                    status: true,
                    images: true,
                    createdAt: true,
                    user: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
                take: 80,
            }),
            getAiModerationConfig(),
        ])

        dbCategories = cats.map(c => c.name).filter(Boolean)
        hasActiveGeminiKey =
            hasActiveGeminiKey ||
            aiConfig.slots.some(s => s.enabled && s.provider === 'gemini' && s.apiKey?.trim())
        hasActiveOpenAiKey =
            hasActiveOpenAiKey ||
            aiConfig.slots.some(s => s.enabled && s.provider === 'openai' && s.apiKey?.trim())

        noImageAds = candidateAds
            .filter(ad => !adHasRealImage(ad.images))
            .map(ad => ({
                id: ad.id,
                slug: ad.slug,
                title: ad.title,
                category: ad.category || 'Other',
                city: ad.city,
                state: ad.state,
                price: ad.price || 0,
                status: ad.status,
                createdAt: ad.createdAt.toISOString(),
                sellerName: ad.user?.name || 'Seller',
                sellerEmail: ad.user?.email || '',
            }))
    } catch (err) {
        console.error('[AdminCategoryImagesPage] Fallback mode:', err)
    }

    const mergedCategories = Array.from(new Set([...DEFAULT_CATEGORIES, ...dbCategories]))

    return (
        <div className="animate-slide-up admin-page-stack">
            <div className="admin-exec-header">
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1rem',
                    }}
                >
                    <div>
                        <div
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                padding: '0.18rem 0.65rem',
                                borderRadius: '9999px',
                                background: 'hsl(var(--primary) / 0.14)',
                                color: 'hsl(var(--primary))',
                                fontSize: '0.72rem',
                                fontWeight: 850,
                                marginBottom: '0.35rem',
                            }}
                        >
                            <span>🖼️</span>
                            <span>Category Media &amp; AI Studio</span>
                        </div>
                        <h1
                            style={{
                                fontSize: 'clamp(1.25rem, 3vw, 1.7rem)',
                                fontWeight: 900,
                                marginBottom: '0.18rem',
                                letterSpacing: '-0.03em',
                                color: 'hsl(var(--text-primary))',
                            }}
                        >
                            Category Images &amp; AI Image Generator
                        </h1>
                        <p style={{ color: 'var(--muted)', fontSize: '0.82rem', margin: 0 }}>
                            Manage professional category images, edit or reassign categories, upload new visuals, generate studio photos with AI models, and attach images to unpublished user ads.
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                        <Link
                            href="/dashboard/admin/categories"
                            className="btn btn-outline btn-sm"
                            style={{ fontWeight: 800 }}
                        >
                            🏷️ Categories &amp; Cities
                        </Link>
                        <Link
                            href="/dashboard/moderator?tab=all"
                            className="btn btn-outline btn-sm"
                            style={{ fontWeight: 800 }}
                        >
                            📋 Manage All Ads
                        </Link>
                    </div>
                </div>
            </div>

            <AdminCategoryImagesClient
                initialImages={images}
                categories={mergedCategories}
                noImageAds={noImageAds}
                hasActiveGeminiKey={hasActiveGeminiKey}
                hasActiveOpenAiKey={hasActiveOpenAiKey}
                initialTab={initialTab}
            />
        </div>
    )
}
