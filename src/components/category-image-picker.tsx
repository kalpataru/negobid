'use client'

import { useEffect, useMemo, useState } from 'react'
import {
    DEFAULT_CATEGORY_IMAGES,
    type CategoryLibraryImage,
} from '@/lib/category-image-shared'

interface CategoryImagePickerProps {
    category: string
    selectedUrls: string[]
    maxPhotos: number
    onToggleImage: (url: string) => void
}

export default function CategoryImagePicker({
    category,
    selectedUrls,
    maxPhotos,
    onToggleImage,
}: CategoryImagePickerProps) {
    const [libraryImages, setLibraryImages] = useState<CategoryLibraryImage[]>(
        DEFAULT_CATEGORY_IMAGES
    )
    const [browseCategory, setBrowseCategory] = useState<string>(category || '')

    // Keep browseCategory synced whenever user picks/changes Step 1 category
    useEffect(() => {
        if (category && category.trim()) {
            setBrowseCategory(category.trim())
        }
    }, [category])

    // Fetch latest admin-customized / uploaded / AI-generated category images
    useEffect(() => {
        let cancelled = false
        fetch('/api/category-images', { cache: 'no-store' })
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
                if (!cancelled && data?.ok && Array.isArray(data.images) && data.images.length > 0) {
                    setLibraryImages(data.images)
                }
            })
            .catch(() => {
                // Built-in defaults are already loaded
            })
        return () => {
            cancelled = true
        }
    }, [])

    const availableCategories = useMemo(() => {
        return Array.from(new Set(libraryImages.map(img => img.category)))
    }, [libraryImages])

    const activeCategory = useMemo(() => {
        if (browseCategory && availableCategories.some(c => c.toLowerCase() === browseCategory.toLowerCase())) {
            const exact = availableCategories.find(
                c => c.toLowerCase() === browseCategory.toLowerCase()
            )
            return exact || browseCategory
        }
        if (category && availableCategories.some(c => c.toLowerCase() === category.toLowerCase())) {
            return (
                availableCategories.find(c => c.toLowerCase() === category.toLowerCase()) ||
                category
            )
        }
        return availableCategories[0] || 'Real Estate'
    }, [browseCategory, category, availableCategories])

    const visibleImages = useMemo(() => {
        const target = activeCategory.toLowerCase()
        return libraryImages.filter(
            img => img.isActive !== false && img.category.toLowerCase() === target
        )
    }, [libraryImages, activeCategory])

    const selectedSet = useMemo(() => new Set(selectedUrls), [selectedUrls])
    const selectedStockCount = useMemo(
        () => libraryImages.filter(img => selectedSet.has(img.url)).length,
        [libraryImages, selectedSet]
    )

    return (
        <div
            style={{
                marginTop: '0.85rem',
                padding: '0.95rem 1rem',
                borderRadius: '14px',
                border: '1.5px solid hsl(var(--primary) / 0.24)',
                background:
                    'linear-gradient(135deg, hsl(var(--primary) / 0.04) 0%, hsl(var(--bg-surface, var(--surface))) 100%)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.55rem',
                }}
            >
                <div>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.42rem',
                            flexWrap: 'wrap',
                        }}
                    >
                        <span style={{ fontSize: '1rem' }}>🖼️</span>
                        <span
                            style={{
                                fontSize: '0.86rem',
                                fontWeight: 850,
                                color: 'hsl(var(--text-primary))',
                            }}
                        >
                            Don&apos;t have your own photo? Pick a Professional Category Image
                        </span>
                        {selectedStockCount > 0 && (
                            <span
                                style={{
                                    padding: '0.12rem 0.5rem',
                                    borderRadius: '999px',
                                    fontSize: '0.7rem',
                                    fontWeight: 850,
                                    background: 'hsl(142 70% 45% / 0.16)',
                                    color: 'hsl(142 76% 28%)',
                                }}
                            >
                                ✓ {selectedStockCount} Selected
                            </span>
                        )}
                    </div>
                    <p
                        style={{
                            margin: '0.16rem 0 0',
                            fontSize: '0.75rem',
                            color: 'var(--muted)',
                        }}
                    >
                        Tap any professional <strong>{activeCategory}</strong> image below to use it on your ad (free). Or submit without an image — your ad will stay <strong>Unpublished</strong> until an image is added.
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <label
                        htmlFor="cat-img-picker-select"
                        style={{
                            fontSize: '0.72rem',
                            fontWeight: 750,
                            color: 'var(--muted)',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        Category:
                    </label>
                    <select
                        id="cat-img-picker-select"
                        value={activeCategory}
                        onChange={e => setBrowseCategory(e.target.value)}
                        className="mai-select"
                        style={{
                            padding: '0.32rem 0.6rem',
                            fontSize: '0.76rem',
                            fontWeight: 750,
                            borderRadius: '9px',
                            minWidth: '155px',
                            height: 'auto',
                        }}
                    >
                        {availableCategories.map(cat => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {visibleImages.length === 0 ? (
                <div
                    style={{
                        padding: '1rem',
                        textAlign: 'center',
                        fontSize: '0.78rem',
                        color: 'var(--muted)',
                    }}
                >
                    No preset images available for {activeCategory} right now. Choose another category above or upload your own photo.
                </div>
            ) : (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(158px, 1fr))',
                        gap: '0.65rem',
                    }}
                >
                    {visibleImages.map(img => {
                        const isSelected = selectedSet.has(img.url)
                        const limitReached = !isSelected && selectedUrls.length >= maxPhotos
                        return (
                            <button
                                key={img.id}
                                type="button"
                                disabled={limitReached}
                                onClick={() => onToggleImage(img.url)}
                                aria-pressed={isSelected}
                                style={{
                                    position: 'relative',
                                    padding: '0.32rem',
                                    borderRadius: '11px',
                                    border: isSelected
                                        ? '2.5px solid hsl(var(--primary))'
                                        : '1px solid hsl(var(--border))',
                                    background: isSelected
                                        ? 'hsl(var(--primary) / 0.1)'
                                        : 'hsl(var(--bg-card, #ffffff))',
                                    cursor: limitReached ? 'not-allowed' : 'pointer',
                                    opacity: limitReached ? 0.55 : 1,
                                    textAlign: 'left',
                                    transition: 'transform 0.14s ease, border-color 0.14s ease',
                                    boxShadow: isSelected
                                        ? '0 4px 12px hsl(var(--primary) / 0.22)'
                                        : 'none',
                                }}
                            >
                                <div
                                    style={{
                                        position: 'relative',
                                        aspectRatio: '4 / 3',
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                        background: '#0f172a',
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
                                    <span
                                        style={{
                                            position: 'absolute',
                                            top: '0.35rem',
                                            right: '0.35rem',
                                            padding: '0.14rem 0.45rem',
                                            borderRadius: '999px',
                                            fontSize: '0.66rem',
                                            fontWeight: 900,
                                            background: isSelected
                                                ? 'hsl(var(--primary))'
                                                : 'rgba(15, 23, 42, 0.72)',
                                            color: '#ffffff',
                                        }}
                                    >
                                        {isSelected ? '✓ Selected' : '+ Select'}
                                    </span>
                                </div>
                                <div
                                    style={{
                                        fontSize: '0.73rem',
                                        fontWeight: 800,
                                        color: 'hsl(var(--text-primary))',
                                        marginTop: '0.32rem',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                    }}
                                    title={img.title}
                                >
                                    {img.title}
                                </div>
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
