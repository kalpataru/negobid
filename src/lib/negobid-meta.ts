/**
 * NegoBid — Core Domain Constants, Helpers & Multi-Currency Formatters
 * Supports India-first MSME workflows (INR, GSTIN, Pan-India) + Global Export readiness.
 */

export type ListingType = 'BUYER_REQUIREMENT' | 'SELLER_BUSINESS'

export const LISTING_TYPE_META: Record<
    ListingType,
    {
        label: string
        shortLabel: string
        badgeColor: string
        badgeBg: string
        icon: string
        ctaLabel: string
        description: string
    }
> = {
    BUYER_REQUIREMENT: {
        label: 'Buyer Requirement (RFQ)',
        shortLabel: 'Buyer RFQ',
        badgeColor: '#1d4ed8',
        badgeBg: 'rgba(37, 99, 235, 0.12)',
        icon: '🎯',
        ctaLabel: 'Submit Seller Bid',
        description: 'Buyer posted specs & budget — verified sellers submit structured bids.',
    },
    SELLER_BUSINESS: {
        label: 'Verified Business & Catalog',
        shortLabel: 'Business Storefront',
        badgeColor: '#047857',
        badgeBg: 'rgba(16, 185, 129, 0.13)',
        icon: '🏢',
        ctaLabel: 'Inquire / Negotiate',
        description: 'Seller listed business capabilities — buyers ask, request samples, or counter-offer.',
    },
}

export const BUSINESS_TYPES = [
    { value: 'MANUFACTURER', label: 'Manufacturer / Factory', icon: '🏭' },
    { value: 'WHOLESALER', label: 'Wholesaler / Bulk Trader', icon: '📦' },
    { value: 'DISTRIBUTOR', label: 'Authorized Distributor', icon: '🚚' },
    { value: 'SERVICE_PROVIDER', label: 'Service Provider / Agency', icon: '💼' },
    { value: 'EXPORTER', label: 'Exporter / Global Supplier', icon: '🌍' },
] as const

export const SERVICE_COVERAGE_OPTIONS = [
    { value: 'LOCAL', label: 'Local City / District' },
    { value: 'STATE', label: 'State-Wide Supply' },
    { value: 'PAN_INDIA', label: 'Pan-India Delivery' },
    { value: 'GLOBAL_EXPORT', label: 'Pan-India + Global Export' },
] as const

export const QUANTITY_UNITS = [
    'Pieces',
    'Units',
    'Boxes',
    'Kg',
    'Tons',
    'Meters',
    'Liters',
    'Sets',
    'Packs',
    'Sq.Ft',
    'Projects',
    'Hours',
] as const

export const DELIVERY_TIMELINES = [
    'Immediate (1–3 Days)',
    'Within 7 Days',
    'Within 15 Days',
    '15–30 Days',
    'Monthly Recurring Contract',
    'Flexible Timeline',
] as const

export const PAYMENT_TERMS_PRESETS = [
    '100% Against Delivery / Inspection',
    '30% Advance, 70% Before Dispatch',
    '50% Advance, 50% On Completion',
    'Milestone-Based Payment',
    'Net 15 / Net 30 Credit (Verified Buyers)',
    'Letter of Credit (LC) / Export Terms',
] as const

export const SUPPORTED_CURRENCIES = [
    { code: 'INR', symbol: '₹', label: 'INR (₹) — Indian Rupee', locale: 'en-IN' },
    { code: 'USD', symbol: '$', label: 'USD ($) — US Dollar', locale: 'en-US' },
    { code: 'AED', symbol: 'AED ', label: 'AED — UAE Dirham', locale: 'en-AE' },
    { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro', locale: 'en-IE' },
    { code: 'GBP', symbol: '£', label: 'GBP (£) — British Pound', locale: 'en-GB' },
] as const

export const SUPPORTED_COUNTRIES = [
    { code: 'IN', name: 'India', flag: '🇮🇳' },
    { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
    { code: 'US', name: 'United States', flag: '🇺🇸' },
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
    { code: 'GLOBAL', name: 'Global / International', flag: '🌍' },
] as const

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i

export function isValidIndianGstin(gstin?: string | null): boolean {
    if (!gstin) return false
    return GSTIN_REGEX.test(gstin.trim())
}

export function maskGstinForPublic(gstin?: string | null): string | null {
    if (!gstin) return null
    const clean = gstin.trim().toUpperCase()
    if (clean.length < 10) return null
    return `${clean.slice(0, 4)}•••••••${clean.slice(-3)}`
}

export function formatDealMoney(amount?: number | null, currencyCode: string = 'INR'): string {
    if (amount === null || amount === undefined || isNaN(amount) || amount <= 0) {
        return 'Open for Quotes'
    }
    const found = SUPPORTED_CURRENCIES.find(c => c.code === currencyCode) || SUPPORTED_CURRENCIES[0]
    try {
        return new Intl.NumberFormat(found.locale, {
            style: 'currency',
            currency: found.code,
            maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
        }).format(amount)
    } catch {
        return `${found.symbol}${amount.toLocaleString('en-IN')}`
    }
}

export function formatBudgetRange(
    min?: number | null,
    max?: number | null,
    fallbackPrice?: number | null,
    currencyCode: string = 'INR'
): string {
    const cleanMin = min && min > 0 ? min : 0
    const cleanMax = max && max > 0 ? max : 0
    if (cleanMin > 0 && cleanMax > 0 && cleanMax > cleanMin) {
        return `${formatDealMoney(cleanMin, currencyCode)} – ${formatDealMoney(cleanMax, currencyCode)}`
    }
    if (cleanMax > 0) return `Up to ${formatDealMoney(cleanMax, currencyCode)}`
    if (cleanMin > 0) return `From ${formatDealMoney(cleanMin, currencyCode)}`
    if (fallbackPrice && fallbackPrice > 0) return formatDealMoney(fallbackPrice, currencyCode)
    return 'Open to Seller Bids'
}

export function getBusinessTypeLabel(value?: string | null): string {
    if (!value) return 'Verified Business'
    const found = BUSINESS_TYPES.find(b => b.value === value)
    return found ? found.label : value
}

export function getCoverageLabel(value?: string | null): string {
    if (!value) return 'Pan-India'
    const found = SERVICE_COVERAGE_OPTIONS.find(c => c.value === value)
    return found ? found.label : value
}
