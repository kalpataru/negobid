'use client'

import { useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
    AI_IMAGE_MODEL_OPTIONS,
    type CategoryLibraryImage,
} from '@/lib/category-image-shared'
import {
    addCategoryLibraryImagesAction,
    adminAssignImageToAdAction,
    deleteCategoryLibraryImageAction,
    generateAdminCategoryImagesAction,
    generateAiImageForAd,
    restoreDefaultCategoryImagesAction,
    updateCategoryLibraryImageAction,
} from '@/app/actions/admin'
import { compressImage } from '@/lib/image-compressor'

export interface NoImageAdQueueItem {
    id: string
    slug: string | null
    title: string
    category: string
    city: string | null
    state: string | null
    price: number
    status: string
    createdAt: string
    sellerName: string
    sellerEmail: string
}

interface AdminCategoryImagesClientProps {
    initialImages: CategoryLibraryImage[]
    categories: string[]
    noImageAds: NoImageAdQueueItem[]
    hasActiveGeminiKey: boolean
    hasActiveOpenAiKey: boolean
    initialTab?: 'library' | 'ai' | 'upload' | 'unpublished'
}

const QUICK_AI_INSTRUCTION_CHIPS = [
    'Bright natural daylight, clean Indian modern setting',
    'Studio product lighting, soft neutral background, sharp focus',
    'Wide-angle architectural shot, warm golden hour tone',
    'High contrast editorial look, shallow depth of field',
    'Tidy showroom presentation, realistic textures, 4:3 framing',
]

export default function AdminCategoryImagesClient({
    initialImages,
    categories,
    noImageAds,
    hasActiveGeminiKey,
    hasActiveOpenAiKey,
    initialTab = 'library',
}: AdminCategoryImagesClientProps) {
    const router = useRouter()
    const [activeTab, setActiveTab] = useState<'library' | 'ai' | 'upload' | 'unpublished'>(
        initialTab
    )
    const [images, setImages] = useState<CategoryLibraryImage[]>(initialImages)
    const [queueAds, setQueueAds] = useState<NoImageAdQueueItem[]>(noImageAds)
    const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
    const [isPending, startTransition] = useTransition()

    // ── Tab 1: Library Filter & Edit States ──
    const [filterCategory, setFilterCategory] = useState<string>('ALL')
    const [filterSource, setFilterSource] = useState<'ALL' | 'builtin' | 'uploaded' | 'ai'>('ALL')
    const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'HIDDEN'>('ALL')
    const [searchQuery, setSearchQuery] = useState<string>('')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editTitle, setEditTitle] = useState<string>('')
    const [editCategory, setEditCategory] = useState<string>('')
    const [editUrl, setEditUrl] = useState<string>('')

    // ── Tab 2: AI Generator Studio States ──
    const [aiCategory, setAiCategory] = useState<string>(categories[0] || 'Real Estate')
    const [aiModel, setAiModel] = useState<string>('auto')
    const [aiTitle, setAiTitle] = useState<string>('')
    const [aiInstructions, setAiInstructions] = useState<string>('')
    const [aiCount, setAiCount] = useState<number>(1)
    const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false)
    const [recentAiResults, setRecentAiResults] = useState<CategoryLibraryImage[]>([])

    // ── Tab 3: Upload New Category Images States ──
    const [uploadCategory, setUploadCategory] = useState<string>(categories[0] || 'Real Estate')
    const [uploadTitle, setUploadTitle] = useState<string>('')
    const [directImageUrl, setDirectImageUrl] = useState<string>('')
    const [isUploadingFiles, setIsUploadingFiles] = useState<boolean>(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // ── Tab 4: Unpublished Ads Queue Per-Ad Controls ──
    const [adSelectedImgMap, setAdSelectedImgMap] = useState<Record<string, string>>({})
    const [adAiModelMap, setAdAiModelMap] = useState<Record<string, string>>({})
    const [adAiPromptMap, setAdAiPromptMap] = useState<Record<string, string>>({})
    const [adSaveToLibMap, setAdSaveToLibMap] = useState<Record<string, boolean>>({})
    const [busyAdId, setBusyAdId] = useState<string | null>(null)

    const categoryCounts = useMemo(() => {
        const map: Record<string, number> = {}
        for (const img of images) {
            map[img.category] = (map[img.category] || 0) + 1
        }
        return map
    }, [images])

    const filteredImages = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        return images.filter(img => {
            if (filterCategory !== 'ALL' && img.category !== filterCategory) return false
            if (filterSource !== 'ALL' && img.source !== filterSource) return false
            if (filterStatus === 'ACTIVE' && !img.isActive) return false
            if (filterStatus === 'HIDDEN' && img.isActive) return false
            if (
                q &&
                !img.title.toLowerCase().includes(q) &&
                !img.category.toLowerCase().includes(q) &&
                !(img.aiModel || '').toLowerCase().includes(q)
            ) {
                return false
            }
            return true
        })
    }, [images, filterCategory, filterSource, filterStatus, searchQuery])

    const startEditing = (img: CategoryLibraryImage) => {
        setEditingId(img.id)
        setEditTitle(img.title)
        setEditCategory(img.category)
        setEditUrl(img.url)
    }

    const handleSaveEdit = (id: string) => {
        setBanner(null)
        startTransition(async () => {
            const res = await updateCategoryLibraryImageAction({
                id,
                title: editTitle,
                category: editCategory,
                url: editUrl,
            })
            if (!res.ok) {
                setBanner({ tone: 'err', text: res.error || 'Failed to update image.' })
                return
            }
            setImages(prev =>
                prev.map(it =>
                    it.id === id
                        ? {
                              ...it,
                              title: editTitle.trim() || it.title,
                              category: editCategory || it.category,
                              url: editUrl.trim() || it.url,
                          }
                        : it
                )
            )
            setEditingId(null)
            setBanner({ tone: 'ok', text: 'Updated category image details & category assignment.' })
            router.refresh()
        })
    }

    const handleQuickReassign = (id: string, nextCategory: string) => {
        setBanner(null)
        startTransition(async () => {
            const res = await updateCategoryLibraryImageAction({
                id,
                category: nextCategory,
            })
            if (!res.ok) {
                setBanner({ tone: 'err', text: res.error || 'Failed to reassign category.' })
                return
            }
            setImages(prev =>
                prev.map(it => (it.id === id ? { ...it, category: nextCategory } : it))
            )
            setBanner({
                tone: 'ok',
                text: `Reassigned image to "${nextCategory}".`,
            })
            router.refresh()
        })
    }

    const handleToggleActive = (img: CategoryLibraryImage) => {
        const nextActive = !img.isActive
        setBanner(null)
        startTransition(async () => {
            const res = await updateCategoryLibraryImageAction({
                id: img.id,
                isActive: nextActive,
            })
            if (!res.ok) {
                setBanner({ tone: 'err', text: res.error || 'Failed to update visibility.' })
                return
            }
            setImages(prev =>
                prev.map(it => (it.id === img.id ? { ...it, isActive: nextActive } : it))
            )
            setBanner({
                tone: 'ok',
                text: nextActive
                    ? `"${img.title}" is now visible in user category pickers.`
                    : `"${img.title}" is now hidden from user selection.`,
            })
            router.refresh()
        })
    }

    const handleDeleteImage = (img: CategoryLibraryImage) => {
        if (
            typeof window !== 'undefined' &&
            !window.confirm(`Delete "${img.title}" from ${img.category}?`)
        ) {
            return
        }
        setBanner(null)
        startTransition(async () => {
            const res = await deleteCategoryLibraryImageAction(img.id)
            if (!res.ok) {
                setBanner({ tone: 'err', text: res.error || 'Failed to delete image.' })
                return
            }
            setImages(prev => prev.filter(it => it.id !== img.id))
            setRecentAiResults(prev => prev.filter(it => it.id !== img.id))
            setBanner({ tone: 'ok', text: `Deleted "${img.title}" from the category library.` })
            router.refresh()
        })
    }

    const handleRestoreDefaults = () => {
        setBanner(null)
        startTransition(async () => {
            const res = await restoreDefaultCategoryImagesAction()
            if (!res.ok) {
                setBanner({ tone: 'err', text: res.error || 'Could not restore defaults.' })
                return
            }
            const fresh = await fetch('/api/category-images?includeInactive=true', {
                cache: 'no-store',
            })
                .then(r => r.json())
                .catch(() => null)
            if (fresh?.ok && Array.isArray(fresh.images)) {
                setImages(fresh.images)
            }
            setBanner({
                tone: 'ok',
                text:
                    res.restoredCount && res.restoredCount > 0
                        ? `Restored ${res.restoredCount} deleted default category image(s).`
                        : 'All built-in category images are already present.',
            })
            router.refresh()
        })
    }

    // ── AI Professional Image Generator Handler ──
    const handleGenerateCategoryAi = async (e: React.FormEvent) => {
        e.preventDefault()
        if (isGeneratingAi) return
        setBanner(null)
        setIsGeneratingAi(true)

        try {
            const res = await generateAdminCategoryImagesAction({
                category: aiCategory,
                selectedModel: aiModel,
                title: aiTitle.trim() || undefined,
                additionalInstructions: aiInstructions.trim() || undefined,
                count: aiCount,
            })

            if (!res.ok || !res.generated || res.generated.length === 0) {
                setBanner({
                    tone: 'err',
                    text: res.error || 'Failed to generate AI category image.',
                })
                return
            }

            setImages(prev => [...res.generated!, ...prev])
            setRecentAiResults(prev => [...res.generated!, ...prev])
            setBanner({
                tone: 'ok',
                text: `Generated ${res.generated.length} professional AI image(s) for "${aiCategory}" via ${res.providerUsed || aiModel} and added to the library!`,
            })
            router.refresh()
        } catch (err: any) {
            setBanner({
                tone: 'err',
                text: err?.message || 'Network timeout during AI image generation.',
            })
        } finally {
            setIsGeneratingAi(false)
        }
    }

    // ── Multi-File Upload & Direct URL Handler ──
    const handleUploadFiles = async (files: FileList | null) => {
        if (!files || files.length === 0 || isUploadingFiles) return
        setBanner(null)
        setIsUploadingFiles(true)

        try {
            const uploadedUrls: string[] = []
            for (const rawFile of Array.from(files)) {
                const isSvg =
                    rawFile.type === 'image/svg+xml' || rawFile.name.toLowerCase().endsWith('.svg')
                const readyFile = isSvg
                    ? rawFile
                    : await compressImage(rawFile, 1280, 1280, 0.85)

                const fd = new FormData()
                fd.append('file', readyFile)
                fd.append('purpose', 'category_library')

                const resp = await fetch('/api/upload', {
                    method: 'POST',
                    body: fd,
                })
                const data = await resp.json()
                if (!resp.ok || !data?.url) {
                    throw new Error(data?.error || `Failed to upload ${rawFile.name}`)
                }
                uploadedUrls.push(data.url)
            }

            const saveRes = await addCategoryLibraryImagesAction({
                urls: uploadedUrls,
                category: uploadCategory,
                title: uploadTitle.trim() || `${uploadCategory} Studio Photo`,
            })

            if (!saveRes.ok || !saveRes.added) {
                throw new Error(saveRes.error || 'Could not save uploaded images to library.')
            }

            setImages(prev => [...saveRes.added!, ...prev])
            setUploadTitle('')
            if (fileInputRef.current) fileInputRef.current.value = ''
            setBanner({
                tone: 'ok',
                text: `Uploaded and assigned ${saveRes.added.length} new image(s) to "${uploadCategory}".`,
            })
            router.refresh()
        } catch (err: any) {
            setBanner({
                tone: 'err',
                text: err?.message || 'Error uploading image files.',
            })
        } finally {
            setIsUploadingFiles(false)
        }
    }

    const handleAddDirectUrl = (e: React.FormEvent) => {
        e.preventDefault()
        const clean = directImageUrl.trim()
        if (!clean) return
        setBanner(null)
        startTransition(async () => {
            const res = await addCategoryLibraryImagesAction({
                urls: [clean],
                category: uploadCategory,
                title: uploadTitle.trim() || `${uploadCategory} Showcase`,
            })
            if (!res.ok || !res.added) {
                setBanner({ tone: 'err', text: res.error || 'Could not add image URL.' })
                return
            }
            setImages(prev => [...res.added!, ...prev])
            setDirectImageUrl('')
            setUploadTitle('')
            setBanner({
                tone: 'ok',
                text: `Added image to "${uploadCategory}".`,
            })
            router.refresh()
        })
    }

    // ── Tab 4: Unpublished Ads Queue Handlers ──
    const handleAssignLibraryImageToAd = async (
        ad: NoImageAdQueueItem,
        imageUrl: string,
        publishNow: boolean
    ) => {
        if (!imageUrl || busyAdId) return
        setBanner(null)
        setBusyAdId(ad.id)
        try {
            const res = await adminAssignImageToAdAction({
                adId: ad.id,
                imageUrl,
                publishNow,
            })
            if (!res.ok) {
                setBanner({ tone: 'err', text: res.error || 'Could not attach image to ad.' })
                return
            }
            setQueueAds(prev => prev.filter(item => item.id !== ad.id))
            setBanner({
                tone: 'ok',
                text: publishNow
                    ? `Attached image to "${ad.title}" and published it LIVE!`
                    : `Attached image to "${ad.title}" (kept unpublished).`,
            })
            router.refresh()
        } finally {
            setBusyAdId(null)
        }
    }

    const handleUploadCustomImageForAd = async (
        ad: NoImageAdQueueItem,
        file: File | undefined,
        publishNow: boolean
    ) => {
        if (!file || busyAdId) return
        setBanner(null)
        setBusyAdId(ad.id)
        try {
            const compressed = file.name.toLowerCase().endsWith('.svg')
                ? file
                : await compressImage(file, 1280, 1280, 0.85)
            const fd = new FormData()
            fd.append('file', compressed)
            const up = await fetch('/api/upload', { method: 'POST', body: fd })
            const upData = await up.json()
            if (!up.ok || !upData?.url) {
                throw new Error(upData?.error || 'Upload failed')
            }
            const res = await adminAssignImageToAdAction({
                adId: ad.id,
                imageUrl: upData.url,
                publishNow,
            })
            if (!res.ok) {
                throw new Error(res.error || 'Could not attach uploaded photo')
            }
            setQueueAds(prev => prev.filter(item => item.id !== ad.id))
            setBanner({
                tone: 'ok',
                text: publishNow
                    ? `Uploaded custom photo for "${ad.title}" and published it LIVE!`
                    : `Uploaded custom photo for "${ad.title}".`,
            })
            router.refresh()
        } catch (err: any) {
            setBanner({ tone: 'err', text: err?.message || 'Failed to upload image for ad.' })
        } finally {
            setBusyAdId(null)
        }
    }

    const handleAiGenerateForAd = async (ad: NoImageAdQueueItem, publishNow: boolean) => {
        if (busyAdId) return
        setBanner(null)
        setBusyAdId(ad.id)
        try {
            const res = await generateAiImageForAd(ad.id, {
                selectedModel: adAiModelMap[ad.id] || 'auto',
                additionalInstructions: adAiPromptMap[ad.id] || undefined,
                publishNow,
                alsoSaveToLibrary: Boolean(adSaveToLibMap[ad.id]),
            })
            if (!res.ok || !res.imageUrl) {
                setBanner({
                    tone: 'err',
                    text: res.error || 'Failed to generate AI image for ad.',
                })
                return
            }
            if (adSaveToLibMap[ad.id]) {
                const fresh = await fetch('/api/category-images?includeInactive=true', {
                    cache: 'no-store',
                })
                    .then(r => r.json())
                    .catch(() => null)
                if (fresh?.ok && Array.isArray(fresh.images)) {
                    setImages(fresh.images)
                }
            }
            setQueueAds(prev => prev.filter(item => item.id !== ad.id))
            setBanner({
                tone: 'ok',
                text: publishNow
                    ? `AI-generated image via ${res.providerUsed} for "${ad.title}" and published it LIVE!`
                    : `AI-generated image via ${res.providerUsed} attached to "${ad.title}".`,
            })
            router.refresh()
        } finally {
            setBusyAdId(null)
        }
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Top Mode Tabs */}
            <div
                className="card"
                style={{
                    padding: '0.65rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    alignItems: 'center',
                }}
            >
                <button
                    type="button"
                    onClick={() => setActiveTab('library')}
                    className={`btn btn-sm ${activeTab === 'library' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ fontWeight: 800, borderRadius: '10px' }}
                >
                    🖼️ Image Library ({images.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('ai')}
                    className={`btn btn-sm ${activeTab === 'ai' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ fontWeight: 800, borderRadius: '10px' }}
                >
                    ✨ AI Image Generator
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className={`btn btn-sm ${activeTab === 'upload' ? 'btn-primary' : 'btn-outline'}`}
                    style={{ fontWeight: 800, borderRadius: '10px' }}
                >
                    📤 Upload New Images
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('unpublished')}
                    className={`btn btn-sm ${activeTab === 'unpublished' ? 'btn-primary' : 'btn-outline'}`}
                    style={{
                        fontWeight: 800,
                        borderRadius: '10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                    }}
                >
                    <span>📥 Unpublished Ads Waiting for Image</span>
                    <span
                        style={{
                            padding: '0.1rem 0.48rem',
                            borderRadius: '9999px',
                            fontSize: '0.72rem',
                            fontWeight: 900,
                            background:
                                queueAds.length > 0
                                    ? 'hsl(38 95% 50% / 0.22)'
                                    : 'hsl(var(--border))',
                            color:
                                queueAds.length > 0
                                    ? 'hsl(28 90% 34%)'
                                    : 'hsl(var(--text-muted))',
                        }}
                    >
                        {queueAds.length}
                    </span>
                </button>
            </div>

            {/* Feedback Banner */}
            {banner && (
                <div
                    style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '12px',
                        fontSize: '0.84rem',
                        fontWeight: 750,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        background:
                            banner.tone === 'ok'
                                ? 'hsl(142 70% 45% / 0.12)'
                                : 'hsl(var(--danger) / 0.12)',
                        border:
                            banner.tone === 'ok'
                                ? '1px solid hsl(142 70% 45% / 0.35)'
                                : '1px solid hsl(var(--danger) / 0.35)',
                        color:
                            banner.tone === 'ok'
                                ? 'hsl(142 76% 26%)'
                                : 'hsl(var(--danger))',
                    }}
                >
                    <span>
                        {banner.tone === 'ok' ? '✅ ' : '⚠️ '}
                        {banner.text}
                    </span>
                    <button
                        type="button"
                        onClick={() => setBanner(null)}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight: 900,
                            color: 'inherit',
                        }}
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* ── TAB 1: CATEGORY IMAGE LIBRARY MANAGER ── */}
            {activeTab === 'library' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div
                        className="card"
                        style={{
                            padding: '1rem',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                            gap: '0.75rem',
                            alignItems: 'end',
                        }}
                    >
                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    marginBottom: '0.3rem',
                                    color: 'var(--muted)',
                                }}
                            >
                                Filter by Category
                            </label>
                            <select
                                className="input"
                                value={filterCategory}
                                onChange={e => setFilterCategory(e.target.value)}
                            >
                                <option value="ALL">All Categories ({images.length})</option>
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>
                                        {cat} ({categoryCounts[cat] || 0})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    marginBottom: '0.3rem',
                                    color: 'var(--muted)',
                                }}
                            >
                                Image Source
                            </label>
                            <select
                                className="input"
                                value={filterSource}
                                onChange={e => setFilterSource(e.target.value as any)}
                            >
                                <option value="ALL">All Sources</option>
                                <option value="builtin">Built-in Studio</option>
                                <option value="uploaded">Admin Uploaded</option>
                                <option value="ai">AI Generated</option>
                            </select>
                        </div>

                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    marginBottom: '0.3rem',
                                    color: 'var(--muted)',
                                }}
                            >
                                Visibility
                            </label>
                            <select
                                className="input"
                                value={filterStatus}
                                onChange={e => setFilterStatus(e.target.value as any)}
                            >
                                <option value="ALL">Active &amp; Hidden</option>
                                <option value="ACTIVE">Active Only</option>
                                <option value="HIDDEN">Hidden Only</option>
                            </select>
                        </div>

                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    marginBottom: '0.3rem',
                                    color: 'var(--muted)',
                                }}
                            >
                                Search Title / Category
                            </label>
                            <input
                                type="text"
                                className="input"
                                placeholder="Search images..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                onClick={handleRestoreDefaults}
                                disabled={isPending}
                                className="btn btn-outline btn-sm"
                                style={{ fontWeight: 750, width: '100%' }}
                                title="Restore any deleted built-in category studio images"
                            >
                                ♻️ Restore Deleted Built-ins
                            </button>
                        </div>
                    </div>

                    {filteredImages.length === 0 ? (
                        <div
                            className="card"
                            style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--muted)' }}
                        >
                            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🖼️</div>
                            <p style={{ fontWeight: 750, margin: 0 }}>
                                No category images match the selected filter.
                            </p>
                        </div>
                    ) : (
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
                                gap: '1rem',
                            }}
                        >
                            {filteredImages.map(img => {
                                const isEditing = editingId === img.id
                                return (
                                    <div
                                        key={img.id}
                                        className="card"
                                        style={{
                                            padding: '0.75rem',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.65rem',
                                            opacity: img.isActive ? 1 : 0.65,
                                        }}
                                    >
                                        <div
                                            style={{
                                                position: 'relative',
                                                aspectRatio: '4 / 3',
                                                borderRadius: '10px',
                                                overflow: 'hidden',
                                                background: '#0f172a',
                                                border: '1px solid hsl(var(--border))',
                                            }}
                                        >
                                            <img
                                                src={img.url}
                                                alt={img.title}
                                                loading="lazy"
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                    display: 'block',
                                                }}
                                            />
                                            <div
                                                style={{
                                                    position: 'absolute',
                                                    top: '0.45rem',
                                                    left: '0.45rem',
                                                    display: 'flex',
                                                    gap: '0.35rem',
                                                    flexWrap: 'wrap',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        padding: '0.16rem 0.5rem',
                                                        borderRadius: '9999px',
                                                        fontSize: '0.68rem',
                                                        fontWeight: 850,
                                                        background:
                                                            img.source === 'ai'
                                                                ? 'rgba(124, 58, 237, 0.9)'
                                                                : img.source === 'uploaded'
                                                                  ? 'rgba(2, 132, 199, 0.9)'
                                                                  : 'rgba(15, 23, 42, 0.82)',
                                                        color: '#ffffff',
                                                    }}
                                                >
                                                    {img.source === 'ai'
                                                        ? `✨ AI${img.aiModel ? ` • ${img.aiModel}` : ''}`
                                                        : img.source === 'uploaded'
                                                          ? '📤 Uploaded'
                                                          : '🎨 Studio'}
                                                </span>
                                                {!img.isActive && (
                                                    <span
                                                        style={{
                                                            padding: '0.16rem 0.5rem',
                                                            borderRadius: '9999px',
                                                            fontSize: '0.68rem',
                                                            fontWeight: 850,
                                                            background: 'rgba(220, 38, 38, 0.9)',
                                                            color: '#ffffff',
                                                        }}
                                                    >
                                                        Hidden
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {isEditing ? (
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: '0.5rem',
                                                }}
                                            >
                                                <input
                                                    type="text"
                                                    className="input"
                                                    value={editTitle}
                                                    onChange={e => setEditTitle(e.target.value)}
                                                    placeholder="Image title"
                                                    style={{ fontSize: '0.8rem' }}
                                                />
                                                <select
                                                    className="input"
                                                    value={editCategory}
                                                    onChange={e => setEditCategory(e.target.value)}
                                                    style={{ fontSize: '0.8rem' }}
                                                >
                                                    {categories.map(cat => (
                                                        <option key={cat} value={cat}>
                                                            {cat}
                                                        </option>
                                                    ))}
                                                </select>
                                                <input
                                                    type="text"
                                                    className="input"
                                                    value={editUrl}
                                                    onChange={e => setEditUrl(e.target.value)}
                                                    placeholder="Image URL or /images/categories/..."
                                                    style={{ fontSize: '0.76rem' }}
                                                />
                                                <div style={{ display: 'flex', gap: '0.4rem' }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSaveEdit(img.id)}
                                                        disabled={isPending}
                                                        className="btn btn-primary btn-sm"
                                                        style={{ flex: 1, fontWeight: 800 }}
                                                    >
                                                        💾 Save
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingId(null)}
                                                        className="btn btn-outline btn-sm"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <div>
                                                    <div
                                                        style={{
                                                            fontWeight: 850,
                                                            fontSize: '0.88rem',
                                                            lineHeight: 1.25,
                                                            marginBottom: '0.3rem',
                                                        }}
                                                    >
                                                        {img.title}
                                                    </div>
                                                    <div
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '0.4rem',
                                                        }}
                                                    >
                                                        <span
                                                            style={{
                                                                fontSize: '0.72rem',
                                                                fontWeight: 700,
                                                                color: 'var(--muted)',
                                                                whiteSpace: 'nowrap',
                                                            }}
                                                        >
                                                            Category:
                                                        </span>
                                                        <select
                                                            className="input"
                                                            value={img.category}
                                                            onChange={e =>
                                                                handleQuickReassign(
                                                                    img.id,
                                                                    e.target.value
                                                                )
                                                            }
                                                            disabled={isPending}
                                                            style={{
                                                                padding: '0.24rem 0.45rem',
                                                                fontSize: '0.75rem',
                                                                fontWeight: 750,
                                                                height: 'auto',
                                                            }}
                                                            title="Assign or reassign image to another category"
                                                        >
                                                            {categories.map(cat => (
                                                                <option key={cat} value={cat}>
                                                                    {cat}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>

                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        gap: '0.38rem',
                                                        marginTop: 'auto',
                                                        paddingTop: '0.25rem',
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => startEditing(img)}
                                                        className="btn btn-outline btn-sm"
                                                        style={{
                                                            flex: 1,
                                                            fontSize: '0.74rem',
                                                            fontWeight: 750,
                                                        }}
                                                    >
                                                        ✏️ Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleActive(img)}
                                                        disabled={isPending}
                                                        className="btn btn-outline btn-sm"
                                                        style={{
                                                            fontSize: '0.74rem',
                                                            fontWeight: 750,
                                                        }}
                                                        title={
                                                            img.isActive
                                                                ? 'Hide from user picker'
                                                                : 'Show in user picker'
                                                        }
                                                    >
                                                        {img.isActive ? '🙈 Hide' : '👁️ Show'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteImage(img)}
                                                        disabled={isPending}
                                                        className="btn btn-outline btn-sm"
                                                        style={{
                                                            fontSize: '0.74rem',
                                                            fontWeight: 750,
                                                            color: 'hsl(var(--danger))',
                                                            borderColor:
                                                                'hsl(var(--danger) / 0.35)',
                                                        }}
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 2: AI PROFESSIONAL IMAGE GENERATOR STUDIO ── */}
            {activeTab === 'ai' && (
                <div className="card" style={{ padding: '1.35rem' }}>
                    <div style={{ marginBottom: '1.1rem' }}>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: '0 0 0.25rem' }}>
                            ✨ AI Professional Category Image Studio
                        </h2>
                        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: 0 }}>
                            Select a target category, pick your preferred AI image model, and add optional or additional custom instructions. Generated images are saved directly into that category&apos;s selection library.
                        </p>
                    </div>

                    <form
                        onSubmit={handleGenerateCategoryAi}
                        style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
                    >
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                                gap: '0.9rem',
                            }}
                        >
                            <div>
                                <label
                                    style={{
                                        display: 'block',
                                        fontSize: '0.78rem',
                                        fontWeight: 850,
                                        marginBottom: '0.35rem',
                                    }}
                                >
                                    1. Assign to Category *
                                </label>
                                <select
                                    className="input"
                                    value={aiCategory}
                                    onChange={e => setAiCategory(e.target.value)}
                                >
                                    {categories.map(cat => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    style={{
                                        display: 'block',
                                        fontSize: '0.78rem',
                                        fontWeight: 850,
                                        marginBottom: '0.35rem',
                                    }}
                                >
                                    2. Select AI Image Model *
                                </label>
                                <select
                                    className="input"
                                    value={aiModel}
                                    onChange={e => setAiModel(e.target.value)}
                                >
                                    {AI_IMAGE_MODEL_OPTIONS.map(opt => {
                                        const missingKey =
                                            (opt.badge === 'Gemini Key' && !hasActiveGeminiKey) ||
                                            (opt.badge === 'OpenAI Key' && !hasActiveOpenAiKey)
                                        return (
                                            <option key={opt.id} value={opt.id}>
                                                {opt.label}
                                                {missingKey ? ' (Add API Key in Settings)' : ''}
                                            </option>
                                        )
                                    })}
                                </select>
                            </div>

                            <div>
                                <label
                                    style={{
                                        display: 'block',
                                        fontSize: '0.78rem',
                                        fontWeight: 850,
                                        marginBottom: '0.35rem',
                                    }}
                                >
                                    3. Variations to Generate
                                </label>
                                <select
                                    className="input"
                                    value={aiCount}
                                    onChange={e => setAiCount(Number(e.target.value))}
                                >
                                    <option value={1}>1 Professional Image</option>
                                    <option value={2}>2 Distinct Variations</option>
                                    <option value={3}>3 Distinct Variations</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.78rem',
                                    fontWeight: 850,
                                    marginBottom: '0.35rem',
                                }}
                            >
                                4. Optional Subject / Display Title{' '}
                                <span style={{ fontWeight: 600, color: 'var(--muted)' }}>
                                    (Optional — leave blank for automatic category showcase)
                                </span>
                            </label>
                            <input
                                type="text"
                                className="input"
                                placeholder={`e.g. Modern ${aiCategory} Studio Showcase`}
                                value={aiTitle}
                                onChange={e => setAiTitle(e.target.value)}
                                maxLength={100}
                            />
                        </div>

                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.78rem',
                                    fontWeight: 850,
                                    marginBottom: '0.35rem',
                                }}
                            >
                                5. Optional &amp; Additional Instructions{' '}
                                <span style={{ fontWeight: 600, color: 'var(--muted)' }}>
                                    (Lighting, camera angle, Indian environment, background, color mood)
                                </span>
                            </label>
                            <textarea
                                className="input"
                                rows={3}
                                placeholder="Optional: e.g. Warm golden sunlight, tidy contemporary Indian apartment living room, soft bokeh, no clutter..."
                                value={aiInstructions}
                                onChange={e => setAiInstructions(e.target.value)}
                                maxLength={320}
                            />
                            <div
                                style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '0.38rem',
                                    marginTop: '0.45rem',
                                }}
                            >
                                {QUICK_AI_INSTRUCTION_CHIPS.map(chip => (
                                    <button
                                        key={chip}
                                        type="button"
                                        onClick={() =>
                                            setAiInstructions(prev =>
                                                prev.trim() ? `${prev.trim()}, ${chip}` : chip
                                            )
                                        }
                                        style={{
                                            padding: '0.24rem 0.6rem',
                                            borderRadius: '9999px',
                                            fontSize: '0.72rem',
                                            fontWeight: 700,
                                            border: '1px solid hsl(var(--border))',
                                            background: 'hsl(var(--surface-hover, var(--surface)))',
                                            color: 'hsl(var(--text-primary))',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        + {chip}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <button
                                type="submit"
                                disabled={isGeneratingAi}
                                className="btn btn-primary"
                                style={{
                                    fontWeight: 850,
                                    padding: '0.68rem 1.35rem',
                                    borderRadius: '11px',
                                    background: isGeneratingAi
                                        ? undefined
                                        : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                                }}
                            >
                                {isGeneratingAi
                                    ? `⏳ Generating ${aiCount} AI Image(s) for ${aiCategory}...`
                                    : `✨ Generate & Save to "${aiCategory}"`}
                            </button>
                            <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                                Zero-watermark 4:3 photography • Stored automatically in Category Library
                            </span>
                        </div>
                    </form>

                    {recentAiResults.length > 0 && (
                        <div style={{ marginTop: '1.5rem', paddingTop: '1.15rem', borderTop: '1px solid hsl(var(--border))' }}>
                            <h3 style={{ fontSize: '0.92rem', fontWeight: 850, marginBottom: '0.75rem' }}>
                                Recently Generated in This Session ({recentAiResults.length})
                            </h3>
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                                    gap: '0.85rem',
                                }}
                            >
                                {recentAiResults.map(item => (
                                    <div key={item.id} className="card" style={{ padding: '0.65rem' }}>
                                        <div
                                            style={{
                                                aspectRatio: '4 / 3',
                                                borderRadius: '8px',
                                                overflow: 'hidden',
                                                marginBottom: '0.5rem',
                                                background: '#0f172a',
                                            }}
                                        >
                                            <img
                                                src={item.url}
                                                alt={item.title}
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                }}
                                            />
                                        </div>
                                        <div style={{ fontSize: '0.82rem', fontWeight: 850 }}>
                                            {item.title}
                                        </div>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                                            {item.category} • {item.aiModel || 'AI Studio'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 3: UPLOAD NEW CATEGORY IMAGES ── */}
            {activeTab === 'upload' && (
                <div className="card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                    <div>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: '0 0 0.25rem' }}>
                            📤 Upload &amp; Assign New Category Images
                        </h2>
                        <p style={{ fontSize: '0.82rem', color: 'var(--muted)', margin: 0 }}>
                            Upload one or multiple professional images (JPG, PNG, WebP, AVIF, SVG) or paste a direct image URL and assign them to any marketplace category.
                        </p>
                    </div>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                            gap: '0.9rem',
                        }}
                    >
                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.78rem',
                                    fontWeight: 850,
                                    marginBottom: '0.35rem',
                                }}
                            >
                                Target Category *
                            </label>
                            <select
                                className="input"
                                value={uploadCategory}
                                onChange={e => setUploadCategory(e.target.value)}
                            >
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                style={{
                                    display: 'block',
                                    fontSize: '0.78rem',
                                    fontWeight: 850,
                                    marginBottom: '0.35rem',
                                }}
                            >
                                Display Title (Optional)
                            </label>
                            <input
                                type="text"
                                className="input"
                                placeholder={`e.g. ${uploadCategory} Verified Showcase`}
                                value={uploadTitle}
                                onChange={e => setUploadTitle(e.target.value)}
                            />
                        </div>
                    </div>

                    <div
                        onClick={() => !isUploadingFiles && fileInputRef.current?.click()}
                        style={{
                            border: '2px dashed hsl(var(--primary) / 0.45)',
                            borderRadius: '14px',
                            padding: '2rem 1.25rem',
                            textAlign: 'center',
                            background: 'hsl(var(--primary) / 0.04)',
                            cursor: isUploadingFiles ? 'wait' : 'pointer',
                        }}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            style={{ display: 'none' }}
                            onChange={e => handleUploadFiles(e.target.files)}
                        />
                        <div style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>📤</div>
                        <div style={{ fontWeight: 850, fontSize: '0.95rem', marginBottom: '0.2rem' }}>
                            {isUploadingFiles
                                ? '⏳ Compressing & Uploading to Category Library...'
                                : `Click to select 1 or more images for "${uploadCategory}"`}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            Supports JPG, PNG, WebP, AVIF, and SVG up to 15 MB per file
                        </div>
                    </div>

                    <form
                        onSubmit={handleAddDirectUrl}
                        style={{
                            display: 'flex',
                            gap: '0.6rem',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            paddingTop: '0.5rem',
                            borderTop: '1px solid hsl(var(--border))',
                        }}
                    >
                        <input
                            type="text"
                            className="input"
                            placeholder="Or paste direct image URL (https://... or /images/categories/...)"
                            value={directImageUrl}
                            onChange={e => setDirectImageUrl(e.target.value)}
                            style={{ flex: '1 1 280px' }}
                        />
                        <button
                            type="submit"
                            disabled={isPending || !directImageUrl.trim()}
                            className="btn btn-outline"
                            style={{ fontWeight: 800 }}
                        >
                            ➕ Add Image URL
                        </button>
                    </form>
                </div>
            )}

            {/* ── TAB 4: UNPUBLISHED ADS WAITING FOR IMAGE ── */}
            {activeTab === 'unpublished' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="card" style={{ padding: '1rem 1.2rem' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 900, margin: '0 0 0.25rem' }}>
                            📥 Unpublished User Ads Waiting for an Image ({queueAds.length})
                        </h2>
                        <p style={{ fontSize: '0.81rem', color: 'var(--muted)', margin: 0 }}>
                            Ads submitted by users without an image automatically remain <strong>UNPUBLISHED</strong> so no imageless listing goes live. Pick a professional category image, upload a custom photo, or AI-generate an image below and publish in 1 click.
                        </p>
                    </div>

                    {queueAds.length === 0 ? (
                        <div
                            className="card"
                            style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--muted)' }}
                        >
                            <div style={{ fontSize: '2.1rem', marginBottom: '0.45rem' }}>🎉</div>
                            <p style={{ fontWeight: 800, margin: 0 }}>
                                Queue is clear — every unpublished/pending ad currently has an image!
                            </p>
                        </div>
                    ) : (
                        queueAds.map(ad => {
                            const matchingCatImages = images.filter(
                                img =>
                                    img.isActive &&
                                    img.category.toLowerCase() === ad.category.toLowerCase()
                            )
                            const fallbackImages =
                                matchingCatImages.length > 0
                                    ? matchingCatImages
                                    : images.filter(img => img.isActive).slice(0, 6)
                            const selectedImg =
                                adSelectedImgMap[ad.id] || fallbackImages[0]?.url || ''
                            const isBusy = busyAdId === ad.id

                            return (
                                <div
                                    key={ad.id}
                                    className="card"
                                    style={{
                                        padding: '1.1rem',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '0.9rem',
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-start',
                                            gap: '0.75rem',
                                            flexWrap: 'wrap',
                                        }}
                                    >
                                        <div>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '0.45rem',
                                                    flexWrap: 'wrap',
                                                    marginBottom: '0.25rem',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        padding: '0.15rem 0.52rem',
                                                        borderRadius: '9999px',
                                                        fontSize: '0.7rem',
                                                        fontWeight: 850,
                                                        background: 'hsl(38 95% 50% / 0.16)',
                                                        color: 'hsl(28 90% 34%)',
                                                    }}
                                                >
                                                    {ad.status} • No Image
                                                </span>
                                                <span
                                                    style={{
                                                        padding: '0.15rem 0.52rem',
                                                        borderRadius: '9999px',
                                                        fontSize: '0.7rem',
                                                        fontWeight: 800,
                                                        background: 'hsl(var(--primary) / 0.12)',
                                                        color: 'hsl(var(--primary))',
                                                    }}
                                                >
                                                    {ad.category}
                                                </span>
                                                {ad.city && (
                                                    <span
                                                        style={{
                                                            fontSize: '0.74rem',
                                                            color: 'var(--muted)',
                                                        }}
                                                    >
                                                        📍 {ad.city}
                                                        {ad.state ? `, ${ad.state}` : ''}
                                                    </span>
                                                )}
                                            </div>
                                            <h3
                                                style={{
                                                    fontSize: '1rem',
                                                    fontWeight: 850,
                                                    margin: '0 0 0.2rem',
                                                }}
                                            >
                                                {ad.title}
                                            </h3>
                                            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                                                Seller: <strong>{ad.sellerName}</strong> ({ad.sellerEmail}) •{' '}
                                                {ad.price > 0
                                                    ? `₹${ad.price.toLocaleString('en-IN')}`
                                                    : 'Free / Contact for Price'}
                                            </div>
                                        </div>

                                        <Link
                                            href={`/dashboard/user/ads/${ad.id}/edit`}
                                            className="btn btn-outline btn-sm"
                                            style={{ fontSize: '0.75rem', fontWeight: 750 }}
                                        >
                                            ✏️ Open Full Ad Editor
                                        </Link>
                                    </div>

                                    {/* Option A: Pick from matching Category Library thumbnails */}
                                    <div
                                        style={{
                                            padding: '0.8rem',
                                            borderRadius: '11px',
                                            background: 'hsl(var(--surface-hover, var(--surface)))',
                                            border: '1px solid hsl(var(--border))',
                                        }}
                                    >
                                        <div
                                            style={{
                                                fontSize: '0.76rem',
                                                fontWeight: 850,
                                                marginBottom: '0.5rem',
                                            }}
                                        >
                                            Option 1: Select a Professional &ldquo;{ad.category}&rdquo; Image
                                        </div>
                                        <div
                                            style={{
                                                display: 'flex',
                                                gap: '0.55rem',
                                                overflowX: 'auto',
                                                paddingBottom: '0.35rem',
                                            }}
                                        >
                                            {fallbackImages.map(catImg => {
                                                const active = selectedImg === catImg.url
                                                return (
                                                    <button
                                                        key={catImg.id}
                                                        type="button"
                                                        onClick={() =>
                                                            setAdSelectedImgMap(prev => ({
                                                                ...prev,
                                                                [ad.id]: catImg.url,
                                                            }))
                                                        }
                                                        style={{
                                                            flex: '0 0 124px',
                                                            padding: '0.25rem',
                                                            borderRadius: '10px',
                                                            border: active
                                                                ? '2.5px solid hsl(var(--primary))'
                                                                : '1px solid hsl(var(--border))',
                                                            background: active
                                                                ? 'hsl(var(--primary) / 0.1)'
                                                                : 'transparent',
                                                            cursor: 'pointer',
                                                            textAlign: 'left',
                                                        }}
                                                    >
                                                        <img
                                                            src={catImg.url}
                                                            alt={catImg.title}
                                                            style={{
                                                                width: '100%',
                                                                aspectRatio: '4 / 3',
                                                                objectFit: 'cover',
                                                                borderRadius: '7px',
                                                                display: 'block',
                                                            }}
                                                        />
                                                        <div
                                                            style={{
                                                                fontSize: '0.67rem',
                                                                fontWeight: 750,
                                                                marginTop: '0.22rem',
                                                                whiteSpace: 'nowrap',
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                            }}
                                                        >
                                                            {active ? '✓ ' : ''}
                                                            {catImg.title}
                                                        </div>
                                                    </button>
                                                )
                                            })}
                                        </div>

                                        <div
                                            style={{
                                                display: 'flex',
                                                flexWrap: 'wrap',
                                                gap: '0.5rem',
                                                marginTop: '0.6rem',
                                            }}
                                        >
                                            <button
                                                type="button"
                                                disabled={isBusy || !selectedImg}
                                                onClick={() =>
                                                    handleAssignLibraryImageToAd(
                                                        ad,
                                                        selectedImg,
                                                        true
                                                    )
                                                }
                                                className="btn btn-primary btn-sm"
                                                style={{ fontWeight: 850 }}
                                            >
                                                {isBusy
                                                    ? '⏳ Saving...'
                                                    : '🚀 Attach Selected & Publish Live'}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isBusy || !selectedImg}
                                                onClick={() =>
                                                    handleAssignLibraryImageToAd(
                                                        ad,
                                                        selectedImg,
                                                        false
                                                    )
                                                }
                                                className="btn btn-outline btn-sm"
                                                style={{ fontWeight: 750 }}
                                            >
                                                📎 Attach Only (Keep Unpublished)
                                            </button>
                                            <label
                                                className="btn btn-outline btn-sm"
                                                style={{
                                                    fontWeight: 750,
                                                    cursor: isBusy ? 'wait' : 'pointer',
                                                    margin: 0,
                                                }}
                                            >
                                                📤 Upload Photo &amp; Publish
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    style={{ display: 'none' }}
                                                    disabled={isBusy}
                                                    onChange={e =>
                                                        handleUploadCustomImageForAd(
                                                            ad,
                                                            e.target.files?.[0],
                                                            true
                                                        )
                                                    }
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    {/* Option B: Generate Custom AI Photo for This Ad */}
                                    <div
                                        style={{
                                            padding: '0.8rem',
                                            borderRadius: '11px',
                                            border: '1px solid rgba(124, 58, 237, 0.25)',
                                            background: 'rgba(124, 58, 237, 0.04)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '0.55rem',
                                        }}
                                    >
                                        <div style={{ fontSize: '0.76rem', fontWeight: 850 }}>
                                            Option 2: ✨ AI Generate Tailored Photo for &ldquo;{ad.title}&rdquo;
                                        </div>
                                        <div
                                            style={{
                                                display: 'grid',
                                                gridTemplateColumns:
                                                    'repeat(auto-fit, minmax(200px, 1fr))',
                                                gap: '0.5rem',
                                            }}
                                        >
                                            <select
                                                className="input"
                                                value={adAiModelMap[ad.id] || 'auto'}
                                                onChange={e =>
                                                    setAdAiModelMap(prev => ({
                                                        ...prev,
                                                        [ad.id]: e.target.value,
                                                    }))
                                                }
                                                style={{ fontSize: '0.78rem' }}
                                            >
                                                {AI_IMAGE_MODEL_OPTIONS.map(opt => (
                                                    <option key={opt.id} value={opt.id}>
                                                        {opt.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <input
                                                type="text"
                                                className="input"
                                                placeholder="Optional extra instructions (lighting, angle, setting)..."
                                                value={adAiPromptMap[ad.id] || ''}
                                                onChange={e =>
                                                    setAdAiPromptMap(prev => ({
                                                        ...prev,
                                                        [ad.id]: e.target.value,
                                                    }))
                                                }
                                                style={{ fontSize: '0.78rem' }}
                                            />
                                        </div>
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexWrap: 'wrap',
                                                alignItems: 'center',
                                                gap: '0.6rem',
                                            }}
                                        >
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleAiGenerateForAd(ad, true)}
                                                className="btn btn-sm"
                                                style={{
                                                    fontWeight: 850,
                                                    background:
                                                        'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                                                    color: '#ffffff',
                                                    border: 'none',
                                                }}
                                            >
                                                {isBusy
                                                    ? '⏳ Generating...'
                                                    : '✨ AI Generate & Publish Live'}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleAiGenerateForAd(ad, false)}
                                                className="btn btn-outline btn-sm"
                                                style={{ fontWeight: 750 }}
                                            >
                                                ✨ AI Generate Only
                                            </button>
                                            <label
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.35rem',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 700,
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(adSaveToLibMap[ad.id])}
                                                    onChange={e =>
                                                        setAdSaveToLibMap(prev => ({
                                                            ...prev,
                                                            [ad.id]: e.target.checked,
                                                        }))
                                                    }
                                                />
                                                <span>Also save to {ad.category} Library</span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            )}
        </div>
    )
}
