import { headers } from 'next/headers'
import prisma from '@/lib/prisma'

export interface PosterOriginMeta {
    ip: string
    city?: string
    region?: string
    country?: string
    device: string
    browser?: string
    userAgent?: string
    baseState?: string
    baseCity?: string
    recordedAt: string
}

export interface UserPrivacySettings {
    hideAddressPublicly: boolean
    hidePhonePublicly: boolean
    hideNamePublicly: boolean
    publicAlias: string
    hideSellerProfile: boolean
}

export type AdPhonePrivacyMode = 'INHERIT' | 'SHOW' | 'HIDE'

export interface AdPrivacySettings {
    hideAddress: boolean
    phoneMode: AdPhonePrivacyMode
    hideName: boolean
    hideSellerProfile: boolean
    customDisplayName: string
    baseState: string
    baseCity: string
}

export interface EffectiveAdPrivacy {
    hideAddress: boolean
    canShowPhone: boolean
    hideRealName: boolean
    publicSellerName: string
    hideProfileLink: boolean
    isPrivateListing: boolean
    baseLocationLabel: string
}

export const DEFAULT_USER_PRIVACY: UserPrivacySettings = {
    hideAddressPublicly: false,
    hidePhonePublicly: false,
    hideNamePublicly: false,
    publicAlias: 'Private Seller',
    hideSellerProfile: false,
}

export const DEFAULT_AD_PRIVACY: AdPrivacySettings = {
    hideAddress: false,
    phoneMode: 'INHERIT',
    hideName: false,
    hideSellerProfile: false,
    customDisplayName: '',
    baseState: '',
    baseCity: '',
}

function safeDecodeHeader(val: string | null): string | undefined {
    if (!val) return undefined
    try {
        const decoded = decodeURIComponent(val).trim()
        return decoded || undefined
    } catch {
        return val.trim() || undefined
    }
}

function parseDeviceFromUA(ua: string): { device: string; browser: string } {
    const lower = ua.toLowerCase()
    let device = 'Desktop'
    if (/iphone|ipod/.test(lower)) device = 'Mobile (iOS)'
    else if (/ipad/.test(lower)) device = 'Tablet (iPad)'
    else if (/android/.test(lower) && /mobile/.test(lower)) device = 'Mobile (Android)'
    else if (/android/.test(lower)) device = 'Tablet (Android)'
    else if (/windows/.test(lower)) device = 'Desktop (Windows)'
    else if (/mac os|macintosh/.test(lower)) device = 'Desktop (macOS)'
    else if (/linux/.test(lower)) device = 'Desktop (Linux)'

    let browser = 'Browser'
    if (/edg\//.test(lower)) browser = 'Edge'
    else if (/opr\/|opera/.test(lower)) browser = 'Opera'
    else if (/chrome\//.test(lower) && !/edg\//.test(lower)) browser = 'Chrome'
    else if (/safari\//.test(lower) && !/chrome\//.test(lower)) browser = 'Safari'
    else if (/firefox\//.test(lower)) browser = 'Firefox'

    return { device, browser }
}

/**
 * Captures the real request IP, Vercel/Cloudflare geo headers, and device info
 * during Server Action / Route Handler execution (Admin/Mod visibility only).
 */
export async function captureRequestOrigin(extra?: {
    baseState?: string
    baseCity?: string
}): Promise<PosterOriginMeta> {
    try {
        const h = await headers()
        const forwardedFor = h.get('x-forwarded-for')
        const rawIp =
            (forwardedFor ? forwardedFor.split(',')[0]?.trim() : '') ||
            h.get('cf-connecting-ip')?.trim() ||
            h.get('x-real-ip')?.trim() ||
            'Unknown'

        const city = safeDecodeHeader(h.get('x-vercel-ip-city') || h.get('cf-ipcity'))
        const region = safeDecodeHeader(h.get('x-vercel-ip-country-region') || h.get('cf-region'))
        const country = safeDecodeHeader(h.get('x-vercel-ip-country') || h.get('cf-ipcountry'))
        const ua = h.get('user-agent') || ''
        const { device, browser } = parseDeviceFromUA(ua)

        return {
            ip: rawIp,
            city,
            region,
            country,
            device,
            browser,
            userAgent: ua.slice(0, 180) || undefined,
            baseState: extra?.baseState?.trim() || undefined,
            baseCity: extra?.baseCity?.trim() || undefined,
            recordedAt: new Date().toISOString(),
        }
    } catch {
        return {
            ip: 'Unknown',
            device: 'Unknown',
            baseState: extra?.baseState?.trim() || undefined,
            baseCity: extra?.baseCity?.trim() || undefined,
            recordedAt: new Date().toISOString(),
        }
    }
}

export async function saveAdOriginMeta(
    adId: string,
    extra?: { baseState?: string; baseCity?: string }
): Promise<PosterOriginMeta | null> {
    try {
        const meta = await captureRequestOrigin(extra)
        await prisma.systemSetting.upsert({
            where: { key: `ad_origin_${adId}` },
            update: { value: JSON.stringify(meta) },
            create: { key: `ad_origin_${adId}`, value: JSON.stringify(meta) },
        })
        return meta
    } catch (err) {
        console.error('saveAdOriginMeta error:', err)
        return null
    }
}

export async function saveUserOriginMeta(userId: string): Promise<PosterOriginMeta | null> {
    try {
        const meta = await captureRequestOrigin()
        await prisma.systemSetting.upsert({
            where: { key: `user_origin_${userId}` },
            update: { value: JSON.stringify(meta) },
            create: { key: `user_origin_${userId}`, value: JSON.stringify(meta) },
        })
        return meta
    } catch (err) {
        console.error('saveUserOriginMeta error:', err)
        return null
    }
}

export async function getAdOriginMetaMap(adIds: string[]): Promise<Map<string, PosterOriginMeta>> {
    const map = new Map<string, PosterOriginMeta>()
    if (!adIds.length) return map
    try {
        const keys = Array.from(new Set(adIds)).map(id => `ad_origin_${id}`)
        const rows = await prisma.systemSetting.findMany({
            where: { key: { in: keys } },
        })
        for (const row of rows) {
            const adId = row.key.replace(/^ad_origin_/, '')
            try {
                map.set(adId, JSON.parse(row.value) as PosterOriginMeta)
            } catch {
                // ignore malformed JSON
            }
        }
    } catch {
        // ignore
    }
    return map
}

export async function getUserOriginMetaMap(userIds: string[]): Promise<Map<string, PosterOriginMeta>> {
    const map = new Map<string, PosterOriginMeta>()
    if (!userIds.length) return map
    try {
        const keys = Array.from(new Set(userIds)).map(id => `user_origin_${id}`)
        const rows = await prisma.systemSetting.findMany({
            where: { key: { in: keys } },
        })
        for (const row of rows) {
            const userId = row.key.replace(/^user_origin_/, '')
            try {
                map.set(userId, JSON.parse(row.value) as PosterOriginMeta)
            } catch {
                // ignore
            }
        }
    } catch {
        // ignore
    }
    return map
}

export function formatOriginSummary(meta?: PosterOriginMeta | null): string {
    if (!meta) return ''
    const geoParts = [meta.city, meta.region, meta.country].filter(Boolean)
    const geoText = geoParts.length > 0 ? geoParts.join(', ') : 'Geo N/A'
    const deviceText = [meta.device, meta.browser].filter(Boolean).join(' · ')
    return `${geoText} | IP: ${meta.ip}${deviceText ? ` | ${deviceText}` : ''}`
}

export async function hasUserUnlockedPrivacy(
    userId: string,
    role?: string | null
): Promise<boolean> {
    if (role === 'ADMIN' || role === 'MODERATOR' || role === 'PREMIUM') {
        return true
    }
    try {
        const rows = await prisma.systemSetting.findMany({
            where: {
                key: {
                    in: [
                        `user_privacy_unlocked_${userId}`,
                        `user_plan_${userId}`,
                        `user_views_unlocked_${userId}`,
                    ],
                },
            },
        })
        return rows.length > 0
    } catch {
        return false
    }
}

export async function getUserPrivacySettings(
    userId: string,
    showPhonePubliclyFallback?: boolean | null
): Promise<UserPrivacySettings> {
    const fallbackHidePhone = showPhonePubliclyFallback === false
    try {
        const row = await prisma.systemSetting.findUnique({
            where: { key: `user_privacy_${userId}` },
        })
        if (!row?.value) {
            return { ...DEFAULT_USER_PRIVACY, hidePhonePublicly: fallbackHidePhone }
        }
        const parsed = JSON.parse(row.value) as Partial<UserPrivacySettings>
        return {
            hideAddressPublicly: Boolean(parsed.hideAddressPublicly),
            hidePhonePublicly:
                typeof parsed.hidePhonePublicly === 'boolean' ? parsed.hidePhonePublicly : fallbackHidePhone,
            hideNamePublicly: Boolean(parsed.hideNamePublicly),
            publicAlias: (parsed.publicAlias || '').trim() || 'Private Seller',
            hideSellerProfile: Boolean(parsed.hideSellerProfile),
        }
    } catch {
        return { ...DEFAULT_USER_PRIVACY, hidePhonePublicly: fallbackHidePhone }
    }
}

export async function saveUserPrivacySettings(
    userId: string,
    settings: UserPrivacySettings
): Promise<void> {
    const sanitized: UserPrivacySettings = {
        hideAddressPublicly: Boolean(settings.hideAddressPublicly),
        hidePhonePublicly: Boolean(settings.hidePhonePublicly),
        hideNamePublicly: Boolean(settings.hideNamePublicly),
        publicAlias: (settings.publicAlias || '').trim().slice(0, 40) || 'Private Seller',
        hideSellerProfile: Boolean(settings.hideSellerProfile),
    }
    await prisma.systemSetting.upsert({
        where: { key: `user_privacy_${userId}` },
        update: { value: JSON.stringify(sanitized) },
        create: { key: `user_privacy_${userId}`, value: JSON.stringify(sanitized) },
    })
}

export async function getAdPrivacySettings(adId: string): Promise<AdPrivacySettings> {
    try {
        const row = await prisma.systemSetting.findUnique({
            where: { key: `ad_privacy_${adId}` },
        })
        if (!row?.value) return { ...DEFAULT_AD_PRIVACY }
        const parsed = JSON.parse(row.value) as Partial<AdPrivacySettings>
        const mode: AdPhonePrivacyMode =
            parsed.phoneMode === 'SHOW' || parsed.phoneMode === 'HIDE' || parsed.phoneMode === 'INHERIT'
                ? parsed.phoneMode
                : 'INHERIT'
        return {
            hideAddress: Boolean(parsed.hideAddress),
            phoneMode: mode,
            hideName: Boolean(parsed.hideName),
            hideSellerProfile: Boolean(parsed.hideSellerProfile),
            customDisplayName: (parsed.customDisplayName || '').trim().slice(0, 40),
            baseState: (parsed.baseState || '').trim().slice(0, 60),
            baseCity: (parsed.baseCity || '').trim().slice(0, 60),
        }
    } catch {
        return { ...DEFAULT_AD_PRIVACY }
    }
}

export async function getAdPrivacySettingsMap(adIds: string[]): Promise<Map<string, AdPrivacySettings>> {
    const map = new Map<string, AdPrivacySettings>()
    if (!adIds.length) return map
    try {
        const keys = Array.from(new Set(adIds)).map(id => `ad_privacy_${id}`)
        const rows = await prisma.systemSetting.findMany({
            where: { key: { in: keys } },
        })
        for (const row of rows) {
            const adId = row.key.replace(/^ad_privacy_/, '')
            try {
                const parsed = JSON.parse(row.value) as Partial<AdPrivacySettings>
                const mode: AdPhonePrivacyMode =
                    parsed.phoneMode === 'SHOW' || parsed.phoneMode === 'HIDE' || parsed.phoneMode === 'INHERIT'
                        ? parsed.phoneMode
                        : 'INHERIT'
                map.set(adId, {
                    hideAddress: Boolean(parsed.hideAddress),
                    phoneMode: mode,
                    hideName: Boolean(parsed.hideName),
                    hideSellerProfile: Boolean(parsed.hideSellerProfile),
                    customDisplayName: (parsed.customDisplayName || '').trim().slice(0, 40),
                    baseState: (parsed.baseState || '').trim().slice(0, 60),
                    baseCity: (parsed.baseCity || '').trim().slice(0, 60),
                })
            } catch {
                // ignore
            }
        }
    } catch {
        // ignore
    }
    return map
}

export async function saveAdPrivacySettings(
    adId: string,
    settings: Partial<AdPrivacySettings>
): Promise<void> {
    const mode: AdPhonePrivacyMode =
        settings.phoneMode === 'SHOW' || settings.phoneMode === 'HIDE' || settings.phoneMode === 'INHERIT'
            ? settings.phoneMode
            : 'INHERIT'

    const sanitized: AdPrivacySettings = {
        hideAddress: Boolean(settings.hideAddress),
        phoneMode: mode,
        hideName: Boolean(settings.hideName),
        hideSellerProfile: Boolean(settings.hideSellerProfile),
        customDisplayName: (settings.customDisplayName || '').trim().slice(0, 40),
        baseState: (settings.baseState || '').trim().slice(0, 60),
        baseCity: (settings.baseCity || '').trim().slice(0, 60),
    }

    const isDefault =
        !sanitized.hideAddress &&
        sanitized.phoneMode === 'INHERIT' &&
        !sanitized.hideName &&
        !sanitized.hideSellerProfile &&
        !sanitized.customDisplayName &&
        !sanitized.baseState &&
        !sanitized.baseCity

    if (isDefault) {
        await prisma.systemSetting.deleteMany({
            where: { key: `ad_privacy_${adId}` },
        }).catch(() => {})
        return
    }

    await prisma.systemSetting.upsert({
        where: { key: `ad_privacy_${adId}` },
        update: { value: JSON.stringify(sanitized) },
        create: { key: `ad_privacy_${adId}`, value: JSON.stringify(sanitized) },
    })
}

export function resolveEffectiveAdPrivacy(params: {
    userPrivacy: UserPrivacySettings
    adPrivacy: AdPrivacySettings
    userRealName?: string | null
    userShowPhonePublicly?: boolean | null
}): EffectiveAdPrivacy {
    const { userPrivacy, adPrivacy, userRealName, userShowPhonePublicly } = params

    const hideAddress = Boolean(adPrivacy.hideAddress || userPrivacy.hideAddressPublicly)

    let canShowPhone: boolean
    if (adPrivacy.phoneMode === 'HIDE') {
        canShowPhone = false
    } else if (adPrivacy.phoneMode === 'SHOW') {
        canShowPhone = true
    } else {
        canShowPhone = userShowPhonePublicly !== false && !userPrivacy.hidePhonePublicly
    }

    const hideRealName = Boolean(adPrivacy.hideName || userPrivacy.hideNamePublicly)
    const publicSellerName = hideRealName
        ? adPrivacy.customDisplayName || userPrivacy.publicAlias || 'Private Seller'
        : userRealName || 'MyAdsIndia Member'

    const hideProfileLink = Boolean(adPrivacy.hideSellerProfile || userPrivacy.hideSellerProfile)
    const isPrivateListing = Boolean(hideAddress || !canShowPhone || hideRealName || hideProfileLink)
    const baseLocationLabel = [adPrivacy.baseCity, adPrivacy.baseState].filter(Boolean).join(', ')

    return {
        hideAddress,
        canShowPhone,
        hideRealName,
        publicSellerName,
        hideProfileLink,
        isPrivateListing,
        baseLocationLabel,
    }
}
