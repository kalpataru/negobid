import prisma from '@/lib/prisma'
import {
    DEFAULT_CATEGORY_IMAGES,
    type CategoryLibraryImage,
    type CategoryImageSource,
    isCategoryStockImageUrl,
} from '@/lib/category-image-shared'

export {
    DEFAULT_CATEGORY_IMAGES,
    isCategoryStockImageUrl,
    type CategoryLibraryImage,
    type CategoryImageSource,
}

export const CATEGORY_IMAGE_LIBRARY_SETTING_KEY = 'category_image_library_json'

interface StoredCategoryImageState {
    added: CategoryLibraryImage[]
    overrides: Record<
        string,
        Partial<Pick<CategoryLibraryImage, 'title' | 'category' | 'url' | 'isActive' | 'updatedAt'>>
    >
    deletedIds: string[]
}

const EMPTY_STATE: StoredCategoryImageState = {
    added: [],
    overrides: {},
    deletedIds: [],
}

export async function loadCategoryImageState(): Promise<StoredCategoryImageState> {
    try {
        const row = await prisma.systemSetting.findUnique({
            where: { key: CATEGORY_IMAGE_LIBRARY_SETTING_KEY },
        })
        if (!row?.value) return { added: [], overrides: {}, deletedIds: [] }
        const parsed = JSON.parse(row.value)
        return {
            added: Array.isArray(parsed?.added) ? parsed.added : [],
            overrides:
                parsed?.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
            deletedIds: Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : [],
        }
    } catch {
        return { ...EMPTY_STATE }
    }
}

export async function saveCategoryImageState(state: StoredCategoryImageState): Promise<void> {
    const serialized = JSON.stringify(state)
    await prisma.systemSetting.upsert({
        where: { key: CATEGORY_IMAGE_LIBRARY_SETTING_KEY },
        update: { value: serialized },
        create: { key: CATEGORY_IMAGE_LIBRARY_SETTING_KEY, value: serialized },
    })
}

export async function getCategoryImageLibrary(options?: {
    category?: string
    includeInactive?: boolean
}): Promise<CategoryLibraryImage[]> {
    const state = await loadCategoryImageState()
    const deletedSet = new Set(state.deletedIds)

    const mergedBuiltins: CategoryLibraryImage[] = DEFAULT_CATEGORY_IMAGES.filter(
        img => !deletedSet.has(img.id)
    ).map(img => {
        const ov = state.overrides[img.id]
        if (!ov) return img
        return {
            ...img,
            title: typeof ov.title === 'string' && ov.title.trim() ? ov.title.trim() : img.title,
            category:
                typeof ov.category === 'string' && ov.category.trim()
                    ? ov.category.trim()
                    : img.category,
            url: typeof ov.url === 'string' && ov.url.trim() ? ov.url.trim() : img.url,
            isActive: typeof ov.isActive === 'boolean' ? ov.isActive : img.isActive,
            updatedAt: ov.updatedAt || img.updatedAt,
        }
    })

    const customAdded: CategoryLibraryImage[] = state.added
        .filter(img => img && typeof img.id === 'string' && !deletedSet.has(img.id))
        .map(img => {
            const ov = state.overrides[img.id]
            if (!ov) return img
            return {
                ...img,
                title:
                    typeof ov.title === 'string' && ov.title.trim() ? ov.title.trim() : img.title,
                category:
                    typeof ov.category === 'string' && ov.category.trim()
                        ? ov.category.trim()
                        : img.category,
                url: typeof ov.url === 'string' && ov.url.trim() ? ov.url.trim() : img.url,
                isActive: typeof ov.isActive === 'boolean' ? ov.isActive : img.isActive,
                updatedAt: ov.updatedAt || img.updatedAt,
            }
        })

    // Show newly added / AI-generated admin images first within each category so custom studio shots appear right away
    let all = [...customAdded, ...mergedBuiltins]

    if (!options?.includeInactive) {
        all = all.filter(img => img.isActive !== false)
    }

    if (options?.category && options.category.trim()) {
        const target = options.category.trim().toLowerCase()
        all = all.filter(img => img.category.trim().toLowerCase() === target)
    }

    return all
}

export async function addImagesToCategoryLibrary(
    items: Array<{
        url: string
        title: string
        category: string
        source: CategoryImageSource
        aiModel?: string
        prompt?: string
    }>
): Promise<CategoryLibraryImage[]> {
    const state = await loadCategoryImageState()
    const now = new Date().toISOString()

    const created: CategoryLibraryImage[] = items
        .filter(it => it.url && it.url.trim())
        .map((it, idx) => ({
            id: `custom-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
            url: it.url.trim(),
            title: (it.title || `${it.category} Showcase`).trim(),
            category: (it.category || 'Other').trim(),
            source: it.source,
            aiModel: it.aiModel,
            prompt: it.prompt,
            isActive: true,
            createdAt: now,
        }))

    state.added = [...created, ...state.added]
    await saveCategoryImageState(state)
    return created
}

export async function updateImageInCategoryLibrary(input: {
    id: string
    title?: string
    category?: string
    url?: string
    isActive?: boolean
}): Promise<boolean> {
    const state = await loadCategoryImageState()
    const now = new Date().toISOString()

    const addedIdx = state.added.findIndex(img => img.id === input.id)
    if (addedIdx >= 0) {
        const current = state.added[addedIdx]
        state.added[addedIdx] = {
            ...current,
            title: typeof input.title === 'string' && input.title.trim() ? input.title.trim() : current.title,
            category:
                typeof input.category === 'string' && input.category.trim()
                    ? input.category.trim()
                    : current.category,
            url: typeof input.url === 'string' && input.url.trim() ? input.url.trim() : current.url,
            isActive: typeof input.isActive === 'boolean' ? input.isActive : current.isActive,
            updatedAt: now,
        }
        await saveCategoryImageState(state)
        return true
    }

    const isBuiltin = DEFAULT_CATEGORY_IMAGES.some(img => img.id === input.id)
    if (!isBuiltin) return false

    const prevOv = state.overrides[input.id] || {}
    state.overrides[input.id] = {
        ...prevOv,
        ...(typeof input.title === 'string' && input.title.trim() ? { title: input.title.trim() } : {}),
        ...(typeof input.category === 'string' && input.category.trim()
            ? { category: input.category.trim() }
            : {}),
        ...(typeof input.url === 'string' && input.url.trim() ? { url: input.url.trim() } : {}),
        ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
        updatedAt: now,
    }
    await saveCategoryImageState(state)
    return true
}

export async function deleteImageFromCategoryLibrary(id: string): Promise<boolean> {
    const state = await loadCategoryImageState()
    const beforeAddedLen = state.added.length
    state.added = state.added.filter(img => img.id !== id)
    delete state.overrides[id]

    const isBuiltin = DEFAULT_CATEGORY_IMAGES.some(img => img.id === id)
    if (isBuiltin && !state.deletedIds.includes(id)) {
        state.deletedIds.push(id)
    }

    if (state.added.length !== beforeAddedLen || isBuiltin) {
        await saveCategoryImageState(state)
        return true
    }
    return false
}

export async function restoreDeletedBuiltinCategoryImages(): Promise<number> {
    const state = await loadCategoryImageState()
    const restoredCount = state.deletedIds.length
    state.deletedIds = []
    await saveCategoryImageState(state)
    return restoredCount
}
