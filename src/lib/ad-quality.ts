import { DEFAULT_AD_PLACEHOLDER, parseImages } from './image-helper'
import { cleanDescriptionWithoutSpecs } from './ad-spec-helper'

/**
 * Starter Free plan limits:
 * - Max 2 ads posted per rolling 30-day window
 * - Max 4 live/active ads at a time
 * - At least 1 real photo mandatory (up to 6 photos per ad)
 */
export const MAX_FREE_ADS_PER_USER = 2
export const MAX_ACTIVE_FREE_ADS = 4
export const MAX_FREE_PHOTOS_PER_AD = 6
export const FREE_POSTING_WINDOW_DAYS = 30

export type SellerPlanKey = 'FREE' | 'SMART_SELLER' | 'PRO_SELLER' | 'BUSINESS_HUB'

export interface SellerPlanLimits {
    planKey: SellerPlanKey
    planLabel: string
    monthlyPostLimit: number
    maxActiveAds: number
    maxPhotosPerAd: number
    freeBoostsPerMonth: number
    canSeeAdViews: boolean
}

export const SELLER_PLAN_LIMITS: Record<SellerPlanKey, SellerPlanLimits> = {
    FREE: {
        planKey: 'FREE',
        planLabel: 'Starter Free',
        monthlyPostLimit: 2,
        maxActiveAds: 4,
        maxPhotosPerAd: 6,
        freeBoostsPerMonth: 0,
        canSeeAdViews: true,
    },
    SMART_SELLER: {
        planKey: 'SMART_SELLER',
        planLabel: 'Smart Seller',
        monthlyPostLimit: 15,
        maxActiveAds: 25,
        maxPhotosPerAd: 8,
        freeBoostsPerMonth: 1,
        canSeeAdViews: true,
    },
    PRO_SELLER: {
        planKey: 'PRO_SELLER',
        planLabel: 'Pro Seller',
        monthlyPostLimit: 40,
        maxActiveAds: 75,
        maxPhotosPerAd: 9,
        freeBoostsPerMonth: 5,
        canSeeAdViews: true,
    },
    BUSINESS_HUB: {
        planKey: 'BUSINESS_HUB',
        planLabel: 'Business Hub',
        monthlyPostLimit: 999999,
        maxActiveAds: 999999,
        maxPhotosPerAd: 10,
        freeBoostsPerMonth: 15,
        canSeeAdViews: true,
    },
}

export function resolveSellerPlanLimits(role?: string | null, savedPlanKey?: string | null): SellerPlanLimits {
    if (role === 'ADMIN' || role === 'MODERATOR') {
        return SELLER_PLAN_LIMITS.BUSINESS_HUB
    }
    if (savedPlanKey === 'BUSINESS_HUB') return SELLER_PLAN_LIMITS.BUSINESS_HUB
    if (savedPlanKey === 'PRO_SELLER') return SELLER_PLAN_LIMITS.PRO_SELLER
    if (savedPlanKey === 'SMART_SELLER') return SELLER_PLAN_LIMITS.SMART_SELLER
    if (role === 'PREMIUM') {
        return SELLER_PLAN_LIMITS.PRO_SELLER
    }
    return SELLER_PLAN_LIMITS.FREE
}

/**
 * Returns the start date of the rolling 30-day window for free-ad posting quota tracking.
 */
export function getRolling30DaysStartDate(): Date {
    return new Date(Date.now() - FREE_POSTING_WINDOW_DAYS * 24 * 60 * 60 * 1000)
}

export function getCurrentMonthStartDate(): Date {
    return getRolling30DaysStartDate()
}

export function isAdPostedInLast30Days(createdAt: Date | string | null | undefined): boolean {
    if (!createdAt) return false
    const dt = createdAt instanceof Date ? createdAt : new Date(createdAt)
    if (isNaN(dt.getTime())) return false
    return dt >= getRolling30DaysStartDate()
}

export function isAdPostedThisMonth(createdAt: Date | string | null | undefined): boolean {
    return isAdPostedInLast30Days(createdAt)
}

/**
 * Standard listing validity window in days for display/renewal indicators.
 */
export const AD_EXPIRY_DAYS = 90

export function getExpiryCutoffDate(): Date {
    return new Date(Date.now() - AD_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
}

export function getAdExpiryDate(ad: {
    createdAt: Date | string
    updatedAt?: Date | string | null
}): Date {
    const baseDate = ad.updatedAt ? new Date(ad.updatedAt) : new Date(ad.createdAt)
    const baseMs = isNaN(baseDate.getTime()) ? Date.now() : baseDate.getTime()
    return new Date(baseMs + AD_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
}

export function getDaysUntilExpiry(ad: {
    createdAt: Date | string
    updatedAt?: Date | string | null
}): number {
    const expiry = getAdExpiryDate(ad)
    const diffMs = expiry.getTime() - Date.now()
    return Math.ceil(diffMs / (24 * 60 * 60 * 1000))
}

export function isAdExpired(ad: {
    status?: string | null
    createdAt: Date | string
    updatedAt?: Date | string | null
}): boolean {
    return ad.status === 'EXPIRED'
}

/**
 * Prisma where-clause helper for active marketplace listings.
 * Preserves all ACTIVE listings in the database without silently hiding older active records.
 */
export function getActiveAdWhere<T extends Record<string, any> = Record<string, any>>(
    extraWhere?: T
): T & { status: 'ACTIVE'; deletedAt: null } {
    return {
        deletedAt: null,
        ...(extraWhere || ({} as T)),
        status: 'ACTIVE',
    }
}

export function normalizeForComparison(text: string): string {
    return (text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
}

/**
 * Computes word-level Jaccard similarity (0 to 1) between two texts
 * to detect duplicate or near-duplicate advertisement submissions.
 */
export function calculateTextSimilarity(a: string, b: string): number {
    const normA = normalizeForComparison(a)
    const normB = normalizeForComparison(b)
    if (!normA || !normB) return 0
    if (normA === normB) return 1

    const wordsA = new Set(normA.split(' ').filter(w => w.length > 2))
    const wordsB = new Set(normB.split(' ').filter(w => w.length > 2))
    if (wordsA.size === 0 || wordsB.size === 0) return 0

    let intersection = 0
    for (const w of wordsA) {
        if (wordsB.has(w)) intersection++
    }
    const union = new Set([...wordsA, ...wordsB]).size
    return union === 0 ? 0 : intersection / union
}

export interface AdQualityValidationInput {
    title: string
    rawDescription: string
    category: string
    price: number
    isFree: boolean
    images: string[]
    allowMissingImage?: boolean
}

export interface AdQualityValidationResult {
    valid: boolean
    error?: string
}

/**
 * Resilient advertisement quality validation:
 * Blocks actual spam/malformed payloads without blocking genuine quick-posting sellers
 * (e.g. short model titles like "iPhone 13" or "2BHK Flat", ₹0 / "Contact for Price" listings, or brief descriptions).
 */
export function validateListingQuality(input: AdQualityValidationInput): AdQualityValidationResult {
    const title = (input.title || '').trim()
    const rawDesc = (input.rawDescription || '').trim()
    const { price, images } = input

    // 1. Title validation (allow 3..120 chars so "iPhone 13", "2BHK Flat", "Swift VXI" always succeed)
    if (title.length < 3) {
        return {
            valid: false,
            error: 'Ad Title must be at least 3 characters long.',
        }
    }
    if (title.length > 120) {
        return {
            valid: false,
            error: 'Ad Title cannot exceed 120 characters.',
        }
    }

    if (!/[a-zA-Z0-9]{2,}/.test(title)) {
        return {
            valid: false,
            error: 'Ad Title must contain valid letters or numbers, not only symbols.',
        }
    }

    // Block excessive character spam (e.g. "aaaaaaaaaa")
    if (/(.)\1{7,}/i.test(title)) {
        return {
            valid: false,
            error: 'Ad Title contains excessive repeated characters. Please write a clean title.',
        }
    }

    if (rawDesc && /(.)\1{10,}/i.test(rawDesc)) {
        return {
            valid: false,
            error: 'Description contains excessive repeated characters. Please write a natural description.',
        }
    }

    // 2. Price sanity check (₹0 / empty price is always permitted for Free / Contact for Price)
    if (isNaN(price) || price < 0) {
        return {
            valid: false,
            error: 'Please enter a valid non-negative price in INR.',
        }
    }
    if (price > 10000000000) {
        return {
            valid: false,
            error: 'Entered price exceeds maximum allowed limit. Please verify the amount.',
        }
    }

    // 3. Image validation — at least 1 real uploaded/generated photo is strictly mandatory to publish
    const realUploadedImages = Array.isArray(images)
        ? images.filter(
              img =>
                  typeof img === 'string' &&
                  img.trim().length > 0 &&
                  !img.trim().startsWith('blob:') &&
                  img.trim() !== DEFAULT_AD_PLACEHOLDER &&
                  !img.toLowerCase().includes('placeholder.svg') &&
                  !img.toLowerCase().includes('placeholder.com')
          )
        : []

    if (realUploadedImages.length === 0) {
        if (input.allowMissingImage) {
            return { valid: true }
        }
        return {
            valid: false,
            error: 'Photo upload is mandatory: Please upload at least 1 real photo of your item or service before publishing.',
        }
    }

    if (realUploadedImages.length > 10) {
        return {
            valid: false,
            error: 'You can upload a maximum of 10 images per advertisement.',
        }
    }

    for (const img of realUploadedImages) {
        const trimmed = img.trim()
        const isHttpsUrl = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)
        const isLocalAsset = /^\/(uploads|images|icons|logo)[^\s]*$/i.test(trimmed)
        const isValidDataUri = /^data:image\/(jpeg|jpg|png|webp|avif|gif|svg\+xml);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)

        if (!isHttpsUrl && !isLocalAsset && !isValidDataUri) {
            return {
                valid: false,
                error: 'One or more uploaded images have an unsupported URL or file format.',
            }
        }
    }

    return { valid: true }
}

export interface DuplicateCandidateAd {
    id?: string
    title: string
    description: string
    category?: string | null
    city?: string | null
    images?: string | string[] | null
    userId?: string | null
}

export interface ExistingAdForDuplicateCheck {
    id: string
    title: string
    description: string
    category?: string | null
    city?: string | null
    status?: string | null
    images?: string | string[] | null
    userId?: string | null
    slug?: string | null
    price?: number | null
    createdAt?: Date | string | null
    user?: {
        id?: string
        name?: string | null
        email?: string | null
    } | null
}

export interface DuplicateMatchResult {
    isDuplicate: boolean
    reason?: string
    similarityScore?: number
    matchedAd?: ExistingAdForDuplicateCheck
}

function extractRealImageUrls(images?: string | string[] | null, extraStockUrls?: Set<string>): string[] {
    if (!images) return []
    const arr = Array.isArray(images) ? images : parseImages(images)
    return arr
        .map(u => (typeof u === 'string' ? u.trim() : ''))
        .filter(
            u =>
                u.length > 0 &&
                u !== DEFAULT_AD_PLACEHOLDER &&
                !u.includes('placeholder.svg') &&
                !u.toLowerCase().startsWith('/images/categories/') &&
                !u.toLowerCase().includes('/myadsindia_category_library/') &&
                !u.toLowerCase().includes('/cat_lib_') &&
                !(extraStockUrls && extraStockUrls.has(u))
        )
}

/**
 * Checks whether a candidate advertisement is a duplicate of any existing listing.
 */
export function findDuplicateAdMatch(
    candidate: DuplicateCandidateAd,
    existingAds: ExistingAdForDuplicateCheck[]
): DuplicateMatchResult {
    const normTitle = normalizeForComparison(candidate.title)
    const cleanCandDesc = cleanDescriptionWithoutSpecs(candidate.description || '')
    const candImages = new Set(extractRealImageUrls(candidate.images))

    for (const existing of existingAds) {
        if (candidate.id && existing.id === candidate.id) continue

        const normExistingTitle = normalizeForComparison(existing.title)
        const cleanExistingDesc = cleanDescriptionWithoutSpecs(existing.description || '')
        const titleSim = calculateTextSimilarity(candidate.title, existing.title)
        const descSim = calculateTextSimilarity(cleanCandDesc, cleanExistingDesc)
        const sameUser = Boolean(candidate.userId && existing.userId && candidate.userId === existing.userId)
        const sameCategory = Boolean(
            candidate.category &&
            existing.category &&
            candidate.category.toLowerCase() === existing.category.toLowerCase()
        )

        // 1. Exact title match by the same seller (or identical title + description across accounts)
        if (
            normTitle &&
            normTitle.length >= 8 &&
            normTitle === normExistingTitle &&
            (sameUser || (sameCategory && descSim >= 0.85))
        ) {
            return {
                isDuplicate: true,
                reason: 'Identical Ad Title',
                similarityScore: 100,
                matchedAd: existing,
            }
        }

        // 2. High title + description similarity by same seller
        if (sameUser && titleSim >= 0.85 && (cleanCandDesc.length < 20 || descSim >= 0.7)) {
            return {
                isDuplicate: true,
                reason: `Highly Similar Listing (${Math.round(titleSim * 100)}% match)`,
                similarityScore: Math.round(titleSim * 100),
                matchedAd: existing,
            }
        }

        // 3. Near-identical description (>= 88% similarity)
        if (cleanCandDesc.length >= 35 && ((sameUser && descSim >= 0.85) || (sameCategory && descSim >= 0.92))) {
            return {
                isDuplicate: true,
                reason: `Duplicate Description (${Math.round(descSim * 100)}% match)`,
                similarityScore: Math.round(descSim * 100),
                matchedAd: existing,
            }
        }

        // 4. Reused uploaded photo URL across listings
        if (candImages.size > 0) {
            const existingImgs = extractRealImageUrls(existing.images)
            const sharedImg = existingImgs.find(img => candImages.has(img))
            if (sharedImg && (sameUser || sameCategory)) {
                return {
                    isDuplicate: true,
                    reason: 'Reused Listing Photo from Existing Ad',
                    similarityScore: 95,
                    matchedAd: existing,
                }
            }
        }
    }

    return { isDuplicate: false }
}

export interface DuplicateAdPair {
    primaryAd: ExistingAdForDuplicateCheck
    duplicateAd: ExistingAdForDuplicateCheck
    reason: string
    similarityScore: number
    sameSeller: boolean
}

/**
 * Scans a list of advertisements and returns all detected duplicate pairs
 * for the Admin & Moderator Duplicate Ads Detector dashboard.
 */
export function detectDuplicateAdPairs(ads: ExistingAdForDuplicateCheck[]): DuplicateAdPair[] {
    const pairs: DuplicateAdPair[] = []
    const seenDuplicateIds = new Set<string>()

    const sorted = [...ads].sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return tB - tA
    })

    for (let i = 0; i < sorted.length; i++) {
        const newerAd = sorted[i]
        if (seenDuplicateIds.has(newerAd.id)) continue

        const olderAds = sorted.slice(i + 1)
        const match = findDuplicateAdMatch(
            {
                id: newerAd.id,
                title: newerAd.title,
                description: newerAd.description,
                category: newerAd.category,
                city: newerAd.city,
                images: newerAd.images,
                userId: newerAd.userId,
            },
            olderAds
        )

        if (match.isDuplicate && match.matchedAd) {
            seenDuplicateIds.add(newerAd.id)
            pairs.push({
                primaryAd: match.matchedAd,
                duplicateAd: newerAd,
                reason: match.reason || 'Duplicate Content',
                similarityScore: match.similarityScore || 85,
                sameSeller: Boolean(newerAd.userId && match.matchedAd.userId && newerAd.userId === match.matchedAd.userId),
            })
        }
    }

    return pairs
}
