/**
 * Parses raw stored image strings (JSON array, string, or comma-separated) into a clean URL array.
 */
export function parseImages(imagesStr: string | null | undefined): string[] {
    if (!imagesStr) return []
    try {
        const parsed = JSON.parse(imagesStr)
        if (Array.isArray(parsed)) return parsed.map(img => typeof img === 'string' ? img.trim() : '').filter(Boolean)
        if (typeof parsed === 'string') return [parsed.trim()].filter(Boolean)
        return []
    } catch {
        return imagesStr.split(',').map(img => img.trim()).filter(Boolean)
    }
}

export const DEFAULT_AD_PLACEHOLDER = '/images/placeholder.svg'

/**
 * Returns only real uploaded/generated listing image URLs (excluding placeholders & empty entries).
 */
export function getRealAdImages(imagesInput: string | string[] | null | undefined): string[] {
    const list = Array.isArray(imagesInput)
        ? imagesInput.map(img => (typeof img === 'string' ? img.trim() : '')).filter(Boolean)
        : parseImages(imagesInput)

    return list.filter(
        url =>
            url.length > 0 &&
            !url.startsWith('blob:') &&
            url !== DEFAULT_AD_PLACEHOLDER &&
            !url.toLowerCase().includes('placeholder.svg') &&
            !url.toLowerCase().includes('placeholder.com')
    )
}

/**
 * Returns true if the advertisement has at least 1 real non-placeholder image.
 */
export function adHasRealImage(imagesInput: string | string[] | null | undefined): boolean {
    return getRealAdImages(imagesInput).length > 0
}

interface ImageOptimizeOptions {
    width?: number
    height?: number
    quality?: 'auto' | 'auto:good' | 'auto:eco' | 'auto:low' | number
    crop?: 'limit' | 'fill' | 'thumb' | 'fit'
}

/**
 * Injects on-the-fly Cloudinary format and compression transformations (f_auto, q_auto, c_limit, w_...)
 * Reduces image payload sizes by 60-75% for faster mobile LCP.
 */
export function getOptimizedImageUrl(url: string | null | undefined, options: ImageOptimizeOptions = {}): string {
    if (!url || typeof url !== 'string' || url.includes('placeholder.com')) {
        return DEFAULT_AD_PLACEHOLDER
    }

    const { width = 800, height, quality = 'auto', crop = 'limit' } = options

    // Check if image is hosted on Cloudinary
    if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
        const transformParts = [`f_auto`, `q_${quality}`, `c_${crop}`]
        if (width) transformParts.push(`w_${width}`)
        if (height) transformParts.push(`h_${height}`)

        const transformStr = transformParts.join(',')
        return url.replace('/upload/', `/upload/${transformStr}/`)
    }

    return url
}

/**
 * Generates a responsive srcSet string (320w, 520w, 800w) for Cloudinary-hosted images.
 * Returns undefined for non-Cloudinary or local/data-URI images.
 */
export function getResponsiveImageSrcSet(url: string | null | undefined): string | undefined {
    if (!url || typeof url !== 'string') return undefined
    if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
        const w320 = getOptimizedImageUrl(url, { width: 320, quality: 'auto' })
        const w520 = getOptimizedImageUrl(url, { width: 520, quality: 'auto' })
        const w800 = getOptimizedImageUrl(url, { width: 800, quality: 'auto' })
        return `${w320} 320w, ${w520} 520w, ${w800} 800w`
    }
    return undefined
}
