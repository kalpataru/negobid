'use client'

import { createAd, saveAdDraft, toggleUserAdPublishStatus, deleteAd } from '@/app/actions/ad'
import {
    generateDescriptionFromPhotoAction,
    generateAdImageFromDescriptionAction,
} from '@/app/actions/ai-post-helper'
import { resendVerificationEmail } from '@/app/actions/auth'
import { indianStates, getPopularLocalitiesForCity } from '@/lib/india-data'
import { useState, useMemo, useEffect, useActionState, useCallback, useRef } from 'react'
import MultiImageUpload from '@/components/multi-image-upload'
import CategoryImagePicker from '@/components/category-image-picker'
import CategorySpecInputs from '@/components/category-spec-inputs'
import AdPrivacyControls from '@/components/ad-privacy-controls'
import PhoneVerificationCard from '@/components/phone-verification-card'
import BotShieldFields from '@/components/bot-shield-fields'
import {
    BottomActionStatusBanner,
    FieldErrorGlow,
    GlowFlashMessage,
    focusElementSmoothly,
    getGlowInputStyle,
    mapServerErrorToField,
    type PostFieldKey,
} from '@/components/form-field-feedback'
import AiBoostUnlockModal, {
    type AiStudioMode,
    getHumanStarterSentences,
    cleanAndHumanizeText,
} from '@/components/ai-post-studio-modal'
import {
    getQuickTagsForCategory,
    getCategoryBulletTheme,
    isQuickTagSelected,
    toggleQuickTagBulletLine,
    CATEGORY_SPEC_CONFIG,
    parseCategorySpecs,
    cleanDescriptionWithoutSpecs,
} from '@/lib/ad-spec-helper'
import { parseImages, DEFAULT_AD_PLACEHOLDER, getRealAdImages } from '@/lib/image-helper'
import { CATEGORIES } from '@/lib/seo'
import {
    CATEGORIES_DATA,
    getCategoryMeta,
    suggestCategoriesFromText,
    getCategorySuggestedPoints,
} from '@/lib/categories-data'
import PolicyFlashAlert, { evaluateLivePolicyViolation } from '@/components/policy-flash-alert'
import {
    findDuplicateAdMatch,
    validateListingQuality,
    MAX_FREE_ADS_PER_USER,
    MAX_ACTIVE_FREE_ADS,
    MAX_FREE_PHOTOS_PER_AD,
} from '@/lib/ad-quality'
import {
    detectBlockedAdText,
    detectPhoneOrUrlInAd,
    stripPhoneAndUrlsFromText,
} from '@/lib/scam-filter'
import { formatPrice } from '@/lib/formatters'
import {
    BUSINESS_TYPES,
    DELIVERY_TIMELINES,
    QUANTITY_UNITS,
    SERVICE_COVERAGE_OPTIONS,
    SUPPORTED_COUNTRIES,
    SUPPORTED_CURRENCIES,
    isValidIndianGstin,
    type ListingType,
} from '@/lib/negobid-meta'
import Link from 'next/link'

function SubmitButton({
    isSubmitting,
    isUploadingPhotos,
    isQuotaReached,
    isDuplicateDetected,
    isEmailBlocked,
    isPhoneBlocked,
    isImageBlocked,
    hasActiveBoost,
}: {
    isSubmitting: boolean
    isUploadingPhotos?: boolean
    isQuotaReached?: boolean
    isDuplicateDetected?: boolean
    isEmailBlocked?: boolean
    isPhoneBlocked?: boolean
    isImageBlocked?: boolean
    hasActiveBoost?: boolean
}) {
    return (
        <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="btn btn-primary btn-lg"
            style={{
                width: '100%',
                fontWeight: 850,
                fontSize: '1rem',
                padding: '0.92rem 1.5rem',
                borderRadius: '13px',
                background: hasActiveBoost
                    ? 'linear-gradient(135deg, #ff6b00 0%, #d97706 100%)'
                    : undefined,
                boxShadow: isSubmitting ? 'none' : '0 8px 22px hsl(var(--primary) / 0.32)',
                opacity: isSubmitting ? 0.75 : 1,
                filter: 'none',
                cursor: isSubmitting ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                transition: 'background 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease',
            }}
        >
            {isSubmitting ? (
                <span>⏳ Publishing Your Ad...</span>
            ) : isUploadingPhotos ? (
                <span>⏳ Uploading Photos... Click When Ready</span>
            ) : isEmailBlocked ? (
                <span>✉️ Verify Email Above &amp; Publish Ad</span>
            ) : isPhoneBlocked ? (
                <span>📱 Verify Mobile OTP Above &amp; Publish Ad</span>
            ) : isImageBlocked ? (
                <span>📌 Submit Without Image (Stays Unpublished)</span>
            ) : isQuotaReached ? (
                <span>🛑 Plan Limit Reached — Manage Slots Above</span>
            ) : isDuplicateDetected ? (
                <span>⚠️ Duplicate Ad — Edit Existing Listing</span>
            ) : hasActiveBoost ? (
                <span>⭐ Publish Featured Boosted Ad Now</span>
            ) : (
                <span>🚀 Publish Listing on NegoBid</span>
            )}
        </button>
    )
}

export default function PostAdPage() {
    const [state, dispatch, isSubmitting] = useActionState(createAd, null)
    const [isUploadingPhotos, setIsUploadingPhotos] = useState(false)
    const [failedPhotoCount, setFailedPhotoCount] = useState(0)
    const [previewImages, setPreviewImages] = useState<string[]>([])
    const [aiGeneratedImages, setAiGeneratedImages] = useState<string[]>([])
    const [stockImageToggle, setStockImageToggle] = useState<{ url: string; seq: number } | null>(null)
    const [restoredDraftImages, setRestoredDraftImages] = useState<string[]>([])
    const [restoredDraftSpecs, setRestoredDraftSpecs] = useState<Record<string, string>>({})
    const [draftLoadKey, setDraftLoadKey] = useState(0)
    const [activeDraftId, setActiveDraftId] = useState('')
    const [isSavingDraft, setIsSavingDraft] = useState(false)
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<PostFieldKey, string>>>({})
    const [flashBanner, setFlashBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const [bottomFeedback, setBottomFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const [photoPolicyFlash, setPhotoPolicyFlash] = useState<string | null>(null)
    const [submitPolicyFlash, setSubmitPolicyFlash] = useState<string | null>(null)
    const formRef = useRef<HTMLFormElement | null>(null)
    const bottomBarRef = useRef<HTMLDivElement | null>(null)
    const autoLoadedUrlDraftRef = useRef(false)
    const [locationNotice, setLocationNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

    // NegoBid Strictly Two-Mode Engine State (BUYER_REQUIREMENT | SELLER_BUSINESS)
    const [listingType, setListingType] = useState<ListingType>('SELLER_BUSINESS')
    const [countryCode, setCountryCode] = useState('IN')
    const [currencyCode, setCurrencyCode] = useState('INR')
    // Buyer RFQ state
    const [rfqQuantity, setRfqQuantity] = useState('')
    const [rfqUnit, setRfqUnit] = useState('Pieces')
    const [budgetMin, setBudgetMin] = useState('')
    const [budgetMax, setBudgetMax] = useState('')
    const [rfqDeadline, setRfqDeadline] = useState('')
    const [deliveryTimeline, setDeliveryTimeline] = useState('Within 7 Days')
    const [rfqPrivacyMode, setRfqPrivacyMode] = useState<'MASKED' | 'OPEN'>('MASKED')
    const [requireGstSeller, setRequireGstSeller] = useState(false)
    // Seller Business Storefront state
    const [companyName, setCompanyName] = useState('')
    const [businessType, setBusinessType] = useState('MANUFACTURER')
    const [gstin, setGstin] = useState('')
    const [moq, setMoq] = useState('')
    const [moqUnit, setMoqUnit] = useState('Pieces')
    const [leadTimeDays, setLeadTimeDays] = useState('7')
    const [supplyCapacity, setSupplyCapacity] = useState('')
    const [serviceCoverage, setServiceCoverage] = useState('PAN_INDIA')
    const [allowSampleRequest, setAllowSampleRequest] = useState(true)

    useEffect(() => {
        if (typeof window === 'undefined') return
        const params = new URLSearchParams(window.location.search)
        const urlType = params.get('type')
        if (urlType === 'BUYER_REQUIREMENT' || urlType === 'SELLER_BUSINESS') {
            setListingType(urlType)
        }
    }, [])

    const clearFieldError = useCallback((key: PostFieldKey) => {
        setBottomFeedback(prev => (prev?.type === 'error' ? null : prev))
        setFieldErrors(prev => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })
    }, [])

    const flagFieldAndFocus = useCallback((key: PostFieldKey, message: string, focusId?: string) => {
        setFieldErrors({ [key]: message })
        setBottomFeedback({ type: 'error', text: message })
        if (focusId) {
            focusElementSmoothly(focusId)
        }
    }, [])

    const handleUploadingChange = useCallback(
        (uploading: boolean) => {
            setIsUploadingPhotos(uploading)
            if (!uploading) clearFieldError('photos')
        },
        [clearFieldError]
    )

    const handleUploadError = useCallback(
        (errMsg: string) => {
            setPhotoPolicyFlash(errMsg)
            flagFieldAndFocus('photos', errMsg, 'step-photos-section')
        },
        [flagFieldAndFocus]
    )

    const handlePreviewUrlsChange = useCallback(
        (urls: string[]) => {
            setPreviewImages(prev =>
                prev.length === urls.length && prev.every((u, idx) => u === urls[idx]) ? prev : urls
            )
            if (urls.length > 0) clearFieldError('photos')
        },
        [clearFieldError]
    )

    useEffect(() => {
        if (!flashBanner || flashBanner.type !== 'success') return
        const t = setTimeout(() => setFlashBanner(null), 6500)
        return () => clearTimeout(t)
    }, [flashBanner])

    useEffect(() => {
        if (!bottomFeedback || bottomFeedback.type !== 'success') return
        const t = setTimeout(() => setBottomFeedback(null), 9000)
        return () => clearTimeout(t)
    }, [bottomFeedback])

    // AI Studio, Phone/URL Upgrade & Post Boost states
    const [boostUnlockedLocal, setBoostUnlockedLocal] = useState(false)
    const [unlockModalOpen, setUnlockModalOpen] = useState(false)
    const [unlockModalMode, setUnlockModalMode] = useState<AiStudioMode>('photo-to-desc')
    const [detectedContactItems, setDetectedContactItems] = useState<string[]>([])
    const [aiBusyMode, setAiBusyMode] = useState<AiStudioMode | null>(null)
    const [aiFeedback, setAiFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

    const [verification, setVerification] = useState<{
        loading: boolean
        isVerified: boolean
        emailVerificationRequired: boolean
        imageUploadRequired: boolean
        smsVerificationRequired: boolean
        phoneVerified: boolean
        phone: string
        privacyUnlocked: boolean
        privacyControlsPanelEnabled: boolean
        hasBoostCredit: boolean
        aiStudioUnlocked: boolean
        email: string
        role: string
        planLabel: string
        activeAdCount: number
        totalActiveAds: number
        maxFreeAds: number
        maxActiveAds: number
        maxPhotos: number
        existingAds: {
            id: string
            title: string
            description: string
            category: string
            customCategory?: string | null
            state?: string | null
            customState?: string | null
            city?: string | null
            locality?: string | null
            images?: string | null
            status: string
            price: number
            updatedAt?: Date | string
        }[]
    }>({
        loading: true,
        isVerified: true,
        emailVerificationRequired: false,
        imageUploadRequired: true,
        smsVerificationRequired: false,
        phoneVerified: true,
        phone: '',
        privacyUnlocked: false,
        privacyControlsPanelEnabled: false,
        hasBoostCredit: false,
        aiStudioUnlocked: false,
        email: '',
        role: 'USER',
        planLabel: 'Starter Free',
        activeAdCount: 0,
        totalActiveAds: 0,
        maxFreeAds: MAX_FREE_ADS_PER_USER,
        maxActiveAds: MAX_ACTIVE_FREE_ADS,
        maxPhotos: MAX_FREE_PHOTOS_PER_AD,
        existingAds: [],
    })
    const [resendStatus, setResendStatus] = useState<{ loading: boolean; message?: string; error?: string }>({ loading: false })
    const [resendCooldown, setResendCooldown] = useState<number>(0)
    const [managingAdId, setManagingAdId] = useState<string | null>(null)

    useEffect(() => {
        if (resendCooldown <= 0) return
        const timer = setInterval(() => setResendCooldown(prev => (prev > 0 ? prev - 1 : 0)), 1000)
        return () => clearInterval(timer)
    }, [resendCooldown])

    const quotaAbortRef = useRef<AbortController | null>(null)
    const locationAbortRef = useRef<AbortController | null>(null)
    const lastQuotaFetchAtRef = useRef<number>(0)
    const isMountedRef = useRef<boolean>(true)

    useEffect(() => {
        isMountedRef.current = true
        return () => {
            isMountedRef.current = false
            quotaAbortRef.current?.abort()
            locationAbortRef.current?.abort()
        }
    }, [])

    const refreshUserQuota = useCallback((options?: { throttled?: boolean }) => {
        const now = Date.now()
        if (options?.throttled && now - lastQuotaFetchAtRef.current < 10000) {
            return
        }
        lastQuotaFetchAtRef.current = now

        quotaAbortRef.current?.abort()
        const controller = new AbortController()
        quotaAbortRef.current = controller

        fetch('/api/user/post-context', {
            method: 'GET',
            cache: 'no-store',
            credentials: 'include',
            signal: controller.signal,
        })
            .then(r => (r.ok ? r.json() : null))
            .then(res => {
                if (!isMountedRef.current || controller.signal.aborted) return
                if (!res) {
                    setVerification(prev => ({ ...prev, loading: false }))
                    return
                }
                setVerification({
                    loading: false,
                    isVerified: res.emailVerified,
                    emailVerificationRequired: Boolean((res as any).emailVerificationRequired),
                    imageUploadRequired: true,
                    smsVerificationRequired: Boolean((res as any).smsVerificationRequired),
                    phoneVerified: Boolean((res as any).phoneVerified),
                    phone: (res as any).phone || '',
                    privacyUnlocked: Boolean((res as any).privacyUnlocked || (res as any).planKey !== 'FREE' || res.role !== 'USER'),
                    privacyControlsPanelEnabled: Boolean((res as any).privacyControlsPanelEnabled),
                    hasBoostCredit: Boolean((res as any).hasBoostCredit),
                    aiStudioUnlocked: Boolean((res as any).aiStudioUnlocked || (res as any).planKey !== 'FREE' || res.role !== 'USER'),
                    email: res.email,
                    role: res.role || 'USER',
                    planLabel: (res as any).planLabel || 'Starter Free',
                    activeAdCount: res.activeAdCount ?? 0,
                    totalActiveAds: (res as any).totalActiveAds ?? 0,
                    maxFreeAds: res.maxFreeAds ?? MAX_FREE_ADS_PER_USER,
                    maxActiveAds: (res as any).maxActiveAds ?? MAX_ACTIVE_FREE_ADS,
                    maxPhotos: (res as any).maxPhotos ?? MAX_FREE_PHOTOS_PER_AD,
                    existingAds: res.existingAds || [],
                })
                if ((res as any).companyName) {
                    setCompanyName(prev => prev || String((res as any).companyName))
                }
                if ((res as any).businessType) {
                    setBusinessType(prev => (prev === 'MANUFACTURER' ? String((res as any).businessType) : prev))
                }
                if ((res as any).gstin) {
                    setGstin(prev => prev || String((res as any).gstin))
                }
                if ((res as any).countryCode) {
                    setCountryCode(prev => (prev === 'IN' ? String((res as any).countryCode) : prev))
                }
                if ((res as any).defaultCurrency) {
                    setCurrencyCode(prev => (prev === 'INR' ? String((res as any).defaultCurrency) : prev))
                }
            })
            .catch(() => {
                if (isMountedRef.current && !controller.signal.aborted) {
                    setVerification(prev => ({ ...prev, loading: false }))
                }
            })
    }, [])

    useEffect(() => {
        refreshUserQuota()
    }, [refreshUserQuota])

    useEffect(() => {
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                refreshUserQuota({ throttled: true })
            }
        }
        document.addEventListener('visibilitychange', handleVisibility)
        return () => {
            document.removeEventListener('visibilitychange', handleVisibility)
        }
    }, [refreshUserQuota])

    useEffect(() => {
        if (state?.error) {
            const mapped = mapServerErrorToField(state.error, 'post')
            setFieldErrors({ [mapped.field]: state.error })
            setBottomFeedback({ type: 'error', text: state.error })
            if (mapped.focusId) {
                focusElementSmoothly(mapped.focusId)
            } else {
                bottomBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }
        }
    }, [state])

    const handleResendVerification = async () => {
        if (resendCooldown > 0 || resendStatus.loading) return
        setResendStatus({ loading: true })
        try {
            const res = await resendVerificationEmail(verification.email)
            if (res?.success) {
                setResendCooldown(30)
                setResendStatus({
                    loading: false,
                    message: res.message || `Verification link sent to ${verification.email}!`,
                })
            } else {
                if ((res as any)?.cooldownSeconds) {
                    setResendCooldown((res as any).cooldownSeconds)
                }
                setResendStatus({ loading: false, error: res?.error || 'Failed to send verification email.' })
            }
        } catch {
            setResendStatus({ loading: false, error: 'Network error. Please try again.' })
        }
    }

    const [title, setTitle] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('')
    const [selectedSubcategory, setSelectedSubcategory] = useState('')
    const [categorySearchQuery, setCategorySearchQuery] = useState('')
    const [customCategory, setCustomCategory] = useState('')
    const [price, setPrice] = useState('')
    const [isNegotiable, setIsNegotiable] = useState(false)
    const [isFreeAd, setIsFreeAd] = useState(false)
    const [description, setDescription] = useState('')

    const [selectedState, setSelectedState] = useState('')
    const [customState, setCustomState] = useState('')
    const [selectedCity, setSelectedCity] = useState('')
    const [locality, setLocality] = useState('')
    const [isLocating, setIsLocating] = useState(false)

    // Refs to protect manual user edits during automatic mount address detection
    const userEditedStateRef = useRef(false)
    const userEditedCityRef = useRef(false)
    const userEditedLocalityRef = useRef(false)
    const hasAutoDetectedOnOpenRef = useRef(false)

    const isAiUnlocked = verification.aiStudioUnlocked || boostUnlockedLocal
    const hasActiveBoost = verification.hasBoostCredit || boostUnlockedLocal

    const categoryIconMap = useMemo(() => {
        const map = new Map<string, string>()
        for (const c of CATEGORIES_DATA) {
            map.set(c.name, c.icon)
        }
        return map
    }, [])

    const availableCities = useMemo(() => {
        if (!selectedState || selectedState === 'Other') return []
        const st = indianStates.find(s => s.name === selectedState)
        if (!st) return []
        if (st.cities && st.cities.length > 0) return st.cities
        const set = new Set<string>()
        st.districts.forEach(d => {
            d.cities?.forEach(c => set.add(c))
            set.add(d.name)
        })
        return Array.from(set)
    }, [selectedState])

    const quickTags = useMemo(() => {
        return getQuickTagsForCategory(selectedCategory)
    }, [selectedCategory])

    const bulletTheme = useMemo(() => {
        return getCategoryBulletTheme(selectedCategory)
    }, [selectedCategory])

    const humanStarters = useMemo(() => {
        return getHumanStarterSentences(selectedCategory, selectedCity)
    }, [selectedCategory, selectedCity])

    const hasSpecFields = useMemo(() => {
        return !!(selectedCategory && CATEGORY_SPEC_CONFIG[selectedCategory]?.length)
    }, [selectedCategory])

    const activeCategorySubcategories = useMemo(() => {
        if (!selectedCategory || selectedCategory === 'Other') return []
        return getCategoryMeta(selectedCategory).subcategories || []
    }, [selectedCategory])

    const smartCategorySuggestions = useMemo(() => {
        const q = categorySearchQuery.trim() || title.trim()
        return suggestCategoriesFromText(q)
    }, [categorySearchQuery, title])

    const popularCityLocalities = useMemo(() => {
        return getPopularLocalitiesForCity(selectedCity)
    }, [selectedCity])

    const categorySuggestedPoints = useMemo(() => {
        return getCategorySuggestedPoints(selectedCategory)
    }, [selectedCategory])

    useEffect(() => {
        if (state?.error) {
            setSubmitPolicyFlash(state.error)
        }
    }, [state])

    const livePolicyAlert = useMemo(() => {
        const isPaidOrBoostedPoster =
            verification.role === 'ADMIN' ||
            verification.role === 'MODERATOR' ||
            isAiUnlocked ||
            hasActiveBoost
        return evaluateLivePolicyViolation({
            title,
            description,
            locality,
            customCategory,
            isPaidOrBoosted: isPaidOrBoostedPoster,
            photoError: photoPolicyFlash,
            submitError: submitPolicyFlash,
        })
    }, [
        title,
        description,
        locality,
        customCategory,
        verification.role,
        isAiUnlocked,
        hasActiveBoost,
        photoPolicyFlash,
        submitPolicyFlash,
    ])

    const handleToggleBulletTag = (tag: string) => {
        clearFieldError('description')
        setDescription(prev => {
            const { nextText } = toggleQuickTagBulletLine(prev, tag, bulletTheme.textBullet)
            return nextText
        })
    }

    const handleApplyHumanStarter = (starterText: string) => {
        clearFieldError('description')
        setDescription(prev => {
            const cleanPrev = prev.trim()
            if (!cleanPrev) return starterText
            if (cleanPrev.toLowerCase().includes(starterText.toLowerCase())) {
                return cleanPrev
                    .replace(starterText, '')
                    .replace(/\n{3,}/g, '\n\n')
                    .trim()
            }
            return `${starterText}\n\n${cleanPrev}`
        })
    }

    const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        userEditedStateRef.current = true
        clearFieldError('state')
        setSelectedState(e.target.value)
        setSelectedCity('')
    }

    const applyDetectedLocationData = useCallback(
        (
            rawState?: string,
            rawCity?: string,
            rawFullAddress?: string,
            matchedFromServer?: string | null,
            respectManualEdits = false
        ) => {
            let finalStateLabel = ''
            const finalCityLabel = (rawCity || '').trim()
            const addressCandidate = (rawFullAddress || '').trim()

            if (!respectManualEdits || !userEditedStateRef.current) {
                if (matchedFromServer && indianStates.some(s => s.name === matchedFromServer)) {
                    setSelectedState(matchedFromServer)
                    finalStateLabel = matchedFromServer
                } else if (rawState) {
                    const stLower = rawState.trim().toLowerCase()
                    const aliasMap: Record<string, string> = {
                        'nct of delhi': 'Delhi',
                        'national capital territory of delhi': 'Delhi',
                        'new delhi': 'Delhi',
                        'orissa': 'Odisha',
                        'pondicherry': 'Puducherry',
                        'uttaranchal': 'Uttarakhand',
                        'jammu & kashmir': 'Jammu and Kashmir',
                    }
                    const normalizedSt = aliasMap[stLower] || rawState.trim()
                    const matched = indianStates.find(
                        s =>
                            s.name.toLowerCase() === normalizedSt.toLowerCase() ||
                            normalizedSt.toLowerCase().includes(s.name.toLowerCase()) ||
                            s.name.toLowerCase().includes(normalizedSt.toLowerCase())
                    )
                    if (matched) {
                        setSelectedState(matched.name)
                        finalStateLabel = matched.name
                    } else {
                        setSelectedState('Other')
                        setCustomState(rawState.trim())
                        finalStateLabel = rawState.trim()
                    }
                }
            }

            if (finalCityLabel && (!respectManualEdits || !userEditedCityRef.current)) {
                setSelectedCity(finalCityLabel)
            }

            const resolvedAddress =
                addressCandidate ||
                [finalCityLabel, finalStateLabel].filter(Boolean).join(', ')

            if (resolvedAddress && (!respectManualEdits || !userEditedLocalityRef.current)) {
                setLocality(resolvedAddress)
            }

            if (resolvedAddress || finalStateLabel || finalCityLabel) {
                setLocationNotice({
                    text: `✓ Current address auto-loaded: ${resolvedAddress || [finalCityLabel, finalStateLabel].filter(Boolean).join(', ')}`,
                    type: 'success',
                })
                return true
            }
            return false
        },
        []
    )

    const fallbackToServerLocationDetect = useCallback(
        async (lat?: number, lon?: number, respectManualEdits = false) => {
            if (!isMountedRef.current) return false
            locationAbortRef.current?.abort()
            const locController = new AbortController()
            locationAbortRef.current = locController

            try {
                const query =
                    typeof lat === 'number' && typeof lon === 'number'
                        ? `?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`
                        : ''
                const res = await fetch(`/api/location/detect${query}`, {
                    cache: 'no-store',
                    signal: locController.signal,
                })
                if (res.ok && isMountedRef.current && !locController.signal.aborted) {
                    const data = await res.json()
                    if (
                        applyDetectedLocationData(
                            data.state,
                            data.city,
                            data.fullAddress || data.locality,
                            data.matchedState,
                            respectManualEdits
                        )
                    ) {
                        return true
                    }
                }
            } catch {
                if (!isMountedRef.current || locController.signal.aborted) return false
            }

            try {
                const bdcUrl =
                    typeof lat === 'number' && typeof lon === 'number'
                        ? `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
                        : 'https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en'
                const bdcRes = await fetch(bdcUrl, { signal: locController.signal })
                if (bdcRes.ok && isMountedRef.current && !locController.signal.aborted) {
                    const bdc = await bdcRes.json()
                    const st = bdc.principalSubdivision || ''
                    const ct = bdc.city || bdc.locality || ''
                    const sub = bdc.locality && bdc.locality !== bdc.city ? bdc.locality : ''
                    const pin = bdc.postcode ? ` - ${bdc.postcode}` : ''
                    const fullAddr = [sub, ct, st].filter(Boolean).join(', ') + pin
                    if (applyDetectedLocationData(st, ct, fullAddr, null, respectManualEdits)) {
                        return true
                    }
                }
            } catch {
                // ignore
            }
            return false
        },
        [applyDetectedLocationData]
    )

    const handleAutoDetectLocation = useCallback(
        async (options?: { autoOnOpen?: boolean }) => {
            const isAuto = Boolean(options?.autoOnOpen)
            if (!isAuto) {
                userEditedStateRef.current = false
                userEditedCityRef.current = false
                userEditedLocalityRef.current = false
            }

            setIsLocating(true)
            if (!isAuto) setLocationNotice(null)

            // Fast initial IP prefill when opening form so fields aren't blank while waiting on GPS permission
            if (isAuto) {
                fallbackToServerLocationDetect(undefined, undefined, true).catch(() => {})
            }

            const finishWithCoordsOrFallback = async (lat?: number, lon?: number) => {
                if (!isMountedRef.current) return
                const ok = await fallbackToServerLocationDetect(lat, lon, isAuto)
                if (!isMountedRef.current) return
                if (!ok && !isAuto) {
                    setLocationNotice({
                        text: 'Could not auto-detect your address. Please enter your State, City & Area below.',
                        type: 'error',
                    })
                }
                setIsLocating(false)
            }

            if (typeof navigator === 'undefined' || !navigator.geolocation) {
                await finishWithCoordsOrFallback()
                return
            }

            // On automatic form open: fill address silently via IP/Edge geo first, and only query
            // high-accuracy GPS automatically if geolocation permission was already granted
            // (prevents a native browser permission popup from covering top navigation links on open).
            if (isAuto && navigator.permissions?.query) {
                try {
                    const permStatus = await navigator.permissions.query({ name: 'geolocation' as PermissionName })
                    if (!isMountedRef.current) return
                    if (permStatus.state !== 'granted') {
                        await finishWithCoordsOrFallback()
                        return
                    }
                } catch {
                    // continue if Permissions API is unavailable
                }
            }

            let settled = false
            const safetyTimer = setTimeout(() => {
                if (!settled) {
                    settled = true
                    finishWithCoordsOrFallback()
                }
            }, 6000)

            navigator.geolocation.getCurrentPosition(
                async pos => {
                    if (settled || !isMountedRef.current) return
                    settled = true
                    clearTimeout(safetyTimer)
                    await finishWithCoordsOrFallback(pos.coords.latitude, pos.coords.longitude)
                },
                async () => {
                    if (settled || !isMountedRef.current) return
                    settled = true
                    clearTimeout(safetyTimer)
                    await finishWithCoordsOrFallback()
                },
                {
                    enableHighAccuracy: true,
                    timeout: 5500,
                    maximumAge: 60000,
                }
            )
        },
        [fallbackToServerLocationDetect]
    )

    // Auto-load user's current full address immediately when opening the posting form
    useEffect(() => {
        if (hasAutoDetectedOnOpenRef.current) return
        hasAutoDetectedOnOpenRef.current = true
        handleAutoDetectLocation({ autoOnOpen: true })
    }, [handleAutoDetectLocation])

    // AI Action 1: Generate Human Description from Uploaded Photo
    const runPhotoToDescription = useCallback(async () => {
        setAiFeedback(null)
        if (!previewImages[0]) {
            setAiFeedback({
                type: 'error',
                text: '📸 Please upload at least 1 photo in Step 3 first so AI can inspect it and write your description.',
            })
            document.getElementById('step-photos-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            return
        }

        setAiBusyMode('photo-to-desc')
        try {
            const res = await generateDescriptionFromPhotoAction({
                imageUrl: previewImages[0],
                title,
                category: selectedCategory === 'Other' ? customCategory : selectedCategory,
                price: isFreeAd ? '0' : price,
                city: selectedCity,
                locality,
            })

            if (!res.ok) {
                if (res.code === 'UPGRADE_OR_BOOST_REQUIRED') {
                    setUnlockModalMode('photo-to-desc')
                    setUnlockModalOpen(true)
                    return
                }
                setAiFeedback({ type: 'error', text: res.error || 'Could not generate description right now.' })
                return
            }

            if (res.description) {
                setDescription(res.description)
            }
            if (res.suggestedTitle && title.trim().length < 3) {
                setTitle(res.suggestedTitle)
            }
            if (res.suggestedCategory && !selectedCategory) {
                setSelectedCategory(res.suggestedCategory)
            }

            setAiFeedback({
                type: 'success',
                text: '✨ Wrote a natural, human-sounding description from your photo! Feel free to tweak any personal details.',
            })
        } catch {
            setAiFeedback({ type: 'error', text: 'Network error while generating description. Please try again.' })
        } finally {
            setAiBusyMode(null)
        }
    }, [previewImages, title, selectedCategory, customCategory, isFreeAd, price, selectedCity, locality])

    // AI Action 2: Generate Realistic Listing Photo from Description
    const runDescriptionToPhoto = useCallback(async () => {
        setAiFeedback(null)
        if (description.trim().length < 10 && title.trim().length < 5) {
            setAiFeedback({
                type: 'error',
                text: '✍️ Please write a short description (or clear title) first so AI knows what photo to generate for your ad.',
            })
            document.getElementById('ad-description')?.focus()
            return
        }

        if (previewImages.length >= verification.maxPhotos) {
            setAiFeedback({
                type: 'error',
                text: `You already have ${previewImages.length}/${verification.maxPhotos} photos uploaded. Remove one if you want to generate a new AI photo.`,
            })
            return
        }

        setAiBusyMode('desc-to-photo')
        try {
            const effState = selectedState === 'Other' ? customState : selectedState
            const res = await generateAdImageFromDescriptionAction({
                title,
                description: description.trim() || title.trim(),
                category: selectedCategory === 'Other' ? customCategory : selectedCategory,
                city: selectedCity,
                state: effState,
            })

            if (!res.ok) {
                if (res.code === 'UPGRADE_OR_BOOST_REQUIRED') {
                    setUnlockModalMode('desc-to-photo')
                    setUnlockModalOpen(true)
                    return
                }
                setAiFeedback({ type: 'error', text: res.error || 'Could not generate photo right now.' })
                return
            }

            if (res.imageUrl) {
                setAiGeneratedImages(prev => (prev.includes(res.imageUrl!) ? prev : [...prev, res.imageUrl!]))
                setAiFeedback({
                    type: 'success',
                    text: '🎨 Generated a realistic photo from your description and added it to your gallery!',
                })
                document.getElementById('step-photos-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
        } catch {
            setAiFeedback({ type: 'error', text: 'Network error while generating photo. Please try again.' })
        } finally {
            setAiBusyMode(null)
        }
    }, [description, title, previewImages.length, verification.maxPhotos, selectedState, customState, selectedCategory, customCategory, selectedCity])

    const handleClickAiStudio = (mode: AiStudioMode) => {
        if (!isAiUnlocked) {
            setUnlockModalMode(mode)
            setUnlockModalOpen(true)
            return
        }
        if (mode === 'photo-to-desc') {
            runPhotoToDescription()
        } else {
            runDescriptionToPhoto()
        }
    }

    const previewLocation = useMemo(() => {
        const effState = selectedState === 'Other' ? customState : selectedState
        const rawSegments = [locality.trim(), selectedCity.trim(), effState.trim()]
        const deduped: string[] = []
        for (const s of rawSegments) {
            if (!s) continue
            const low = s.toLowerCase()
            if (!deduped.some(ex => ex.toLowerCase() === low || ex.toLowerCase().includes(low))) {
                deduped.push(s)
            }
        }
        return deduped.length > 0 ? deduped.join(', ') : 'India'
    }, [locality, selectedCity, selectedState, customState])

    const isFreeUser = verification.role === 'USER'
    const isAdminUser = verification.role === 'ADMIN'
    const isStaffUser = verification.role === 'ADMIN' || verification.role === 'MODERATOR'
    const isEmailBlocked = !verification.loading && !isStaffUser && verification.emailVerificationRequired && !verification.isVerified
    const isPhoneBlocked = !verification.loading && !isStaffUser && verification.smsVerificationRequired && !verification.phoneVerified
    const isQuotaReached =
        !isStaffUser &&
        (verification.activeAdCount >= verification.maxFreeAds ||
            verification.totalActiveAds >= verification.maxActiveAds)

    // Step readiness indicators for clean visual guidance
    const step1Ready = title.trim().length >= 3 && Boolean(selectedCategory)
    const step2Ready =
        Boolean(selectedState === 'Other' ? customState.trim() : selectedState.trim()) &&
        selectedCity.trim().length >= 2 &&
        locality.trim().length >= 3
    const realUploadedPhotos = useMemo(() => getRealAdImages(previewImages), [previewImages])
    const step3Ready = realUploadedPhotos.length > 0
    const step4Ready = description.trim().length >= 25
    const completedStepsCount = [step1Ready, step2Ready, step3Ready, step4Ready].filter(Boolean).length

    // Live Client-Side Self-Duplicate Detection (only checks user's own ACTIVE/PENDING ads)
    const liveDuplicateMatch = useMemo(() => {
        if (title.trim().length < 8) {
            return { isDuplicate: false }
        }
        const ownActivePending = verification.existingAds
            .filter(a => a.status === 'ACTIVE' || a.status === 'PENDING')
            .map(a => ({ ...a, userId: 'self' }))
        return findDuplicateAdMatch(
            {
                title,
                description,
                category: selectedCategory || null,
                city: selectedCity || null,
                userId: 'self',
            },
            ownActivePending
        )
    }, [title, description, selectedCategory, selectedCity, verification.existingAds])

    const handleQuickUnpublish = async (adId: string) => {
        if (managingAdId) return
        setManagingAdId(adId)
        try {
            await toggleUserAdPublishStatus(adId)
        } catch {
            // Next.js redirect inside action may settle
        } finally {
            setManagingAdId(null)
            refreshUserQuota()
        }
    }

    const handleQuickDelete = async (adId: string) => {
        if (managingAdId) return
        setManagingAdId(adId)
        try {
            await deleteAd(adId)
            if (activeDraftId === adId) {
                setActiveDraftId('')
            }
        } catch {
            // Next.js redirect inside action may settle
        } finally {
            setManagingAdId(null)
            refreshUserQuota()
        }
    }

    const savedDraftAds = useMemo(
        () => verification.existingAds.filter(a => a.status === 'DRAFT'),
        [verification.existingAds]
    )

    const loadSavedDraftIntoForm = useCallback((draftAd: any) => {
        setActiveDraftId(draftAd.id)
        setTitle(draftAd.title === 'Untitled Draft Listing' ? '' : draftAd.title || '')

        if (draftAd.category && CATEGORIES.includes(draftAd.category)) {
            setSelectedCategory(draftAd.category)
            setCustomCategory(draftAd.customCategory || '')
        } else if (draftAd.category) {
            setSelectedCategory('Other')
            setCustomCategory(draftAd.customCategory || draftAd.category)
        }

        const numPrice = Number(draftAd.price || 0)
        setPrice(numPrice > 0 ? String(numPrice) : '')
        setIsFreeAd(false)

        const specs = parseCategorySpecs(draftAd.description || '')
        setRestoredDraftSpecs(specs)
        setIsNegotiable(specs['Price Negotiable'] === 'Yes')
        setDescription(cleanDescriptionWithoutSpecs(draftAd.description || '') || '')

        if (draftAd.state && draftAd.state.trim()) {
            userEditedStateRef.current = true
            if (indianStates.some(s => s.name === draftAd.state)) {
                setSelectedState(draftAd.state)
                setCustomState('')
            } else {
                setSelectedState('Other')
                setCustomState(draftAd.customState || draftAd.state)
            }
        }
        if (draftAd.city && draftAd.city.trim()) {
            userEditedCityRef.current = true
            setSelectedCity(draftAd.city)
        }
        if (draftAd.locality && draftAd.locality.trim()) {
            userEditedLocalityRef.current = true
            setLocality(draftAd.locality)
        }

        const imgs = parseImages(draftAd.images || '[]').filter(
            u => u && u !== DEFAULT_AD_PLACEHOLDER
        )
        setRestoredDraftImages(imgs)
        setPreviewImages(imgs)
        setAiGeneratedImages([])
        setDraftLoadKey(prev => prev + 1)

        setFlashBanner({
            type: 'success',
            text: `Loaded saved draft "${draftAd.title || 'Draft'}" — review details below and click Publish when ready.`,
        })
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }, [])

    // Auto-load specific draft (and focus missing field if redirected with draftError) when arriving via /dashboard/user/post?draft=<id>
    useEffect(() => {
        if (autoLoadedUrlDraftRef.current || verification.loading) return
        if (typeof window === 'undefined') return
        const params = new URLSearchParams(window.location.search)
        const draftIdParam = params.get('draft')
        const draftErrParam = params.get('draftError')
        if (draftIdParam && savedDraftAds.length > 0) {
            const target = savedDraftAds.find(d => d.id === draftIdParam)
            if (target) {
                autoLoadedUrlDraftRef.current = true
                loadSavedDraftIntoForm(target)
                if (draftErrParam) {
                    const mapped = mapServerErrorToField(draftErrParam, 'post')
                    setFieldErrors({ [mapped.field]: draftErrParam })
                    if (mapped.focusId) {
                        focusElementSmoothly(mapped.focusId)
                    } else {
                        setFlashBanner({ type: 'error', text: draftErrParam })
                    }
                }
            }
        }
    }, [verification.loading, savedDraftAds, loadSavedDraftIntoForm])

    const handleSaveDraftForLater = async () => {
        if (isSavingDraft) return
        if (isUploadingPhotos) {
            flagFieldAndFocus(
                'photos',
                'Please wait a few seconds for your photos to finish uploading before saving your draft.',
                'step-photos-section'
            )
            return
        }
        if (failedPhotoCount > 0) {
            flagFieldAndFocus(
                'photos',
                'One or more selected photos failed to upload. Please remove or retry the failed photo first.',
                'step-photos-section'
            )
            return
        }
        const safetyViolation = detectBlockedAdText({
            title,
            description,
            locality,
            customCategory,
        })
        if (safetyViolation.blocked) {
            flagFieldAndFocus(
                'description',
                safetyViolation.alertMessage || 'Please remove any shortened URLs or prohibited words.',
                'ad-description'
            )
            return
        }
        if (!title.trim() && !description.trim() && !selectedCategory) {
            flagFieldAndFocus(
                'title',
                'Please enter at least an Ad Title, Category, or short note before saving as a draft.',
                'ad-title'
            )
            return
        }
        if (!formRef.current) return

        setFieldErrors({})
        setFlashBanner(null)
        setBottomFeedback(null)
        setIsSavingDraft(true)
        bottomBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        try {
            const fd = new FormData(formRef.current)
            if (activeDraftId) {
                fd.set('draftAdId', activeDraftId)
            }
            const res = await saveAdDraft(fd)
            if (!res.ok) {
                const errStr = res.error || 'Unable to save draft right now.'
                setBottomFeedback({ type: 'error', text: errStr })
                bottomBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                return
            }
            if (res.draftId) {
                setActiveDraftId(res.draftId)
            }
            const savedMsg = !verification.isVerified && verification.emailVerificationRequired
                ? `✓ Draft saved! Please verify your email (${verification.email}) before clicking Publish.`
                : '✓ Post saved as Draft! You can continue editing now or publish anytime from My Listings.'
            setBottomFeedback({ type: 'success', text: savedMsg })
            refreshUserQuota()
            setTimeout(() => {
                bottomBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }, 60)
        } catch {
            setBottomFeedback({
                type: 'error',
                text: 'Network error while saving draft. Please check your connection and try again.',
            })
            bottomBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        } finally {
            setIsSavingDraft(false)
        }
    }

    const formattedPreviewPrice = useMemo(() => {
        if (isFreeAd) return 'Free'
        const num = Number(price)
        if (price.trim() !== '' && Number.isFinite(num) && num >= 0) {
            return num === 0 ? 'Free' : formatPrice(num)
        }
        return 'Contact for Price'
    }, [isFreeAd, price])

    return (
        <div className="animate-slide-up" style={{ width: '100%', paddingBottom: '2.5rem' }}>
            {/* Live Floating Flash Alert for Non-Approved Text, Links, or Uploaded Photos */}
            <PolicyFlashAlert
                alert={livePolicyAlert}
                onClearPhotoError={() => setPhotoPolicyFlash(null)}
                onClearSubmitError={() => setSubmitPolicyFlash(null)}
                onStripContacts={() => {
                    setTitle(prev => stripPhoneAndUrlsFromText(prev))
                    setDescription(prev => stripPhoneAndUrlsFromText(prev))
                    setLocality(prev => stripPhoneAndUrlsFromText(prev))
                    setCustomCategory(prev => stripPhoneAndUrlsFromText(prev))
                    clearFieldError('title')
                    clearFieldError('description')
                    clearFieldError('locality')
                    setFlashBanner({
                        type: 'success',
                        text: '✓ Removed phone numbers & external links — your ad is ready to post for free!',
                    })
                }}
            />

            {/* Unlock AI Ad Studio / ₹99 Phone & Link Upgrade / Boost Modal */}
            <AiBoostUnlockModal
                open={unlockModalOpen}
                mode={unlockModalMode}
                detectedContactItems={detectedContactItems}
                onRemoveContactItems={() => {
                    setTitle(prev => stripPhoneAndUrlsFromText(prev))
                    setDescription(prev => stripPhoneAndUrlsFromText(prev))
                    setLocality(prev => stripPhoneAndUrlsFromText(prev))
                    setCustomCategory(prev => stripPhoneAndUrlsFromText(prev))
                    setDetectedContactItems([])
                    setUnlockModalOpen(false)
                    clearFieldError('title')
                    clearFieldError('description')
                    clearFieldError('locality')
                    setFlashBanner({
                        type: 'success',
                        text: '✓ Removed phone numbers & web links — click "Publish Classified Ad" below to publish for free!',
                    })
                }}
                onClose={() => setUnlockModalOpen(false)}
                onRefreshPlan={refreshUserQuota}
                onUnlocked={() => {
                    setBoostUnlockedLocal(true)
                    setUnlockModalOpen(false)
                    refreshUserQuota()
                    setAiFeedback({
                        type: 'success',
                        text:
                            unlockModalMode === 'phone-or-url'
                                ? '🎉 ₹99 Ad Upgrade activated! Your phone number & web links can now be displayed publicly (+ 7-Day Featured Boost). Click Publish below!'
                                : '🎉 ₹99 Post Boost activated! AI Photo & Description tools are now unlocked and your ad will get a ⭐ 7-Day Featured Spotlight!',
                    })
                    if (unlockModalMode === 'photo-to-desc' && previewImages[0]) {
                        setTimeout(() => runPhotoToDescription(), 150)
                    } else if (
                        unlockModalMode === 'desc-to-photo' &&
                        (description.trim().length >= 10 || title.trim().length >= 5)
                    ) {
                        setTimeout(() => runDescriptionToPhoto(), 150)
                    }
                }}
            />

            {/* Streamlined Header */}
            <div
                className="dashboard-hero-banner"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.6rem',
                    padding: '0.8rem 1.05rem',
                    borderRadius: '15px',
                    marginBottom: '0.6rem',
                }}
            >
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.15rem' }}>
                        <h1 style={{ fontSize: 'clamp(1.25rem, 2.5vw, 1.58rem)', fontWeight: 900, margin: 0, letterSpacing: '-0.025em', color: 'hsl(var(--text-primary))' }}>
                            Post Your Ad
                        </h1>
                        {hasActiveBoost && (
                            <span
                                style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 850,
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '999px',
                                    background: 'linear-gradient(135deg, #ff6b00, #d97706)',
                                    color: '#fff',
                                    boxShadow: '0 4px 12px rgba(234, 88, 12, 0.25)',
                                }}
                            >
                                ⭐ 7-Day Featured Boost Active
                            </span>
                        )}
                    </div>
                    <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.82rem', margin: 0 }}>
                        Simple, genuine owner-style listing — your address auto-loads automatically for faster posting
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {!verification.loading && isFreeUser && (
                        <span
                            className="badge"
                            style={{
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                padding: '0.32rem 0.72rem',
                                borderRadius: '999px',
                                background: isQuotaReached ? 'hsl(var(--danger) / 0.14)' : 'hsl(var(--bg-card))',
                                color: isQuotaReached ? 'hsl(var(--danger))' : 'hsl(var(--primary))',
                                border: `1px solid ${isQuotaReached ? 'hsl(var(--danger) / 0.35)' : 'hsl(var(--primary) / 0.3)'}`,
                            }}
                            title={`Free Plan: Max ${verification.maxActiveAds} Live Posts at once & Max ${verification.maxFreeAds} Posts in 30 Days`}
                        >
                            {verification.totalActiveAds}/{verification.maxActiveAds} Live • {verification.activeAdCount}/{verification.maxFreeAds} in 30d
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={handleSaveDraftForLater}
                        disabled={isSavingDraft || isUploadingPhotos}
                        className="btn btn-secondary btn-sm"
                        style={{
                            fontWeight: 800,
                            borderRadius: '999px',
                            background: 'hsl(var(--bg-card))',
                            border: '1.5px solid rgba(124, 58, 237, 0.35)',
                            color: '#6d28d9',
                        }}
                    >
                        {isSavingDraft ? '⏳ Saving...' : '💾 Save Draft'}
                    </button>
                    <Link href="/dashboard/user/ads" className="btn btn-secondary btn-sm" style={{ fontWeight: 750, borderRadius: '999px', background: 'hsl(var(--bg-card))' }}>
                        My Listings
                    </Link>
                </div>
            </div>

            {/* Clean 4-Step Live Readiness Strip + Animated Completion Bar */}
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    marginBottom: '0.75rem',
                    padding: '0.65rem 0.8rem',
                    borderRadius: '16px',
                    background: 'hsl(var(--bg-card))',
                    border: '1.5px solid hsl(var(--border))',
                    boxShadow: '0 2px 10px -4px rgba(15, 23, 42, 0.05)',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.73rem', fontWeight: 850, color: 'hsl(var(--text-secondary))', letterSpacing: '0.02em' }}>
                        ✨ LISTING PROGRESS
                    </span>
                    <span
                        style={{
                            fontSize: '0.72rem',
                            fontWeight: 850,
                            color: completedStepsCount === 4 ? '#15803d' : 'hsl(var(--primary))',
                        }}
                    >
                        {completedStepsCount}/4 Steps Complete ({completedStepsCount * 25}%)
                    </span>
                </div>
                <div
                    style={{
                        height: '5px',
                        width: '100%',
                        borderRadius: '999px',
                        background: 'hsl(var(--bg-surface))',
                        overflow: 'hidden',
                    }}
                >
                    <div
                        style={{
                            height: '100%',
                            width: `${Math.max(8, completedStepsCount * 25)}%`,
                            borderRadius: '999px',
                            background:
                                completedStepsCount === 4
                                    ? 'linear-gradient(90deg, #16a34a, #10b981)'
                                    : 'linear-gradient(90deg, hsl(var(--primary)), #f59e0b)',
                            transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                    />
                </div>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: '0.45rem',
                    }}
                >
                    {[
                        { num: 1, label: 'Item & Price', done: step1Ready, targetId: 'step-item-section' },
                        { num: 2, label: 'Full Address', done: step2Ready, targetId: 'ad-state' },
                        { num: 3, label: 'Photos', done: step3Ready, targetId: 'step-photos-section' },
                        { num: 4, label: 'Description', done: step4Ready, targetId: 'ad-description' },
                    ].map(s => (
                        <button
                            key={s.num}
                            type="button"
                            onClick={() =>
                                document
                                    .getElementById(s.targetId)
                                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                            }
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.4rem 0.62rem',
                                borderRadius: '11px',
                                background: s.done ? 'hsl(142 70% 45% / 0.1)' : 'hsl(var(--bg-surface))',
                                border: `1px solid ${s.done ? 'hsl(142 70% 45% / 0.34)' : 'hsl(var(--border) / 0.7)'}`,
                                cursor: 'pointer',
                                textAlign: 'left',
                                transition: 'border-color 0.2s ease, background-color 0.2s ease',
                            }}
                        >
                            <span
                                style={{
                                    width: '22px',
                                    height: '22px',
                                    borderRadius: '50%',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.72rem',
                                    fontWeight: 900,
                                    background: s.done ? '#16a34a' : 'hsl(var(--border))',
                                    color: s.done ? '#ffffff' : 'hsl(var(--text-secondary))',
                                    flexShrink: 0,
                                }}
                            >
                                {s.done ? '✓' : s.num}
                            </span>
                            <span
                                style={{
                                    fontSize: '0.78rem',
                                    fontWeight: 800,
                                    color: s.done ? 'hsl(142 72% 28%)' : 'hsl(var(--text-secondary))',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                }}
                            >
                                {s.label}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="seller-studio-grid">
                <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    {/* Free Plan Quota Limit Banner */}
                    {!verification.loading && isQuotaReached && (
                        <div
                            id="quota-limit-banner"
                            tabIndex={-1}
                            role="alert"
                            aria-live="polite"
                            style={getGlowInputStyle(Boolean(fieldErrors.quota), {
                                padding: '1rem 1.15rem',
                                borderRadius: '14px',
                                border: '1.5px solid hsl(var(--danger) / 0.45)',
                                background: 'linear-gradient(135deg, hsl(var(--danger) / 0.08) 0%, hsl(var(--bg-card)) 100%)',
                                marginBottom: '1rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.7rem',
                            })}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                                <div>
                                    <h3 style={{ fontSize: '0.95rem', fontWeight: 900, margin: '0 0 0.2rem 0', color: 'hsl(var(--danger))' }}>
                                        🛑 Free Plan Posting Limit Reached ({verification.totalActiveAds}/{verification.maxActiveAds} Live Posts • {verification.activeAdCount}/{verification.maxFreeAds} in 30 Days)
                                    </h3>
                                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                                        Free users can keep up to <strong>{verification.maxActiveAds} live posts</strong> at once and post up to <strong>{verification.maxFreeAds} posts in 30 days</strong> (up to {verification.maxPhotos} photos/post). <Link href="/pricing" style={{ fontWeight: 800, color: 'hsl(var(--primary))' }}>Upgrade from ₹149/month</Link>, or click <strong>⏸️ Unpublish</strong> / <strong>🗑️ Delete</strong> below:
                                    </p>
                                </div>
                                <Link
                                    href="/dashboard/user/ads"
                                    className="btn btn-secondary btn-sm"
                                    style={{ fontWeight: 800, fontSize: '0.75rem', borderRadius: '999px', padding: '0.35rem 0.8rem' }}
                                >
                                    Manage All &rarr;
                                </Link>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.45rem' }}>
                                {verification.existingAds
                                    .filter(a => a.status === 'ACTIVE' || a.status === 'PENDING')
                                    .map(ad => (
                                        <div
                                            key={ad.id}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: '0.5rem',
                                                padding: '0.55rem 0.75rem',
                                                borderRadius: '10px',
                                                background: 'hsl(var(--bg-card))',
                                                border: '1px solid hsl(var(--border))',
                                            }}
                                        >
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ fontWeight: 800, fontSize: '0.82rem', color: 'hsl(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {ad.title}
                                                </div>
                                                <div style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                                                    <span>{ad.category}</span>
                                                    <span>•</span>
                                                    <span style={{ fontWeight: 750, color: 'hsl(var(--primary))' }}>{formatPrice(ad.price)}</span>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', flexShrink: 0 }}>
                                                <button
                                                    type="button"
                                                    disabled={managingAdId === ad.id}
                                                    onClick={() => handleQuickUnpublish(ad.id)}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{
                                                        padding: '0.28rem 0.55rem',
                                                        fontSize: '0.72rem',
                                                        fontWeight: 800,
                                                        color: 'hsl(30 90% 35%)',
                                                    }}
                                                >
                                                    {managingAdId === ad.id ? '...' : '⏸️ Unpublish'}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={managingAdId === ad.id}
                                                    onClick={() => handleQuickDelete(ad.id)}
                                                    className="btn btn-sm"
                                                    style={{
                                                        padding: '0.28rem 0.55rem',
                                                        fontSize: '0.72rem',
                                                        fontWeight: 800,
                                                        background: 'hsl(var(--danger) / 0.1)',
                                                        color: 'hsl(var(--danger))',
                                                        border: '1px solid hsl(var(--danger) / 0.25)',
                                                    }}
                                                >
                                                    {managingAdId === ad.id ? '...' : '🗑️'}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* Mandatory Mobile SMS Verification Gate (When Enabled by Admin) */}
                    {!verification.loading && !isStaffUser && verification.smsVerificationRequired && (
                        <div id="phone-verify-gate" tabIndex={-1} style={{ marginBottom: fieldErrors.phone ? '0.75rem' : 0 }}>
                            <PhoneVerificationCard
                                initialPhone={verification.phone}
                                isVerified={verification.phoneVerified}
                                isMandatory
                                onVerified={() => {
                                    clearFieldError('phone')
                                    refreshUserQuota()
                                }}
                            />
                            <FieldErrorGlow message={fieldErrors.phone} />
                        </div>
                    )}

                    {/* Mandatory Email Verification Gate */}
                    {!verification.loading && !isStaffUser && verification.emailVerificationRequired && !verification.isVerified && (
                        <div
                            id="email-verify-gate"
                            tabIndex={-1}
                            role="region"
                            aria-label="Email Verification Required"
                            style={getGlowInputStyle(Boolean(fieldErrors.email), {
                                padding: '0.95rem 1.1rem',
                                borderRadius: '14px',
                                border: '1.5px solid hsl(var(--danger) / 0.45)',
                                background: 'linear-gradient(135deg, hsl(var(--danger) / 0.07) 0%, hsl(var(--bg-card)) 100%)',
                                marginBottom: '0.95rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '0.65rem',
                            })}
                        >
                            <div style={{ fontSize: '0.83rem', color: 'hsl(var(--text-primary))', lineHeight: 1.48, flex: '1 1 240px' }}>
                                <strong>✉️ Email Verification Required ({verification.email}):</strong> Please click the verification link sent to your email inbox before posting your advertisement.
                            </div>
                            <button
                                type="button"
                                onClick={handleResendVerification}
                                disabled={resendStatus.loading || resendCooldown > 0}
                                className="btn btn-primary btn-sm"
                                style={{
                                    fontWeight: 800,
                                    fontSize: '0.77rem',
                                    padding: '0.45rem 0.9rem',
                                    borderRadius: '999px',
                                    opacity: resendStatus.loading || resendCooldown > 0 ? 0.65 : 1,
                                }}
                            >
                                {resendCooldown > 0
                                    ? `Resend in ${resendCooldown}s`
                                    : resendStatus.loading
                                    ? 'Sending...'
                                    : '📨 Resend Verification Link'}
                            </button>
                            {resendStatus.message && (
                                <div role="status" style={{ width: '100%', fontSize: '0.76rem', fontWeight: 750, color: 'hsl(142 75% 28%)' }}>
                                    ✓ {resendStatus.message}
                                </div>
                            )}
                            {resendStatus.error && (
                                <div role="alert" style={{ width: '100%', fontSize: '0.76rem', fontWeight: 700, color: 'hsl(var(--danger))' }}>
                                    ✕ {resendStatus.error}
                                </div>
                            )}
                            {fieldErrors.email && (
                                <div style={{ width: '100%' }}>
                                    <FieldErrorGlow message={fieldErrors.email} />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Main Streamlined Single-Flow Form */}
                    {savedDraftAds.length > 0 && (
                        <div
                            style={{
                                padding: '0.85rem 1.05rem',
                                borderRadius: '14px',
                                border: '1.5px solid rgba(124, 58, 237, 0.32)',
                                background:
                                    'linear-gradient(135deg, rgba(124, 58, 237, 0.07) 0%, hsl(var(--bg-card)) 100%)',
                                marginBottom: '0.95rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.55rem',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                <div style={{ fontSize: '0.84rem', fontWeight: 850, color: '#5b21b6' }}>
                                    📝 Saved Ads for Later ({savedDraftAds.length}) — Click Resume to Finish &amp; Post
                                </div>
                                {activeDraftId && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveDraftId('')
                                            setTitle('')
                                            setSelectedCategory('')
                                            setCustomCategory('')
                                            setPrice('')
                                            setIsFreeAd(false)
                                            setIsNegotiable(false)
                                            setDescription('')
                                            setRestoredDraftImages([])
                                            setRestoredDraftSpecs({})
                                            setPreviewImages([])
                                            setAiGeneratedImages([])
                                            setDraftLoadKey(k => k + 1)
                                            setFlashBanner(null)
                                            setFieldErrors({})
                                        }}
                                        style={{
                                            background: 'transparent',
                                            border: '1px solid hsl(var(--border))',
                                            borderRadius: '999px',
                                            padding: '0.2rem 0.65rem',
                                            fontSize: '0.72rem',
                                            fontWeight: 750,
                                            cursor: 'pointer',
                                            color: 'hsl(var(--text-secondary))',
                                        }}
                                    >
                                        + Start Fresh Blank Ad
                                    </button>
                                )}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.45rem' }}>
                                {savedDraftAds.map(draft => {
                                    const isCurrent = activeDraftId === draft.id
                                    return (
                                        <div
                                            key={draft.id}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: '0.5rem',
                                                padding: '0.5rem 0.7rem',
                                                borderRadius: '10px',
                                                background: isCurrent ? 'rgba(124, 58, 237, 0.1)' : 'hsl(var(--bg-card))',
                                                border: isCurrent
                                                    ? '1.5px solid #7c3aed'
                                                    : '1px solid hsl(var(--border))',
                                            }}
                                        >
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'hsl(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {draft.title || 'Untitled Draft'}
                                                </div>
                                                <div style={{ fontSize: '0.69rem', color: 'var(--muted)' }}>
                                                    {draft.category} {draft.city ? `• ${draft.city}` : ''}
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
                                                <button
                                                    type="button"
                                                    onClick={() => loadSavedDraftIntoForm(draft)}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{
                                                        padding: '0.26rem 0.6rem',
                                                        fontSize: '0.72rem',
                                                        fontWeight: 800,
                                                        color: '#6d28d9',
                                                    }}
                                                >
                                                    {isCurrent ? '✓ Loaded' : '📝 Resume'}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={managingAdId === draft.id}
                                                    onClick={() => handleQuickDelete(draft.id)}
                                                    className="btn btn-sm"
                                                    style={{
                                                        padding: '0.26rem 0.5rem',
                                                        fontSize: '0.72rem',
                                                        background: 'hsl(var(--danger) / 0.1)',
                                                        color: 'hsl(var(--danger))',
                                                        border: '1px solid hsl(var(--danger) / 0.25)',
                                                    }}
                                                    title="Discard saved draft"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    <form
                        ref={formRef}
                        noValidate
                        action={dispatch}
                        onSubmit={e => {
                            if (isSubmitting) {
                                e.preventDefault()
                                return
                            }
                            setFieldErrors({})
                            setFlashBanner(null)
                            setBottomFeedback(null)

                            const blockSubmit = (key: PostFieldKey, message: string, focusId?: string) => {
                                e.preventDefault()
                                e.stopPropagation()
                                setSubmitPolicyFlash(message)
                                flagFieldAndFocus(key, message, focusId)
                            }

                            if (isEmailBlocked) {
                                blockSubmit(
                                    'email',
                                    `Email not verified yet (${verification.email}). Please click the verification link in your email inbox or click "Resend Verification Link" right here.`,
                                    'email-verify-gate'
                                )
                                return
                            }
                            if (isPhoneBlocked) {
                                blockSubmit(
                                    'phone',
                                    'Please verify your mobile number via SMS OTP here before publishing your post.',
                                    'phone-verify-gate'
                                )
                                return
                            }
                            if (title.trim().length < 3) {
                                blockSubmit(
                                    'title',
                                    'Please enter an Ad Title (at least 3 characters, e.g. "iPhone 14 Pro 128GB" or "2BHK Flat for Rent").',
                                    'ad-title'
                                )
                                return
                            }
                            if (!selectedCategory) {
                                blockSubmit(
                                    'category',
                                    'Please select a Category for your advertisement.',
                                    'ad-category'
                                )
                                return
                            }
                            if (selectedCategory === 'Other' && !customCategory.trim()) {
                                blockSubmit(
                                    'customCategory',
                                    'Please enter your custom category name.',
                                    'ad-custom-category'
                                )
                                return
                            }
                            if (!selectedState.trim()) {
                                blockSubmit(
                                    'state',
                                    'Please select your State / UT (or click Refresh Current Address).',
                                    'ad-state'
                                )
                                return
                            }
                            if (selectedState === 'Other' && !customState.trim()) {
                                blockSubmit(
                                    'customState',
                                    'Please enter your State or Region name.',
                                    'ad-custom-state'
                                )
                                return
                            }
                            if (selectedCity.trim().length < 2) {
                                blockSubmit(
                                    'city',
                                    'Please enter your City or Town.',
                                    'ad-city'
                                )
                                return
                            }
                            if (locality.trim().length < 2) {
                                blockSubmit(
                                    'locality',
                                    'Please enter your Area / Locality / Full Address.',
                                    'ad-locality'
                                )
                                return
                            }
                            if (isUploadingPhotos) {
                                blockSubmit(
                                    'photos',
                                    'Photos are still uploading — please wait a few seconds until upload completes, then click Publish.',
                                    'step-photos-section'
                                )
                                return
                            }
                            if (failedPhotoCount > 0) {
                                blockSubmit(
                                    'photos',
                                    'One or more photos failed to load. Please remove or retry the failed photo above.',
                                    'step-photos-section'
                                )
                                return
                            }
                            let submittedImagesFromInput: string[] = []
                            if (formRef.current) {
                                const hiddenImgInput = formRef.current.querySelector<HTMLInputElement>('input[name="images"]')
                                if (hiddenImgInput?.value) {
                                    submittedImagesFromInput = getRealAdImages(hiddenImgInput.value)
                                }
                            }
                            const verifiedRealPhotos =
                                submittedImagesFromInput.length > 0 ? submittedImagesFromInput : realUploadedPhotos

                            // Check if ad contains mobile number or URL — ask free user to remove it or pay ₹99 to display
                            if (!isStaffUser && !isAiUnlocked && !hasActiveBoost) {
                                const contactCheck = detectPhoneOrUrlInAd({
                                    title,
                                    description,
                                    locality,
                                    customCategory,
                                })
                                if (contactCheck.detected) {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    setDetectedContactItems(contactCheck.matches)
                                    setUnlockModalMode('phone-or-url')
                                    setUnlockModalOpen(true)
                                    return
                                }
                            }

                            // Check short URLs & illegal / banned text immediately and highlight exact offending field
                            const titleViolation = detectBlockedAdText({ title, customCategory })
                            if (titleViolation.blocked) {
                                blockSubmit(
                                    'title',
                                    titleViolation.alertMessage || 'Short URLs and restricted words are not allowed in the title.',
                                    'ad-title'
                                )
                                return
                            }
                            const addrViolation = detectBlockedAdText({ locality })
                            if (addrViolation.blocked) {
                                blockSubmit(
                                    'locality',
                                    addrViolation.alertMessage || 'Short URLs and restricted words are not allowed in the address.',
                                    'ad-locality'
                                )
                                return
                            }
                            const descViolation = detectBlockedAdText({ description })
                            if (descViolation.blocked) {
                                blockSubmit(
                                    'description',
                                    descViolation.alertMessage || 'Shortened links and prohibited/illegal text are not allowed.',
                                    'ad-description'
                                )
                                return
                            }

                            const numericPrice =
                                listingType === 'BUYER_REQUIREMENT'
                                    ? Number(budgetMax || budgetMin || price || 0)
                                    : isFreeAd
                                      ? 0
                                      : price.trim() === ''
                                        ? 0
                                        : Number(price)
                            const qualityCheck = validateListingQuality({
                                title,
                                rawDescription: description,
                                category: selectedCategory === 'Other' ? customCategory : selectedCategory,
                                price: numericPrice,
                                isFree: isFreeAd || listingType === 'BUYER_REQUIREMENT' || numericPrice === 0,
                                images: verifiedRealPhotos,
                                allowMissingImage: true,
                            })
                            if (!qualityCheck.valid) {
                                const mapped = mapServerErrorToField(qualityCheck.error || '', 'post')
                                blockSubmit(
                                    mapped.field,
                                    qualityCheck.error || 'Please review this field and try again.',
                                    mapped.focusId || 'ad-title'
                                )
                                return
                            }

                            if (isQuotaReached) {
                                const hitLiveLimit = verification.totalActiveAds >= verification.maxActiveAds
                                blockSubmit(
                                    'quota',
                                    hitLiveLimit
                                        ? `Live posts limit reached (${verification.totalActiveAds}/${verification.maxActiveAds} live posts). Unpublish or delete an active post above, or upgrade from ₹149/month.`
                                        : `30-day posting limit reached (${verification.activeAdCount}/${verification.maxFreeAds} posts in 30 days). Upgrade your seller plan from ₹149/month.`,
                                    'quota-limit-banner'
                                )
                                return
                            }
                            if (liveDuplicateMatch.isDuplicate) {
                                blockSubmit(
                                    'duplicate',
                                    `Duplicate listing detected ("${liveDuplicateMatch.matchedAd?.title || 'Existing Ad'}"). Please edit your existing ad instead.`,
                                    'duplicate-ad-banner'
                                )
                                return
                            }
                        }}
                        className="mai-form-shell"
                    >
                        <input type="hidden" name="draftAdId" value={activeDraftId} />
                        <input type="hidden" name="listingType" value={listingType} />
                        <input type="hidden" name="countryCode" value={countryCode} />
                        <input type="hidden" name="currencyCode" value={currencyCode} />

                        {/* ── NEGOBID STRICTLY TWO-MODE ENGINE SWITCHER ── */}
                        <div
                            style={{
                                marginBottom: '1.15rem',
                                padding: '1rem 1.1rem',
                                borderRadius: '16px',
                                background: 'hsl(var(--bg-card))',
                                border: '1.5px solid hsl(var(--primary) / 0.28)',
                                boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: '0.5rem',
                                    marginBottom: '0.75rem',
                                }}
                            >
                                <div>
                                    <div style={{ fontSize: '0.92rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                                        Select Listing Mode (Strictly 2 Types on NegoBid)
                                    </div>
                                    <div style={{ fontSize: '0.76rem', color: 'hsl(var(--text-secondary))' }}>
                                        Switch anytime before publishing — tailors bidding or negotiation tools automatically
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.45rem' }}>
                                    <select
                                        aria-label="Country"
                                        value={countryCode}
                                        onChange={e => setCountryCode(e.target.value)}
                                        style={{
                                            padding: '0.32rem 0.55rem',
                                            borderRadius: '8px',
                                            border: '1px solid hsl(var(--border))',
                                            fontSize: '0.75rem',
                                            fontWeight: 700,
                                        }}
                                    >
                                        {SUPPORTED_COUNTRIES.map(c => (
                                            <option key={c.code} value={c.code}>
                                                {c.flag} {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label="Currency"
                                        value={currencyCode}
                                        onChange={e => setCurrencyCode(e.target.value)}
                                        style={{
                                            padding: '0.32rem 0.55rem',
                                            borderRadius: '8px',
                                            border: '1px solid hsl(var(--border))',
                                            fontSize: '0.75rem',
                                            fontWeight: 800,
                                        }}
                                    >
                                        {SUPPORTED_CURRENCIES.map(cur => (
                                            <option key={cur.code} value={cur.code}>
                                                {cur.code} ({cur.symbol.trim()})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))',
                                    gap: '0.75rem',
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setListingType('BUYER_REQUIREMENT')}
                                    style={{
                                        textAlign: 'left',
                                        padding: '0.9rem 1rem',
                                        borderRadius: '13px',
                                        cursor: 'pointer',
                                        border:
                                            listingType === 'BUYER_REQUIREMENT'
                                                ? '2px solid #1d4ed8'
                                                : '1px solid hsl(var(--border))',
                                        background:
                                            listingType === 'BUYER_REQUIREMENT'
                                                ? 'rgba(37, 99, 235, 0.1)'
                                                : 'hsl(var(--bg-surface))',
                                    }}
                                >
                                    <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#1d4ed8', marginBottom: '0.2rem' }}>
                                        {listingType === 'BUYER_REQUIREMENT' ? '✓ ' : ''}🎯 Mode 1: Buyer Requirement (RFQ)
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
                                        Post what you want to buy or hire. Sellers bid with price &amp; delivery days. Masked phone privacy.
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setListingType('SELLER_BUSINESS')}
                                    style={{
                                        textAlign: 'left',
                                        padding: '0.9rem 1rem',
                                        borderRadius: '13px',
                                        cursor: 'pointer',
                                        border:
                                            listingType === 'SELLER_BUSINESS'
                                                ? '2px solid hsl(var(--primary))'
                                                : '1px solid hsl(var(--border))',
                                        background:
                                            listingType === 'SELLER_BUSINESS'
                                                ? 'hsl(var(--primary) / 0.1)'
                                                : 'hsl(var(--bg-surface))',
                                    }}
                                >
                                    <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#c2410c', marginBottom: '0.2rem' }}>
                                        {listingType === 'SELLER_BUSINESS' ? '✓ ' : ''}🏢 Mode 2: Seller Business &amp; Product Listing
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.4 }}>
                                        List your business details + product/service specs, MOQ &amp; pricing for buyer inquiries, samples &amp; live counter-offers.
                                    </div>
                                </button>
                            </div>

                            {/* Structured Mode-Specific Fields */}
                            {listingType === 'BUYER_REQUIREMENT' ? (
                                <div
                                    style={{
                                        marginTop: '0.95rem',
                                        padding: '0.95rem',
                                        borderRadius: '12px',
                                        background: 'rgba(37, 99, 235, 0.05)',
                                        border: '1px solid rgba(37, 99, 235, 0.22)',
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                                        gap: '0.75rem',
                                    }}
                                >
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Required Quantity
                                        </label>
                                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                                            <input
                                                type="number"
                                                name="quantity"
                                                min="1"
                                                step="any"
                                                value={rfqQuantity}
                                                onChange={e => setRfqQuantity(e.target.value)}
                                                placeholder="e.g. 1000"
                                                className="mai-input"
                                                style={{ flex: 1 }}
                                            />
                                            <select
                                                name="unit"
                                                value={rfqUnit}
                                                onChange={e => setRfqUnit(e.target.value)}
                                                className="mai-select"
                                                style={{ width: '98px', padding: '0.45rem' }}
                                            >
                                                {QUANTITY_UNITS.map(u => (
                                                    <option key={u} value={u}>{u}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Min Target Budget ({currencyCode})
                                        </label>
                                        <input
                                            type="number"
                                            name="budgetMin"
                                            min="0"
                                            step="any"
                                            value={budgetMin}
                                            onChange={e => setBudgetMin(e.target.value)}
                                            placeholder="Optional"
                                            className="mai-input"
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Max Target Budget ({currencyCode})
                                        </label>
                                        <input
                                            type="number"
                                            name="budgetMax"
                                            min="0"
                                            step="any"
                                            value={budgetMax}
                                            onChange={e => {
                                                setBudgetMax(e.target.value)
                                                if (e.target.value) setPrice(e.target.value)
                                            }}
                                            placeholder="Leave blank for Open Bids"
                                            className="mai-input"
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Expected Delivery Timeline
                                        </label>
                                        <select
                                            name="deliveryTimeline"
                                            value={deliveryTimeline}
                                            onChange={e => setDeliveryTimeline(e.target.value)}
                                            className="mai-select"
                                        >
                                            {DELIVERY_TIMELINES.map(dt => (
                                                <option key={dt} value={dt}>{dt}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Bidding Deadline (Optional)
                                        </label>
                                        <input
                                            type="date"
                                            name="deadline"
                                            value={rfqDeadline}
                                            onChange={e => setRfqDeadline(e.target.value)}
                                            className="mai-input"
                                        />
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.35rem' }}>
                                        <input type="hidden" name="rfqPrivacyMode" value={rfqPrivacyMode} />
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={rfqPrivacyMode === 'MASKED'}
                                                onChange={e => setRfqPrivacyMode(e.target.checked ? 'MASKED' : 'OPEN')}
                                            />
                                            <span>🔒 Mask my phone until I shortlist a bid</span>
                                        </label>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 750, cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                name="requireGstSeller"
                                                value="true"
                                                checked={requireGstSeller}
                                                onChange={e => setRequireGstSeller(e.target.checked)}
                                            />
                                            <span>✅ Only GST-registered sellers can bid</span>
                                        </label>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        marginTop: '0.95rem',
                                        padding: '0.95rem',
                                        borderRadius: '12px',
                                        background: 'rgba(16, 185, 129, 0.05)',
                                        border: '1px solid rgba(16, 185, 129, 0.25)',
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                                        gap: '0.75rem',
                                    }}
                                >
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Company / Trade Name
                                        </label>
                                        <input
                                            type="text"
                                            name="companyName"
                                            value={companyName}
                                            onChange={e => setCompanyName(e.target.value)}
                                            placeholder="e.g. Apex Packaging Pvt. Ltd."
                                            className="mai-input"
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Business Role
                                        </label>
                                        <select
                                            name="businessType"
                                            value={businessType}
                                            onChange={e => setBusinessType(e.target.value)}
                                            className="mai-select"
                                        >
                                            {BUSINESS_TYPES.map(bt => (
                                                <option key={bt.value} value={bt.value}>
                                                    {bt.icon} {bt.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            GSTIN (Optional Trust Badge)
                                        </label>
                                        <input
                                            type="text"
                                            name="gstin"
                                            maxLength={15}
                                            value={gstin}
                                            onChange={e => setGstin(e.target.value.toUpperCase())}
                                            placeholder="15-digit GSTIN"
                                            className="mai-input"
                                        />
                                        {gstin.length > 0 && (
                                            <div style={{ fontSize: '0.68rem', marginTop: '0.15rem', fontWeight: 800, color: isValidIndianGstin(gstin) ? '#059669' : '#d97706' }}>
                                                {isValidIndianGstin(gstin) ? '✓ Valid GSTIN format' : 'Enter 15-char Indian GSTIN'}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Minimum Order Qty (MOQ)
                                        </label>
                                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                                            <input
                                                type="number"
                                                name="moq"
                                                min="1"
                                                step="any"
                                                value={moq}
                                                onChange={e => setMoq(e.target.value)}
                                                placeholder="e.g. 100"
                                                className="mai-input"
                                                style={{ flex: 1 }}
                                            />
                                            <select
                                                name="moqUnit"
                                                value={moqUnit}
                                                onChange={e => setMoqUnit(e.target.value)}
                                                className="mai-select"
                                                style={{ width: '95px', padding: '0.45rem' }}
                                            >
                                                {QUANTITY_UNITS.map(u => (
                                                    <option key={u} value={u}>{u}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Dispatch / Lead Time (Days)
                                        </label>
                                        <input
                                            type="number"
                                            name="leadTimeDays"
                                            min="1"
                                            value={leadTimeDays}
                                            onChange={e => setLeadTimeDays(e.target.value)}
                                            placeholder="e.g. 7"
                                            className="mai-input"
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Delivery &amp; Supply Coverage
                                        </label>
                                        <select
                                            name="serviceCoverage"
                                            value={serviceCoverage}
                                            onChange={e => setServiceCoverage(e.target.value)}
                                            className="mai-select"
                                        >
                                            {SERVICE_COVERAGE_OPTIONS.map(sc => (
                                                <option key={sc.value} value={sc.value}>{sc.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                                            Monthly Supply Capacity
                                        </label>
                                        <input
                                            type="text"
                                            name="supplyCapacity"
                                            value={supplyCapacity}
                                            onChange={e => setSupplyCapacity(e.target.value)}
                                            placeholder="e.g. 50,000 Boxes/Month"
                                            className="mai-input"
                                        />
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.35rem' }}>
                                        <input type="hidden" name="allowNegotiation" value="true" />
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                name="allowSampleRequest"
                                                value="true"
                                                checked={allowSampleRequest}
                                                onChange={e => setAllowSampleRequest(e.target.checked)}
                                            />
                                            <span>🧪 Accept Buyer Sample / Trial Requests</span>
                                        </label>
                                    </div>
                                </div>
                            )}
                        </div>

                        <GlowFlashMessage flash={flashBanner} onDismiss={() => setFlashBanner(null)} />
                        {fieldErrors.general && <FieldErrorGlow message={fieldErrors.general} />}

                        <GlowFlashMessage flash={aiFeedback} onDismiss={() => setAiFeedback(null)} />

                        {/* ── SECTION 1: ITEM DETAILS & PRICE ── */}
                        <div id="step-item-section" className="mai-form-section">
                            <div className="mai-form-section-header">
                                <span
                                    className="mai-step-badge"
                                    style={step1Ready ? { background: '#16a34a', color: '#fff' } : undefined}
                                >
                                    {step1Ready ? '✓' : '1'}
                                </span>
                                <div>
                                    <h2 className="mai-form-section-title">
                                        {listingType === 'BUYER_REQUIREMENT'
                                            ? 'Buyer Requirement & Specification Details'
                                            : 'Product / Service & Commercial Details'}
                                    </h2>
                                    <p className="mai-form-section-sub">
                                        {listingType === 'BUYER_REQUIREMENT'
                                            ? 'Select category, describe exact requirement specs, and invite competitive seller bids'
                                            : 'Select category, enter product/service title, unit rate & specs so buyers can find and negotiate with you'}
                                    </p>
                                </div>
                            </div>

                            {/* 1-Tap Popular Category Quick Pills */}
                            <div
                                style={{
                                    display: 'flex',
                                    gap: '0.38rem',
                                    overflowX: 'auto',
                                    paddingBottom: '0.2rem',
                                    scrollbarWidth: 'none',
                                }}
                            >
                                {[
                                    'Packaging, Printing & Branding',
                                    'Industrial, Machinery & Raw Materials',
                                    'Wholesale, Apparel & FMCG',
                                    'B2B Services, IT & Agencies',
                                    'Business',
                                    'Real Estate',
                                    'Vehicles',
                                    'Electronics',
                                ].map(quickCat => {
                                    const active = selectedCategory === quickCat
                                    const icon = categoryIconMap.get(quickCat) || '🏷️'
                                    return (
                                        <button
                                            key={quickCat}
                                            type="button"
                                            onClick={() => {
                                                clearFieldError('category')
                                                clearFieldError('customCategory')
                                                setSelectedCategory(quickCat)
                                            }}
                                            style={{
                                                flexShrink: 0,
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.32rem',
                                                padding: '0.32rem 0.68rem',
                                                borderRadius: '999px',
                                                fontSize: '0.75rem',
                                                fontWeight: active ? 850 : 700,
                                                border: active
                                                    ? '1.5px solid hsl(var(--primary))'
                                                    : '1px solid hsl(var(--border))',
                                                background: active
                                                    ? 'hsl(var(--primary) / 0.12)'
                                                    : 'hsl(var(--bg-surface))',
                                                color: active
                                                    ? 'hsl(var(--primary-dark, var(--primary)))'
                                                    : 'hsl(var(--text-secondary))',
                                                cursor: 'pointer',
                                                transition: 'border-color 0.15s ease, background-color 0.15s ease',
                                            }}
                                        >
                                            <span>{icon}</span>
                                            <span>{quickCat}</span>
                                        </button>
                                    )
                                })}
                            </div>

                            <div className="mai-field">
                                <div className="mai-label-row">
                                    <label htmlFor="ad-title" className="mai-label">
                                        {listingType === 'BUYER_REQUIREMENT'
                                            ? 'Requirement Title (What You Need to Buy / Source)'
                                            : 'Business / Product / Service Title'}{' '}
                                        <span className="mai-req">*</span>
                                    </label>
                                    <span className="mai-char-count">{title.length}/120</span>
                                </div>
                                <input
                                    id="ad-title"
                                    name="title"
                                    type="text"
                                    minLength={3}
                                    maxLength={120}
                                    value={title}
                                    onChange={e => {
                                        clearFieldError('title')
                                        setTitle(e.target.value)
                                    }}
                                    placeholder={
                                        listingType === 'BUYER_REQUIREMENT'
                                            ? 'e.g. Need 5,000 Custom Printed 3-Ply Corrugated Boxes in Surat within 10 Days...'
                                            : 'e.g. Custom Corrugated Packaging Boxes & Stand-Up Pouches Manufacturer (MOQ 500)...'
                                    }
                                    required
                                    className="mai-input"
                                    style={getGlowInputStyle(Boolean(fieldErrors.title))}
                                />
                                <FieldErrorGlow message={fieldErrors.title} />

                                {/* Smart Category & Subcategory Auto-Finder based on Title or Keyword */}
                                {smartCategorySuggestions.length > 0 && (
                                    <div
                                        style={{
                                            marginTop: '0.45rem',
                                            padding: '0.5rem 0.7rem',
                                            borderRadius: '11px',
                                            background: 'hsl(var(--primary) / 0.06)',
                                            border: '1px dashed hsl(var(--primary) / 0.35)',
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            alignItems: 'center',
                                            gap: '0.38rem',
                                        }}
                                    >
                                        <span style={{ fontSize: '0.72rem', fontWeight: 850, color: 'hsl(var(--primary))' }}>
                                            ✨ Suggested Category:
                                        </span>
                                        {smartCategorySuggestions.map(sug => {
                                            const isChosen =
                                                selectedCategory === sug.category &&
                                                (!sug.matchedSubcategory || selectedSubcategory === sug.matchedSubcategory)
                                            return (
                                                <button
                                                    key={`${sug.category}-${sug.matchedSubcategory || ''}`}
                                                    type="button"
                                                    onClick={() => {
                                                        clearFieldError('category')
                                                        clearFieldError('customCategory')
                                                        setSelectedCategory(sug.category)
                                                        if (sug.matchedSubcategory) {
                                                            setSelectedSubcategory(sug.matchedSubcategory)
                                                        }
                                                    }}
                                                    style={{
                                                        padding: '0.24rem 0.62rem',
                                                        borderRadius: '999px',
                                                        fontSize: '0.73rem',
                                                        fontWeight: 800,
                                                        cursor: 'pointer',
                                                        border: isChosen
                                                            ? '1.5px solid #16a34a'
                                                            : '1px solid hsl(var(--primary) / 0.35)',
                                                        background: isChosen ? 'rgba(22, 163, 74, 0.12)' : 'hsl(var(--bg-card))',
                                                        color: isChosen ? '#15803d' : 'hsl(var(--text-primary))',
                                                    }}
                                                >
                                                    {isChosen ? '✓ ' : ''}
                                                    {sug.icon} {sug.category}
                                                    {sug.matchedSubcategory ? ` › ${sug.matchedSubcategory}` : ''}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="mai-form-row-2">
                                <div className="mai-field">
                                    <div className="mai-label-row">
                                        <label htmlFor="ad-category" className="mai-label">
                                            Category <span className="mai-req">*</span>
                                        </label>
                                        <input
                                            type="search"
                                            value={categorySearchQuery}
                                            onChange={e => setCategorySearchQuery(e.target.value)}
                                            placeholder="🔍 Find category..."
                                            aria-label="Filter or find suitable category"
                                            style={{
                                                padding: '0.18rem 0.55rem',
                                                borderRadius: '999px',
                                                border: '1px solid hsl(var(--border))',
                                                background: 'hsl(var(--bg-surface))',
                                                fontSize: '0.72rem',
                                                width: '145px',
                                                color: 'hsl(var(--text-primary))',
                                            }}
                                        />
                                    </div>
                                    <select
                                        id="ad-category"
                                        name="category"
                                        required
                                        value={selectedCategory}
                                        onChange={e => {
                                            clearFieldError('category')
                                            clearFieldError('customCategory')
                                            setSelectedCategory(e.target.value)
                                            setSelectedSubcategory('')
                                        }}
                                        className="mai-select"
                                        style={getGlowInputStyle(Boolean(fieldErrors.category))}
                                    >
                                        <option value="">Choose from {CATEGORIES.length} categories...</option>
                                        {CATEGORIES.filter(cat => {
                                            const q = categorySearchQuery.trim().toLowerCase()
                                            if (!q || cat === selectedCategory) return true
                                            const meta = getCategoryMeta(cat)
                                            return (
                                                cat.toLowerCase().includes(q) ||
                                                meta.description.toLowerCase().includes(q) ||
                                                meta.subcategories.some(s => s.toLowerCase().includes(q))
                                            )
                                        }).map(cat => {
                                            const icon = categoryIconMap.get(cat) || '🏷️'
                                            return (
                                                <option key={cat} value={cat}>
                                                    {icon} {cat}
                                                </option>
                                            )
                                        })}
                                    </select>
                                    <FieldErrorGlow message={fieldErrors.category} />

                                    {activeCategorySubcategories.length > 0 && (
                                        <div style={{ marginTop: '0.45rem' }}>
                                            <input type="hidden" name="spec_Subcategory" value={selectedSubcategory} />
                                            <select
                                                aria-label="Subcategory"
                                                value={selectedSubcategory}
                                                onChange={e => setSelectedSubcategory(e.target.value)}
                                                className="mai-select"
                                                style={{ fontSize: '0.82rem', padding: '0.48rem 0.7rem' }}
                                            >
                                                <option value="">Select {selectedCategory} Subcategory (Recommended)...</option>
                                                {activeCategorySubcategories.map(sub => (
                                                    <option key={sub} value={sub}>
                                                        ↳ {sub}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    {selectedCategory === 'Other' && (
                                        <>
                                            <input
                                                id="ad-custom-category"
                                                name="customCategory"
                                                type="text"
                                                value={customCategory}
                                                onChange={e => {
                                                    clearFieldError('customCategory')
                                                    setCustomCategory(e.target.value)
                                                }}
                                                placeholder="Enter custom category name..."
                                                required
                                                className="mai-input"
                                                style={getGlowInputStyle(Boolean(fieldErrors.customCategory), { marginTop: '0.4rem' })}
                                            />
                                            <FieldErrorGlow message={fieldErrors.customCategory} />
                                        </>
                                    )}
                                </div>

                                <div className="mai-field">
                                    <div className="mai-label-row">
                                        <label htmlFor="ad-price" className="mai-label">
                                            Expected Price (INR)
                                        </label>
                                        <div className="mai-price-toggles" style={{ marginTop: 0 }}>
                                            <button
                                                type="button"
                                                aria-pressed={isNegotiable}
                                                onClick={() => setIsNegotiable(v => !v)}
                                                className={`mai-pill-toggle ${isNegotiable ? 'active' : ''}`}
                                            >
                                                {isNegotiable ? '✓ Negotiable' : 'Negotiable'}
                                            </button>
                                            <button
                                                type="button"
                                                aria-pressed={isFreeAd}
                                                onClick={() => {
                                                    clearFieldError('price')
                                                    if (!isFreeAd) {
                                                        setPrice('0')
                                                        setIsFreeAd(true)
                                                    } else {
                                                        setPrice('')
                                                        setIsFreeAd(false)
                                                    }
                                                }}
                                                className={`mai-pill-toggle ${isFreeAd ? 'active' : ''}`}
                                            >
                                                {isFreeAd ? '✓ Free' : 'Free Item'}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="mai-currency-wrap">
                                        <span className="mai-currency-symbol">₹</span>
                                        <input type="hidden" name="isFreeAd" value={isFreeAd ? 'true' : 'false'} />
                                        <input type="hidden" name="spec_Price Negotiable" value={isNegotiable ? 'Yes' : ''} />
                                        <input
                                            id="ad-price"
                                            name="price"
                                            type="number"
                                            min="0"
                                            step="any"
                                            readOnly={isFreeAd}
                                            value={isFreeAd ? '0' : price}
                                            onChange={e => {
                                                clearFieldError('price')
                                                setPrice(e.target.value)
                                            }}
                                            placeholder={isFreeAd ? '0 (Free Item)' : 'Enter amount (leave blank for Contact for Price)'}
                                            className="mai-input mai-currency-input"
                                            style={getGlowInputStyle(Boolean(fieldErrors.price))}
                                        />
                                    </div>
                                    <FieldErrorGlow message={fieldErrors.price} />
                                </div>
                            </div>

                            {hasSpecFields && (
                                <div
                                    style={{
                                        marginTop: '0.35rem',
                                        padding: '0.85rem 0.95rem',
                                        borderRadius: '12px',
                                        background: 'hsl(var(--bg-surface) / 0.65)',
                                        border: '1px solid hsl(var(--border))',
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: '0.78rem',
                                            fontWeight: 850,
                                            color: 'hsl(var(--text-primary))',
                                            marginBottom: '0.5rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            flexWrap: 'wrap',
                                            gap: '0.35rem',
                                        }}
                                    >
                                        <span>📋 {selectedCategory} Specifications</span>
                                        <span style={{ fontSize: '0.71rem', fontWeight: 650, color: 'var(--muted)' }}>
                                            Optional — helps buyers filter &amp; decide faster
                                        </span>
                                    </div>
                                    <CategorySpecInputs
                                        key={`${selectedCategory}-${draftLoadKey}`}
                                        category={selectedCategory}
                                        initialSpecs={restoredDraftSpecs}
                                    />
                                </div>
                            )}
                        </div>

                        {/* ── SECTION 2: MANDATORY FULL ADDRESS (AUTO-LOADED ON OPEN) ── */}
                        <div className="mai-form-section">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                <div className="mai-form-section-header" style={{ marginBottom: 0 }}>
                                    <span
                                        className="mai-step-badge"
                                        style={step2Ready ? { background: '#16a34a', color: '#fff' } : undefined}
                                    >
                                        {step2Ready ? '✓' : '2'}
                                    </span>
                                    <div>
                                        <h2 className="mai-form-section-title">
                                            Full Location &amp; Address <span className="mai-req">*</span>
                                        </h2>
                                        <p className="mai-form-section-sub">
                                            Auto-detected from your current location — review or edit your street/area if needed
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleAutoDetectLocation({ autoOnOpen: false })}
                                    disabled={isLocating}
                                    className="mai-gps-btn"
                                >
                                    <span>{isLocating ? '⏳ Detecting Full Address...' : '🎯 Refresh Current Address'}</span>
                                </button>
                            </div>

                            {isLocating && !locationNotice && (
                                <div
                                    role="status"
                                    style={{
                                        marginTop: '0.55rem',
                                        padding: '0.45rem 0.78rem',
                                        borderRadius: '10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 750,
                                        background: 'hsl(var(--primary) / 0.08)',
                                        color: 'hsl(var(--primary-dark))',
                                        border: '1px solid hsl(var(--primary) / 0.22)',
                                    }}
                                >
                                    📍 Auto-detecting your current street, area, city &amp; PIN code...
                                </div>
                            )}

                            {locationNotice && (
                                <div
                                    role="status"
                                    style={{
                                        marginTop: '0.55rem',
                                        padding: '0.45rem 0.78rem',
                                        borderRadius: '10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 800,
                                        background:
                                            locationNotice.type === 'success'
                                                ? 'hsl(142 70% 45% / 0.12)'
                                                : 'hsl(38 92% 50% / 0.12)',
                                        color:
                                            locationNotice.type === 'success'
                                                ? 'hsl(142 72% 30%)'
                                                : 'hsl(30 90% 34%)',
                                        border:
                                            locationNotice.type === 'success'
                                                ? '1px solid hsl(142 70% 45% / 0.32)'
                                                : '1px solid hsl(38 92% 50% / 0.35)',
                                    }}
                                >
                                    {locationNotice.text}
                                </div>
                            )}

                            <div className="mai-form-row-2" style={{ marginTop: '0.2rem' }}>
                                <div className="mai-field">
                                    <label htmlFor="ad-state" className="mai-label">
                                        State / UT <span className="mai-req">*</span>
                                    </label>
                                    <select
                                        id="ad-state"
                                        name="state"
                                        required
                                        value={selectedState}
                                        onChange={handleStateChange}
                                        className="mai-select"
                                        style={getGlowInputStyle(Boolean(fieldErrors.state))}
                                    >
                                        <option value="">Select State...</option>
                                        {indianStates.map(s => (
                                            <option key={s.name} value={s.name}>
                                                {s.name}
                                            </option>
                                        ))}
                                        <option value="Other">Other Region</option>
                                    </select>
                                    <FieldErrorGlow message={fieldErrors.state} />

                                    {selectedState === 'Other' && (
                                        <>
                                            <input
                                                id="ad-custom-state"
                                                name="customState"
                                                type="text"
                                                value={customState}
                                                onChange={e => {
                                                    userEditedStateRef.current = true
                                                    clearFieldError('customState')
                                                    setCustomState(e.target.value)
                                                }}
                                                placeholder="Enter state or region..."
                                                required
                                                className="mai-input"
                                                style={getGlowInputStyle(Boolean(fieldErrors.customState), { marginTop: '0.4rem' })}
                                            />
                                            <FieldErrorGlow message={fieldErrors.customState} />
                                        </>
                                    )}
                                </div>

                                <div className="mai-field">
                                    <label htmlFor="ad-city" className="mai-label">
                                        City / Town <span className="mai-req">*</span>
                                    </label>
                                    <input
                                        list="quick-city-suggestions"
                                        id="ad-city"
                                        name="city"
                                        type="text"
                                        required
                                        value={selectedCity}
                                        onChange={e => {
                                            userEditedCityRef.current = true
                                            clearFieldError('city')
                                            setSelectedCity(e.target.value)
                                        }}
                                        placeholder={selectedState ? 'Type or select city...' : 'Auto-detecting city...'}
                                        className="mai-input"
                                        style={getGlowInputStyle(Boolean(fieldErrors.city))}
                                    />
                                    <datalist id="quick-city-suggestions">
                                        {availableCities.map(c => (
                                            <option key={c} value={c} />
                                        ))}
                                    </datalist>
                                    <FieldErrorGlow message={fieldErrors.city} />
                                </div>
                            </div>

                            <div className="mai-field">
                                <div className="mai-label-row">
                                    <label htmlFor="ad-locality" className="mai-label">
                                        Area / Locality / Address <span className="mai-req">*</span>
                                    </label>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: locality.trim().length >= 3 ? 'hsl(142 72% 30%)' : 'var(--muted)' }}>
                                        {locality.trim().length >= 3 ? '✓ Required address filled' : 'Mandatory'}
                                    </span>
                                </div>
                                <input
                                    id="ad-locality"
                                    list="quick-locality-suggestions"
                                    name="locality"
                                    type="text"
                                    required
                                    minLength={2}
                                    value={locality}
                                    onChange={e => {
                                        userEditedLocalityRef.current = true
                                        clearFieldError('locality')
                                        setLocality(e.target.value)
                                    }}
                                    placeholder="Street, Area, Locality, Landmark & PIN Code (e.g. Patia, Bhubaneswar or Indiranagar, Bengaluru)"
                                    className="mai-input"
                                    style={getGlowInputStyle(Boolean(fieldErrors.locality))}
                                />
                                <datalist id="quick-locality-suggestions">
                                    {popularCityLocalities.map(loc => (
                                        <option key={loc} value={`${loc}, ${selectedCity}`} />
                                    ))}
                                </datalist>
                                {popularCityLocalities.length > 0 && (
                                    <div
                                        style={{
                                            marginTop: '0.42rem',
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            alignItems: 'center',
                                            gap: '0.32rem',
                                        }}
                                    >
                                        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--muted)' }}>
                                            📍 Popular in {selectedCity}:
                                        </span>
                                        {popularCityLocalities.slice(0, 10).map(loc => {
                                            const isLocActive = locality.toLowerCase().includes(loc.toLowerCase())
                                            return (
                                                <button
                                                    key={loc}
                                                    type="button"
                                                    onClick={() => {
                                                        userEditedLocalityRef.current = true
                                                        clearFieldError('locality')
                                                        setLocality(`${loc}, ${selectedCity}`)
                                                    }}
                                                    style={{
                                                        padding: '0.18rem 0.55rem',
                                                        borderRadius: '999px',
                                                        fontSize: '0.71rem',
                                                        fontWeight: isLocActive ? 850 : 700,
                                                        border: isLocActive
                                                            ? '1.5px solid hsl(var(--primary))'
                                                            : '1px solid hsl(var(--border))',
                                                        background: isLocActive
                                                            ? 'hsl(var(--primary) / 0.12)'
                                                            : 'hsl(var(--bg-surface))',
                                                        color: isLocActive
                                                            ? 'hsl(var(--primary))'
                                                            : 'hsl(var(--text-secondary))',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    {loc}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                                <FieldErrorGlow message={fieldErrors.locality} />
                            </div>

                            <input type="hidden" name="district" value={selectedCity} />
                            <input type="hidden" name="location" value={previewLocation} />
                        </div>

                        {/* ── SECTION 3: UPLOAD PHOTOS + AI PHOTO STUDIO ── */}
                        <div
                            id="step-photos-section"
                            tabIndex={-1}
                            className="mai-form-section"
                            style={
                                fieldErrors.photos
                                    ? {
                                          borderRadius: '14px',
                                          padding: '0.9rem',
                                          ...getGlowInputStyle(true),
                                      }
                                    : undefined
                            }
                        >
                            <div
                                className="mai-form-section-header"
                                style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                    <span
                                        className="mai-step-badge"
                                        style={step3Ready ? { background: '#16a34a', color: '#fff' } : undefined}
                                    >
                                        {step3Ready ? '✓' : '3'}
                                    </span>
                                    <div>
                                        <h2 className="mai-form-section-title">
                                            Listing Photos
                                        </h2>
                                        <p className="mai-form-section-sub">
                                            {isAdminUser
                                                ? `Upload up to ${verification.maxPhotos} photos, select a professional category image below, or generate via Admin AI`
                                                : `Upload up to ${verification.maxPhotos} clear real photos of your item or property (posting without a photo saves your ad as Unpublished)`}
                                        </p>
                                    </div>
                                </div>

                                {/* AI Studio Action Buttons in Photo Section */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                    {isAdminUser && (
                                        <button
                                            type="button"
                                            disabled={aiBusyMode !== null}
                                            onClick={() => handleClickAiStudio('desc-to-photo')}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.38rem',
                                                padding: '0.46rem 0.85rem',
                                                borderRadius: '999px',
                                                border: '1.5px solid rgba(124, 58, 237, 0.38)',
                                                background:
                                                    'linear-gradient(135deg, rgba(124, 58, 237, 0.11) 0%, rgba(255, 107, 0, 0.11) 100%)',
                                                color: 'hsl(var(--text-primary))',
                                                fontSize: '0.77rem',
                                                fontWeight: 850,
                                                cursor: aiBusyMode ? 'wait' : 'pointer',
                                            }}
                                        >
                                            <span>
                                                {aiBusyMode === 'desc-to-photo'
                                                    ? '⏳ Generating Photo...'
                                                    : '🎨✨ Admin: AI Generate Photo'}
                                            </span>
                                        </button>
                                    )}

                                    {previewImages.length > 0 && (
                                        <button
                                            type="button"
                                            disabled={aiBusyMode !== null}
                                            onClick={() => handleClickAiStudio('photo-to-desc')}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.35rem',
                                                padding: '0.46rem 0.85rem',
                                                borderRadius: '999px',
                                                border: '1.5px solid hsl(var(--primary) / 0.4)',
                                                background: 'hsl(var(--primary) / 0.08)',
                                                color: 'hsl(var(--primary-dark))',
                                                fontSize: '0.76rem',
                                                fontWeight: 850,
                                                cursor: aiBusyMode ? 'wait' : 'pointer',
                                            }}
                                        >
                                            <span>
                                                {aiBusyMode === 'photo-to-desc'
                                                    ? '⏳ Writing Description...'
                                                    : '📸✨ Write Description from Photo'}
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            <MultiImageUpload
                                key={draftLoadKey}
                                name="images"
                                initialImages={restoredDraftImages}
                                maxImages={verification.maxPhotos}
                                injectedUrls={aiGeneratedImages}
                                externalToggle={stockImageToggle}
                                onUploadingChange={handleUploadingChange}
                                onFailedCountChange={setFailedPhotoCount}
                                onUploadError={handleUploadError}
                                onPreviewUrlsChange={handlePreviewUrlsChange}
                            />
                            {isAdminUser && (
                                <CategoryImagePicker
                                    category={selectedCategory}
                                    selectedUrls={realUploadedPhotos}
                                    maxPhotos={verification.maxPhotos}
                                    onToggleImage={url => {
                                        clearFieldError('photos')
                                        setStockImageToggle(prev => ({
                                            url,
                                            seq: (prev?.seq || 0) + 1,
                                        }))
                                    }}
                                />
                            )}
                            <FieldErrorGlow message={fieldErrors.photos} />
                        </div>

                        {/* ── SECTION 4: NATURAL HUMAN-STYLE DESCRIPTION + AI WRITER ── */}
                        <div className="mai-form-section">
                            <div
                                className="mai-form-section-header"
                                style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                    <span
                                        className="mai-step-badge"
                                        style={step4Ready ? { background: '#16a34a', color: '#fff' } : undefined}
                                    >
                                        {step4Ready ? '✓' : '4'}
                                    </span>
                                    <div>
                                        <h2 className="mai-form-section-title"> Genuine Owner Description</h2>
                                        <p className="mai-form-section-sub">
                                            Write naturally in your own words — or use AI Photo-to-Description / 1-click owner starters below
                                        </p>
                                    </div>
                                </div>

                                {/* AI Studio Buttons in Description Section */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                    <button
                                        type="button"
                                        disabled={aiBusyMode !== null}
                                        onClick={() => handleClickAiStudio('photo-to-desc')}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.38rem',
                                            padding: '0.48rem 0.9rem',
                                            borderRadius: '999px',
                                            border: '1.5px solid hsl(var(--primary) / 0.45)',
                                            background:
                                                'linear-gradient(135deg, rgba(255, 107, 0, 0.13) 0%, rgba(124, 58, 237, 0.11) 100%)',
                                            color: 'hsl(var(--text-primary))',
                                            fontSize: '0.78rem',
                                            fontWeight: 850,
                                            cursor: aiBusyMode ? 'wait' : 'pointer',
                                        }}
                                    >
                                        <span>
                                            {aiBusyMode === 'photo-to-desc'
                                                ? '⏳ Inspecting Photo & Writing...'
                                                : '📸✨ AI Write Description from Photo'}
                                        </span>
                                        {!isAiUnlocked && (
                                            <span
                                                style={{
                                                    fontSize: '0.64rem',
                                                    padding: '0.1rem 0.42rem',
                                                    borderRadius: '999px',
                                                    background: '#ff6b00',
                                                    color: '#fff',
                                                    fontWeight: 900,
                                                }}
                                            >
                                                PRO / BOOST
                                            </span>
                                        )}
                                    </button>

                                    {description.trim().length >= 10 && (
                                        <button
                                            type="button"
                                            onClick={() => setDescription(prev => cleanAndHumanizeText(prev))}
                                            style={{
                                                padding: '0.44rem 0.78rem',
                                                borderRadius: '999px',
                                                border: '1px solid hsl(var(--border))',
                                                background: 'hsl(var(--bg-surface))',
                                                color: 'hsl(var(--text-secondary))',
                                                fontSize: '0.74rem',
                                                fontWeight: 750,
                                                cursor: 'pointer',
                                            }}
                                            title="Clean spacing, punctuation, and sentence capitalization"
                                        >
                                            ✍️ Tidy Up Text
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Beautified Category-Themed Owner Starters & Line-by-Line Bullet Suggestions */}
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.55rem',
                                    padding: '0.68rem 0.78rem',
                                    borderRadius: '14px',
                                    background: bulletTheme.softBg,
                                    border: `1.5px solid ${bulletTheme.borderColor}`,
                                }}
                            >
                                {/* Row 1: Owner Starter Sentences */}
                                <div
                                    style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        alignItems: 'center',
                                        gap: '0.38rem',
                                        paddingBottom: quickTags.length > 0 ? '0.48rem' : 0,
                                        borderBottom: quickTags.length > 0 ? `1px dashed ${bulletTheme.borderColor}` : 'none',
                                    }}
                                >
                                    <span
                                        style={{
                                            fontSize: '0.72rem',
                                            fontWeight: 850,
                                            color: bulletTheme.color,
                                            marginRight: '0.1rem',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.28rem',
                                        }}
                                    >
                                        <span>{bulletTheme.starterMarker}</span>
                                        <span>Intro Note:</span>
                                    </span>
                                    {humanStarters.map(st => {
                                        const isStarterUsed = description.toLowerCase().includes(st.text.toLowerCase())
                                        return (
                                            <button
                                                key={st.label}
                                                type="button"
                                                aria-pressed={isStarterUsed}
                                                onClick={() => handleApplyHumanStarter(st.text)}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '0.34rem',
                                                    padding: '0.28rem 0.7rem',
                                                    borderRadius: '999px',
                                                    border: `1.5px solid ${
                                                        isStarterUsed ? bulletTheme.activeBorderColor : bulletTheme.borderColor
                                                    }`,
                                                    background: isStarterUsed
                                                        ? bulletTheme.activeGradient
                                                        : 'hsl(var(--bg-card))',
                                                    color: isStarterUsed
                                                        ? bulletTheme.activeTextColor
                                                        : 'hsl(var(--text-primary))',
                                                    boxShadow: isStarterUsed ? bulletTheme.activeGlow : 'none',
                                                    fontSize: '0.73rem',
                                                    fontWeight: 800,
                                                    cursor: 'pointer',
                                                    transition: 'all 0.16s ease',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        color: isStarterUsed ? '#ffffff' : bulletTheme.color,
                                                        fontWeight: 900,
                                                    }}
                                                >
                                                    {isStarterUsed ? '✓' : bulletTheme.starterMarker}
                                                </span>
                                                <span>{st.label}</span>
                                            </button>
                                        )
                                    })}
                                </div>

                                {/* Row 2: Line-by-Line Bullet Point Chips */}
                                {quickTags.length > 0 && (() => {
                                    const visibleTags = quickTags.slice(0, 9)
                                    const selectedCount = visibleTags.filter(t => isQuickTagSelected(description, t)).length
                                    return (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    flexWrap: 'wrap',
                                                    gap: '0.35rem',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '0.35rem',
                                                        fontSize: '0.74rem',
                                                        fontWeight: 850,
                                                        color: bulletTheme.color,
                                                    }}
                                                >
                                                    <span
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            width: '18px',
                                                            height: '18px',
                                                            borderRadius: '5px',
                                                            background: bulletTheme.activeGradient,
                                                            color: '#fff',
                                                            fontSize: '0.68rem',
                                                            fontWeight: 900,
                                                        }}
                                                    >
                                                        {bulletTheme.textBullet}
                                                    </span>
                                                    <span>{bulletTheme.groupName}</span>
                                                    <span style={{ fontWeight: 650, color: 'hsl(var(--text-secondary))', fontSize: '0.7rem' }}>
                                                        — tap to insert line-by-line bullets
                                                    </span>
                                                </span>

                                                {selectedCount > 0 && (
                                                    <span
                                                        style={{
                                                            fontSize: '0.68rem',
                                                            fontWeight: 850,
                                                            padding: '0.12rem 0.52rem',
                                                            borderRadius: '999px',
                                                            background: bulletTheme.activeGradient,
                                                            color: '#ffffff',
                                                            boxShadow: bulletTheme.activeGlow,
                                                        }}
                                                    >
                                                        ✓ {selectedCount} bullet{selectedCount > 1 ? 's' : ''} added
                                                    </span>
                                                )}
                                            </div>

                                            <div
                                                style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
                                                    gap: '0.38rem',
                                                }}
                                            >
                                                {visibleTags.map(tag => {
                                                    const isAdded = isQuickTagSelected(description, tag)
                                                    return (
                                                        <button
                                                            key={tag}
                                                            type="button"
                                                            aria-pressed={isAdded}
                                                            onClick={() => handleToggleBulletTag(tag)}
                                                            style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '0.45rem',
                                                                padding: '0.4rem 0.65rem',
                                                                borderRadius: '10px',
                                                                fontSize: '0.75rem',
                                                                fontWeight: isAdded ? 800 : 700,
                                                                textAlign: 'left',
                                                                cursor: 'pointer',
                                                                background: isAdded
                                                                    ? bulletTheme.activeGradient
                                                                    : 'hsl(var(--bg-card))',
                                                                border: `1.5px solid ${
                                                                    isAdded ? bulletTheme.activeBorderColor : bulletTheme.borderColor
                                                                }`,
                                                                color: isAdded
                                                                    ? bulletTheme.activeTextColor
                                                                    : 'hsl(var(--text-primary))',
                                                                boxShadow: isAdded
                                                                    ? bulletTheme.activeGlow
                                                                    : '0 1px 2px rgba(15, 23, 42, 0.03)',
                                                                transition: 'all 0.16s ease',
                                                            }}
                                                        >
                                                            <span
                                                                aria-hidden="true"
                                                                style={{
                                                                    width: '20px',
                                                                    height: '20px',
                                                                    borderRadius: '6px',
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    flexShrink: 0,
                                                                    background: isAdded
                                                                        ? 'rgba(255, 255, 255, 0.24)'
                                                                        : bulletTheme.idleBadgeBg,
                                                                    color: isAdded ? '#ffffff' : bulletTheme.color,
                                                                    fontWeight: 900,
                                                                    fontSize: '0.74rem',
                                                                    lineHeight: 1,
                                                                }}
                                                            >
                                                                {isAdded ? bulletTheme.activeMarker : bulletTheme.textBullet}
                                                            </span>
                                                            <span style={{ lineHeight: 1.28, flex: 1 }}>{tag}</span>
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    )
                                })()}
                            </div>

                            {/* Suggested Points to Mention for Better Approval & Buyer Trust */}
                            <div
                                style={{
                                    padding: '0.6rem 0.78rem',
                                    borderRadius: '12px',
                                    background: 'hsl(var(--bg-surface) / 0.75)',
                                    border: '1px solid hsl(var(--border))',
                                    fontSize: '0.75rem',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.32rem',
                                }}
                            >
                                <div style={{ fontWeight: 850, color: 'hsl(var(--text-primary))', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
                                    <span>💡 Suggested Points to Mention {selectedCategory ? `for ${selectedCategory}` : ''}:</span>
                                    <span
                                        style={{
                                            padding: '0.12rem 0.52rem',
                                            borderRadius: '999px',
                                            fontSize: '0.69rem',
                                            fontWeight: 850,
                                            background:
                                                description.trim().length >= 25
                                                    ? 'rgba(22, 163, 74, 0.14)'
                                                    : 'rgba(245, 158, 11, 0.16)',
                                            color: description.trim().length >= 25 ? '#15803d' : '#b45309',
                                        }}
                                    >
                                        {description.trim().length >= 25
                                            ? `✓ ${description.trim().length} chars (25+ char approval boost)`
                                            : `Write 25+ chars for faster approval (${description.trim().length}/25)`}
                                    </span>
                                </div>
                                <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                                    {categorySuggestedPoints.map((pt, i) => (
                                        <li key={i}>{pt}</li>
                                    ))}
                                </ul>
                            </div>

                            <textarea
                                id="ad-description"
                                name="description"
                                rows={6}
                                value={description}
                                onChange={e => {
                                    clearFieldError('description')
                                    setDescription(e.target.value)
                                }}
                                placeholder={`Write at least 25+ characters describing your item/service naturally, or tap the colored bullet points above:\n${bulletTheme.textBullet} Condition & how long used\n${bulletTheme.textBullet} Reason for selling & pickup timing`}
                                className="mai-textarea"
                                style={getGlowInputStyle(Boolean(fieldErrors.description), { lineHeight: 1.6 })}
                            />
                            <FieldErrorGlow message={fieldErrors.description} />

                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '0.5rem',
                                    fontSize: '0.74rem',
                                }}
                            >
                                <span
                                    style={{
                                        color: description.trim().length >= 25 ? 'hsl(142 72% 28%)' : '#b45309',
                                        fontWeight: 750,
                                    }}
                                >
                                    {description.trim().length >= 25
                                        ? '✓ 25+ characters written — ready for faster approval & strong buyer trust!'
                                        : '💡 Write at least 25+ chars for faster approval (if left blank/short, AI will draft text from your title, category & photo, or keep Pending for Moderator review).'}
                                </span>
                                <span style={{ color: 'var(--muted)', fontWeight: 700 }}>
                                    {description.trim().length} chars
                                </span>
                            </div>
                        </div>

                        {/* ── AD-SPECIFIC PRIVACY CONTROLS (Hidden until enabled in Admin Mode) ── */}
                        {verification.privacyControlsPanelEnabled && (
                            <AdPrivacyControls isUnlocked={verification.privacyUnlocked} />
                        )}

                        {/* ── INVISIBLE ANTI-BOT / AI AGENT SHIELD ── */}
                        <BotShieldFields />

                        {/* Live Duplicate Ad Detection Alert */}
                        {liveDuplicateMatch.isDuplicate && liveDuplicateMatch.matchedAd && (
                            <div
                                id="duplicate-ad-banner"
                                tabIndex={-1}
                                role="alert"
                                aria-live="polite"
                                style={getGlowInputStyle(Boolean(fieldErrors.duplicate), {
                                    padding: '0.85rem 1rem',
                                    borderRadius: '12px',
                                    background: 'hsl(38 92% 50% / 0.12)',
                                    border: '1.5px solid hsl(38 92% 45% / 0.45)',
                                    color: 'hsl(25 90% 30%)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.4rem',
                                })}
                            >
                                <div style={{ fontWeight: 850, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    <span>⚠️</span>
                                    <span>Duplicate Ad Detected ({liveDuplicateMatch.reason})</span>
                                </div>
                                <p style={{ margin: 0, fontSize: '0.78rem', lineHeight: 1.5 }}>
                                    You already have an active/pending listing <strong>&quot;{liveDuplicateMatch.matchedAd.title}&quot;</strong>. Please edit your existing ad instead:
                                </p>
                                <div>
                                    <Link
                                        href={`/dashboard/user/ads/${liveDuplicateMatch.matchedAd.id}/edit`}
                                        className="btn btn-secondary btn-sm"
                                        style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.35rem 0.75rem' }}
                                    >
                                        ✏️ Edit Existing Ad &rarr;
                                    </Link>
                                </div>
                            </div>
                        )}

                        <div
                            ref={bottomBarRef}
                            style={{
                                paddingTop: '0.25rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.6rem',
                            }}
                        >
                            {/* Live Draft Saving / Draft Saved / Publishing Status Banner Right Above the Two Bottom Buttons */}
                            <BottomActionStatusBanner
                                id="bottom-action-feedback"
                                isSavingDraft={isSavingDraft}
                                isPublishing={isSubmitting}
                                publishingText="Publishing your listing on NegoBid — hold on a moment..."
                                savingDraftText="Saving your draft — keeping your title, location, photos & description safe..."
                                feedback={bottomFeedback}
                                onDismiss={() => setBottomFeedback(null)}
                                actionLinkHref="/dashboard/user/ads?status=DRAFT"
                                actionLinkLabel="View Saved Drafts →"
                            />

                            <div
                                style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '0.65rem',
                                    alignItems: 'stretch',
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={handleSaveDraftForLater}
                                    disabled={isSavingDraft || isUploadingPhotos || isSubmitting}
                                    style={{
                                        flex: '1 1 200px',
                                        padding: '0.92rem 1.2rem',
                                        borderRadius: '13px',
                                        border: '1.5px solid rgba(124, 58, 237, 0.42)',
                                        background: 'hsl(var(--bg-card))',
                                        color: '#5b21b6',
                                        fontWeight: 850,
                                        fontSize: '0.94rem',
                                        cursor: isSavingDraft || isUploadingPhotos || isSubmitting ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.45rem',
                                    }}
                                >
                                    <span>{isSavingDraft ? '⏳ Saving Draft...' : '💾 Save Draft to Post Later'}</span>
                                </button>

                                <div style={{ flex: '2 1 280px' }}>
                                    <SubmitButton
                                        isSubmitting={isSubmitting}
                                        isUploadingPhotos={isUploadingPhotos}
                                        isQuotaReached={isQuotaReached}
                                        isDuplicateDetected={liveDuplicateMatch.isDuplicate}
                                        isEmailBlocked={isEmailBlocked}
                                        isPhoneBlocked={isPhoneBlocked}
                                        hasActiveBoost={hasActiveBoost}
                                        isImageBlocked={realUploadedPhotos.length === 0}
                                    />
                                </div>
                            </div>
                        </div>
                    </form>
                </div>

                {/* ── Right Sticky Column: Live Marketplace Ad Preview + AI Boost Card ── */}
                <aside className="seller-studio-aside" aria-label="Live Listing Preview and Readiness">
                    <div
                        className="card"
                        style={{
                            padding: '1rem',
                            borderRadius: '18px',
                            border: '1px solid hsl(var(--border))',
                            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03), 0 12px 26px -10px rgba(15, 23, 42, 0.06)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.75rem',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    fontSize: '0.7rem',
                                    fontWeight: 850,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    color: 'hsl(var(--text-secondary))',
                                }}
                            >
                                <span
                                    style={{
                                        width: '7px',
                                        height: '7px',
                                        borderRadius: '50%',
                                        background: '#10b981',
                                        boxShadow: '0 0 0 3px rgba(16, 185, 129, 0.18)',
                                    }}
                                />
                                <span>Live Marketplace Preview</span>
                            </span>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--muted)' }}>
                                {completedStepsCount}/4 Ready
                            </span>
                        </div>

                        {/* Simulated AdCard */}
                        <div
                            style={{
                                borderRadius: '14px',
                                border: hasActiveBoost
                                    ? '1.5px solid #ff6b00'
                                    : '1px solid hsl(var(--border))',
                                overflow: 'hidden',
                                background: 'hsl(var(--bg-card))',
                                boxShadow: 'var(--shadow-xs)',
                            }}
                        >
                            <div
                                style={{
                                    height: '176px',
                                    position: 'relative',
                                    background: 'linear-gradient(135deg, hsl(var(--bg-surface)) 0%, hsl(var(--primary) / 0.06) 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    overflow: 'hidden',
                                }}
                            >
                                {previewImages[0] ? (
                                    <img
                                        src={previewImages[0]}
                                        alt="Cover preview"
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                ) : (
                                    <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--muted)' }}>
                                        <div
                                            style={{
                                                width: '44px',
                                                height: '44px',
                                                borderRadius: '12px',
                                                margin: '0 auto 0.45rem',
                                                background: 'hsl(var(--bg-card))',
                                                border: '1px solid hsl(var(--border))',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '1.35rem',
                                            }}
                                        >
                                            {(selectedCategory && categoryIconMap.get(selectedCategory)) || '📷'}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--text-secondary))' }}>
                                            Cover Photo Preview
                                        </div>
                                        <div style={{ fontSize: '0.68rem' }}>Upload your photo in Step 3</div>
                                    </div>
                                )}

                                <span
                                    style={{
                                        position: 'absolute',
                                        top: '0.55rem',
                                        left: '0.55rem',
                                        padding: '0.18rem 0.55rem',
                                        borderRadius: '999px',
                                        background: 'rgba(15, 23, 42, 0.72)',
                                        backdropFilter: 'blur(6px)',
                                        color: '#ffffff',
                                        fontSize: '0.66rem',
                                        fontWeight: 750,
                                    }}
                                >
                                    {selectedCategory === 'Other' && customCategory.trim()
                                        ? customCategory.trim()
                                        : selectedCategory || 'Category'}
                                </span>

                                {hasActiveBoost && (
                                    <span
                                        style={{
                                            position: 'absolute',
                                            top: '0.55rem',
                                            right: '0.55rem',
                                            padding: '0.18rem 0.55rem',
                                            borderRadius: '999px',
                                            background: 'linear-gradient(135deg, #ff6b00, #d97706)',
                                            color: '#ffffff',
                                            fontSize: '0.64rem',
                                            fontWeight: 850,
                                        }}
                                    >
                                        ⭐ FEATURED
                                    </span>
                                )}

                                {previewImages.length > 0 && (
                                    <span
                                        style={{
                                            position: 'absolute',
                                            bottom: '0.55rem',
                                            right: '0.55rem',
                                            padding: '0.14rem 0.48rem',
                                            borderRadius: '999px',
                                            background: 'rgba(15, 23, 42, 0.72)',
                                            color: '#ffffff',
                                            fontSize: '0.65rem',
                                            fontWeight: 750,
                                        }}
                                    >
                                        📷 {previewImages.length}
                                    </span>
                                )}
                            </div>

                            <div style={{ padding: '0.85rem 0.95rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '1.08rem', fontWeight: 900, color: 'hsl(var(--primary-dark))', letterSpacing: '-0.02em' }}>
                                        {formattedPreviewPrice}
                                    </span>
                                    {isNegotiable && !isFreeAd && (
                                        <span
                                            style={{
                                                fontSize: '0.64rem',
                                                fontWeight: 800,
                                                padding: '0.1rem 0.45rem',
                                                borderRadius: '999px',
                                                background: 'hsl(142 70% 45% / 0.14)',
                                                color: 'hsl(142 75% 28%)',
                                            }}
                                        >
                                            Negotiable
                                        </span>
                                    )}
                                </div>

                                <div
                                    style={{
                                        fontSize: '0.88rem',
                                        fontWeight: 800,
                                        color: title.trim() ? 'hsl(var(--text-primary))' : 'var(--muted)',
                                        lineHeight: 1.32,
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden',
                                        minHeight: '1.2rem',
                                    }}
                                >
                                    {title.trim() || 'Your ad title will appear here...'}
                                </div>

                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '0.4rem',
                                        paddingTop: '0.45rem',
                                        marginTop: '0.2rem',
                                        borderTop: '1px solid hsl(var(--border) / 0.7)',
                                        fontSize: '0.72rem',
                                        color: 'var(--muted)',
                                    }}
                                >
                                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        📍 {previewLocation}
                                    </span>
                                    <span style={{ flexShrink: 0 }}>Just now</span>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar AI Studio / Boost Card */}
                        {!isAiUnlocked && (
                            <div
                                style={{
                                    padding: '0.85rem 0.95rem',
                                    borderRadius: '14px',
                                    background:
                                        'linear-gradient(135deg, rgba(255, 107, 0, 0.09) 0%, rgba(124, 58, 237, 0.08) 100%)',
                                    border: '1px solid hsl(var(--primary) / 0.3)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.45rem',
                                }}
                            >
                                <div style={{ fontSize: '0.8rem', fontWeight: 850, color: 'hsl(var(--text-primary))' }}>
                                    ⚡ Boost Visibility &amp; Display Direct Contact
                                </div>
                                <p style={{ margin: 0, fontSize: '0.73rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.45 }}>
                                    Boost this post for <strong>₹99</strong> to unlock a <strong>7-Day Featured Spotlight</strong>, display your phone number/links publicly, and write descriptions from your photo in 1 click.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setUnlockModalMode('photo-to-desc')
                                        setUnlockModalOpen(true)
                                    }}
                                    style={{
                                        marginTop: '0.15rem',
                                        width: '100%',
                                        padding: '0.52rem 0.75rem',
                                        borderRadius: '10px',
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #ff6b00, #ea580c)',
                                        color: '#fff',
                                        fontSize: '0.76rem',
                                        fontWeight: 850,
                                        cursor: 'pointer',
                                    }}
                                >
                                    ⚡ Boost Post &amp; Unlock AI (₹99)
                                </button>
                            </div>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    )
}
