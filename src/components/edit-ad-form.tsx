'use client'

import { useState, useMemo, useEffect, useRef, useCallback, useActionState } from 'react'
import MultiImageUpload from '@/components/multi-image-upload'
import CategoryImagePicker from '@/components/category-image-picker'
import CategorySpecInputs from '@/components/category-spec-inputs'
import AdPrivacyControls from '@/components/ad-privacy-controls'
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
    generateDescriptionFromPhotoAction,
    generateAdImageFromDescriptionAction,
} from '@/app/actions/ai-post-helper'
import {
    parseCategorySpecs,
    cleanDescriptionWithoutSpecs,
    getQuickTagsForCategory,
    getCategoryBulletTheme,
    isQuickTagSelected,
    toggleQuickTagBulletLine,
} from '@/lib/ad-spec-helper'
import { parseImages, DEFAULT_AD_PLACEHOLDER, getRealAdImages } from '@/lib/image-helper'
import { validateListingQuality, MAX_FREE_PHOTOS_PER_AD } from '@/lib/ad-quality'
import {
    detectBlockedAdText,
    detectPhoneOrUrlInAd,
    stripPhoneAndUrlsFromText,
} from '@/lib/scam-filter'
import { CATEGORIES } from '@/lib/seo'
import {
    getCategoryMeta,
    suggestCategoriesFromText,
    getCategorySuggestedPoints,
} from '@/lib/categories-data'
import { indianStates, getPopularLocalitiesForCity } from '@/lib/india-data'
import PolicyFlashAlert, { evaluateLivePolicyViolation } from '@/components/policy-flash-alert'
import { deleteAd } from '@/app/actions/ad'
import type { AdPrivacySettings } from '@/lib/privacy-origin'

function EditSaveButton({
    isSaving,
    isUploadingPhotos,
}: {
    isSaving: boolean
    isUploadingPhotos: boolean
}) {
    return (
        <button
            type="submit"
            disabled={isSaving}
            aria-busy={isSaving}
            className="btn btn-primary"
            style={{
                fontWeight: 850,
                opacity: isSaving ? 0.75 : 1,
                filter: 'none',
                cursor: isSaving ? 'wait' : 'pointer',
            }}
        >
            {isSaving ? '⏳ Saving Changes...' : isUploadingPhotos ? '⏳ Uploading Photos...' : '💾 Save Changes'}
        </button>
    )
}

export default function EditAdForm({
    ad,
    updateAction,
    initialPrivacy,
    isPrivacyUnlocked = false,
    isPrivacyPanelEnabled = false,
    isAiStudioUnlocked = false,
    isImageRequired = true,
    maxPhotos = MAX_FREE_PHOTOS_PER_AD,
    isAdmin = false,
}: {
    ad: any
    updateAction: any
    initialPrivacy?: Partial<AdPrivacySettings>
    isPrivacyUnlocked?: boolean
    isPrivacyPanelEnabled?: boolean
    isAiStudioUnlocked?: boolean
    isImageRequired?: boolean
    maxPhotos?: number
    isAdmin?: boolean
}) {
    const [actionState, dispatchEdit, isSaving] = useActionState(
        async (_prev: any, formData: FormData) => await updateAction(formData),
        null
    )
    const images = useMemo(
        () => parseImages(ad.images).filter(u => u && u !== DEFAULT_AD_PLACEHOLDER),
        [ad.images]
    )
    const [previewUrls, setPreviewUrls] = useState<string[]>(images)
    const [aiGeneratedImages, setAiGeneratedImages] = useState<string[]>([])
    const [failedPhotoCount, setFailedPhotoCount] = useState(0)
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<PostFieldKey, string>>>({})
    const [flashBanner, setFlashBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const [bottomFeedback, setBottomFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const [photoPolicyFlash, setPhotoPolicyFlash] = useState<string | null>(null)
    const [submitPolicyFlash, setSubmitPolicyFlash] = useState<string | null>(null)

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

    const handleEditUploadingChange = useCallback(
        (uploading: boolean) => {
            setIsUploadingPhotos(uploading)
            if (!uploading) clearFieldError('photos')
        },
        [clearFieldError]
    )

    const handleEditUploadError = useCallback(
        (errMsg: string) => {
            setPhotoPolicyFlash(errMsg)
            flagFieldAndFocus('photos', errMsg, 'edit-photos-section')
        },
        [flagFieldAndFocus]
    )

    const handleEditPreviewUrlsChange = useCallback(
        (urls: string[]) => {
            setPreviewUrls(prev =>
                prev.length === urls.length && prev.every((u, idx) => u === urls[idx]) ? prev : urls
            )
            if (urls.length > 0) clearFieldError('photos')
        },
        [clearFieldError]
    )

    useEffect(() => {
        if (actionState?.error) {
            setSubmitPolicyFlash(actionState.error)
            const mapped = mapServerErrorToField(actionState.error, 'edit')
            setFieldErrors({ [mapped.field]: actionState.error })
            setBottomFeedback({ type: 'error', text: actionState.error })
            if (mapped.focusId) {
                focusElementSmoothly(mapped.focusId)
            }
        }
    }, [actionState])

    const initialParsedSpecs = useMemo(() => parseCategorySpecs(ad.description), [ad.description])
    const [titleValue, setTitleValue] = useState<string>(ad.title || '')
    const [priceValue, setPriceValue] = useState<string>(String(ad.price ?? ''))
    const isExistingCategoryInList = CATEGORIES.includes(ad.category)
    const [selectedCategory, setSelectedCategory] = useState<string>(isExistingCategoryInList ? ad.category : 'Other')
    const [selectedSubcategory, setSelectedSubcategory] = useState<string>(initialParsedSpecs['Subcategory'] || '')
    const [customCategory, setCustomCategory] = useState<string>(!isExistingCategoryInList ? ad.category : (ad.customCategory || ''))
    const [description, setDescription] = useState<string>(cleanDescriptionWithoutSpecs(ad.description) || '')
    const [isUploadingPhotos, setIsUploadingPhotos] = useState(false)
    const [stockImageToggle, setStockImageToggle] = useState<{ url: string; seq: number } | null>(null)

    // AI Studio, Phone/URL Upgrade & Boost state
    const [boostUnlockedLocal, setBoostUnlockedLocal] = useState(false)
    const [unlockModalOpen, setUnlockModalOpen] = useState(false)
    const [unlockModalMode, setUnlockModalMode] = useState<AiStudioMode>('photo-to-desc')
    const [detectedContactItems, setDetectedContactItems] = useState<string[]>([])
    const [aiBusyMode, setAiBusyMode] = useState<AiStudioMode | null>(null)
    const [aiFeedback, setAiFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const editFormRef = useRef<HTMLFormElement | null>(null)

    const isAiUnlocked = Boolean(isAiStudioUnlocked || ad.isFeatured || boostUnlockedLocal)

    const quickTags = getQuickTagsForCategory(selectedCategory)
    const bulletTheme = useMemo(() => getCategoryBulletTheme(selectedCategory), [selectedCategory])

    const isInitiallyAllIndia =
        ad.state?.trim().toLowerCase() === 'all india' ||
        ad.city?.trim().toLowerCase() === 'all india' ||
        ad.location?.trim().toLowerCase() === 'all over india'
    const isExistingStateInList = indianStates.some(s => s.name === ad.state)
    const [selectedState, setSelectedState] = useState(
        isInitiallyAllIndia ? '' : isExistingStateInList ? ad.state : 'Other'
    )
    const [customState, setCustomState] = useState(
        isInitiallyAllIndia ? '' : !isExistingStateInList ? ad.state : (ad.customState || '')
    )
    const [cityValue, setCityValue] = useState<string>(isInitiallyAllIndia ? '' : (ad.city || ''))
    const [localityValue, setLocalityValue] = useState<string>(ad.locality || '')
    const [isLocating, setIsLocating] = useState(false)
    const [locationNotice, setLocationNotice] = useState<string | null>(null)
    const hasAutoDetectedRef = useRef(false)

    const humanStarters = useMemo(
        () => getHumanStarterSentences(selectedCategory, cityValue),
        [selectedCategory, cityValue]
    )

    const activeCategorySubcategories = useMemo(() => {
        if (!selectedCategory || selectedCategory === 'Other') return []
        return getCategoryMeta(selectedCategory).subcategories || []
    }, [selectedCategory])

    const smartCategorySuggestions = useMemo(
        () => suggestCategoriesFromText(titleValue),
        [titleValue]
    )

    const popularCityLocalities = useMemo(
        () => getPopularLocalitiesForCity(cityValue),
        [cityValue]
    )

    const categorySuggestedPoints = useMemo(
        () => getCategorySuggestedPoints(selectedCategory),
        [selectedCategory]
    )

    const livePolicyAlert = useMemo(
        () =>
            evaluateLivePolicyViolation({
                title: titleValue,
                description,
                locality: localityValue,
                customCategory,
                isPaidOrBoosted: isAdmin || isAiUnlocked,
                photoError: photoPolicyFlash,
                submitError: submitPolicyFlash,
            }),
        [
            titleValue,
            description,
            localityValue,
            customCategory,
            isAdmin,
            isAiUnlocked,
            photoPolicyFlash,
            submitPolicyFlash,
        ]
    )

    const handleToggleBulletTag = (tag: string) => {
        clearFieldError('description')
        setDescription(prev => {
            const { nextText } = toggleQuickTagBulletLine(prev, tag, bulletTheme.textBullet)
            return nextText
        })
    }

    const applyDetectedLocation = useCallback(
        (rawState?: string, rawCity?: string, rawFullAddress?: string, matchedState?: string | null, onlyMissing = false) => {
            let stateLabel = ''
            const cityLabel = (rawCity || '').trim()

            if (!onlyMissing || !selectedState) {
                if (matchedState && indianStates.some(s => s.name === matchedState)) {
                    setSelectedState(matchedState)
                    stateLabel = matchedState
                } else if (rawState) {
                    const matched = indianStates.find(
                        s =>
                            s.name.toLowerCase() === rawState.toLowerCase() ||
                            rawState.toLowerCase().includes(s.name.toLowerCase()) ||
                            s.name.toLowerCase().includes(rawState.toLowerCase())
                    )
                    if (matched) {
                        setSelectedState(matched.name)
                        stateLabel = matched.name
                    } else {
                        setSelectedState('Other')
                        setCustomState(rawState)
                        stateLabel = rawState
                    }
                }
            }

            if (cityLabel && (!onlyMissing || !cityValue.trim())) {
                setCityValue(cityLabel)
            }

            const resolvedAddr = (rawFullAddress || '').trim() || [cityLabel, stateLabel].filter(Boolean).join(', ')
            if (resolvedAddr && (!onlyMissing || !localityValue.trim())) {
                setLocalityValue(resolvedAddr)
            }

            if (resolvedAddr || stateLabel || cityLabel) {
                setLocationNotice(`✓ Current address loaded: ${resolvedAddr || [cityLabel, stateLabel].filter(Boolean).join(', ')}`)
                return true
            }
            return false
        },
        [selectedState, cityValue, localityValue]
    )

    const detectViaApi = useCallback(
        async (lat?: number, lon?: number, onlyMissing = false) => {
            try {
                const query =
                    typeof lat === 'number' && typeof lon === 'number'
                        ? `?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`
                        : ''
                const res = await fetch(`/api/location/detect${query}`, { cache: 'no-store' })
                if (res.ok) {
                    const data = await res.json()
                    if (applyDetectedLocation(data.state, data.city, data.fullAddress || data.locality, data.matchedState, onlyMissing)) {
                        return true
                    }
                }
            } catch {
                // fallback below
            }

            try {
                const bdcUrl =
                    typeof lat === 'number' && typeof lon === 'number'
                        ? `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
                        : 'https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en'
                const bdcRes = await fetch(bdcUrl)
                if (bdcRes.ok) {
                    const bdc = await bdcRes.json()
                    const fullAddr = [bdc.locality, bdc.city, bdc.principalSubdivision].filter(Boolean).join(', ')
                    if (applyDetectedLocation(bdc.principalSubdivision, bdc.city || bdc.locality, fullAddr, null, onlyMissing)) {
                        return true
                    }
                }
            } catch {
                // ignore
            }
            return false
        },
        [applyDetectedLocation]
    )

    const handleAutoDetectLocation = useCallback(
        async (onlyMissing = false) => {
            if (isLocating) return
            setIsLocating(true)
            if (!onlyMissing) setLocationNotice(null)

            if (typeof navigator === 'undefined' || !navigator.geolocation) {
                await detectViaApi(undefined, undefined, onlyMissing)
                setIsLocating(false)
                return
            }

            let settled = false
            const timer = setTimeout(async () => {
                if (!settled) {
                    settled = true
                    await detectViaApi(undefined, undefined, onlyMissing)
                    setIsLocating(false)
                }
            }, 6200)

            navigator.geolocation.getCurrentPosition(
                async pos => {
                    if (settled) return
                    settled = true
                    clearTimeout(timer)
                    await detectViaApi(pos.coords.latitude, pos.coords.longitude, onlyMissing)
                    setIsLocating(false)
                },
                async () => {
                    if (settled) return
                    settled = true
                    clearTimeout(timer)
                    await detectViaApi(undefined, undefined, onlyMissing)
                    setIsLocating(false)
                },
                { enableHighAccuracy: true, timeout: 5800, maximumAge: 60000 }
            )
        },
        [isLocating, detectViaApi]
    )

    // Auto-fill missing locality/address on open if an older ad didn't have one
    useEffect(() => {
        if (hasAutoDetectedRef.current) return
        hasAutoDetectedRef.current = true
        if (!ad.locality || !ad.locality.trim() || isInitiallyAllIndia) {
            handleAutoDetectLocation(true)
        }
    }, [ad.locality, isInitiallyAllIndia, handleAutoDetectLocation])

    const runPhotoToDescription = useCallback(async () => {
        setAiFeedback(null)
        if (!previewUrls[0]) {
            setAiFeedback({
                type: 'error',
                text: '📸 Upload at least 1 photo in Step 3 first so AI can inspect it and write your description.',
            })
            return
        }
        setAiBusyMode('photo-to-desc')
        try {
            const res = await generateDescriptionFromPhotoAction({
                imageUrl: previewUrls[0],
                title: titleValue,
                category: selectedCategory === 'Other' ? customCategory : selectedCategory,
                price: priceValue,
                city: cityValue,
                locality: localityValue,
                adId: ad.id,
            })
            if (!res.ok) {
                if (res.code === 'UPGRADE_OR_BOOST_REQUIRED') {
                    setUnlockModalMode('photo-to-desc')
                    setUnlockModalOpen(true)
                    return
                }
                setAiFeedback({ type: 'error', text: res.error || 'Could not generate description.' })
                return
            }
            if (res.description) setDescription(res.description)
            setAiFeedback({
                type: 'success',
                text: '✨ Updated your description with a natural, human-sounding owner note based on your photo!',
            })
        } catch {
            setAiFeedback({ type: 'error', text: 'Network error while generating description.' })
        } finally {
            setAiBusyMode(null)
        }
    }, [previewUrls, titleValue, selectedCategory, customCategory, priceValue, cityValue, localityValue, ad.id])

    const runDescriptionToPhoto = useCallback(async () => {
        setAiFeedback(null)
        if (description.trim().length < 10 && titleValue.trim().length < 5) {
            setAiFeedback({
                type: 'error',
                text: '✍️ Please enter a clear description or title first so AI knows what photo to generate.',
            })
            return
        }
        setAiBusyMode('desc-to-photo')
        try {
            const effState = selectedState === 'Other' ? customState : selectedState
            const res = await generateAdImageFromDescriptionAction({
                title: titleValue,
                description: description.trim() || titleValue.trim(),
                category: selectedCategory === 'Other' ? customCategory : selectedCategory,
                city: cityValue,
                state: effState,
                adId: ad.id,
            })
            if (!res.ok) {
                if (res.code === 'UPGRADE_OR_BOOST_REQUIRED') {
                    setUnlockModalMode('desc-to-photo')
                    setUnlockModalOpen(true)
                    return
                }
                setAiFeedback({ type: 'error', text: res.error || 'Could not generate photo.' })
                return
            }
            if (res.imageUrl) {
                setAiGeneratedImages(prev => (prev.includes(res.imageUrl!) ? prev : [...prev, res.imageUrl!]))
                setAiFeedback({
                    type: 'success',
                    text: '🎨 Generated a realistic photo from your description and added it to your listing gallery! Click Save Changes below to publish.',
                })
            }
        } catch {
            setAiFeedback({ type: 'error', text: 'Network error while generating photo.' })
        } finally {
            setAiBusyMode(null)
        }
    }, [description, titleValue, selectedState, customState, selectedCategory, customCategory, cityValue, ad.id])

    const handleClickAiStudio = (mode: AiStudioMode) => {
        if (!isAiUnlocked) {
            setUnlockModalMode(mode)
            setUnlockModalOpen(true)
            return
        }
        if (mode === 'photo-to-desc') runPhotoToDescription()
        else runDescriptionToPhoto()
    }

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

    const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedState(e.target.value)
    }

    const handleDelete = async () => {
        if (confirm('Are you sure you want to delete this listing?')) {
            await deleteAd(ad.id)
        }
    }

    return (
        <>
            <PolicyFlashAlert
                alert={livePolicyAlert}
                onClearPhotoError={() => setPhotoPolicyFlash(null)}
                onClearSubmitError={() => setSubmitPolicyFlash(null)}
                onStripContacts={() => {
                    setTitleValue(prev => stripPhoneAndUrlsFromText(prev))
                    setDescription(prev => stripPhoneAndUrlsFromText(prev))
                    setLocalityValue(prev => stripPhoneAndUrlsFromText(prev))
                    setCustomCategory(prev => stripPhoneAndUrlsFromText(prev))
                    clearFieldError('title')
                    clearFieldError('description')
                    clearFieldError('locality')
                    setFlashBanner({
                        type: 'success',
                        text: '✓ Removed phone numbers & web links — click "Save Changes" below to update for free!',
                    })
                }}
            />

            <AiBoostUnlockModal
                open={unlockModalOpen}
                mode={unlockModalMode}
                detectedContactItems={detectedContactItems}
                onRemoveContactItems={() => {
                    setTitleValue(prev => stripPhoneAndUrlsFromText(prev))
                    setDescription(prev => stripPhoneAndUrlsFromText(prev))
                    setLocalityValue(prev => stripPhoneAndUrlsFromText(prev))
                    setCustomCategory(prev => stripPhoneAndUrlsFromText(prev))
                    setDetectedContactItems([])
                    setUnlockModalOpen(false)
                    clearFieldError('title')
                    clearFieldError('description')
                    clearFieldError('locality')
                    setFlashBanner({
                        type: 'success',
                        text: '✓ Removed phone numbers & web links — click "Save Changes" below to update your ad for free!',
                    })
                }}
                onClose={() => setUnlockModalOpen(false)}
                onUnlocked={() => {
                    setBoostUnlockedLocal(true)
                    setUnlockModalOpen(false)
                    setFlashBanner({
                        type: 'success',
                        text:
                            unlockModalMode === 'phone-or-url'
                                ? '₹99 Ad Upgrade unlocked! Your phone number & web links can now be displayed publicly. Click Save Changes below!'
                                : '₹99 Post Boost unlocked! AI Photo & Description tools are ready and your ad will receive a Featured Spotlight upon saving.',
                    })
                    if (unlockModalMode === 'photo-to-desc' && previewUrls[0]) {
                        setTimeout(() => runPhotoToDescription(), 150)
                    } else if (unlockModalMode === 'desc-to-photo') {
                        setTimeout(() => runDescriptionToPhoto(), 150)
                    }
                }}
            />

            <form
                ref={editFormRef}
                noValidate
                action={dispatchEdit}
                onSubmit={e => {
                    if (isSaving) {
                        e.preventDefault()
                        return
                    }
                    setFieldErrors({})
                    setFlashBanner(null)
                    setBottomFeedback(null)

                    const blockEditSubmit = (key: PostFieldKey, message: string, focusId?: string) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setSubmitPolicyFlash(message)
                        flagFieldAndFocus(key, message, focusId)
                    }

                    if (titleValue.trim().length < 3) {
                        blockEditSubmit('title', 'Please enter a valid Ad Title (at least 3 characters).', 'title')
                        return
                    }
                    if (!selectedCategory) {
                        blockEditSubmit('category', 'Please select a Category for your listing.', 'category')
                        return
                    }
                    if (selectedCategory === 'Other' && !customCategory.trim()) {
                        blockEditSubmit('customCategory', 'Please enter your custom category name.', 'edit-custom-category')
                        return
                    }
                    if (!selectedState.trim()) {
                        blockEditSubmit('state', 'Please select your State / UT.', 'edit-state')
                        return
                    }
                    if (selectedState === 'Other' && !customState.trim()) {
                        blockEditSubmit('customState', 'Please enter your State name.', 'edit-custom-state')
                        return
                    }
                    if (cityValue.trim().length < 2) {
                        blockEditSubmit('city', 'Please enter your City or Town.', 'edit-city')
                        return
                    }
                    if (localityValue.trim().length < 2) {
                        blockEditSubmit('locality', 'Please enter your Area / Locality / Full Address.', 'edit-locality')
                        return
                    }
                    if (isUploadingPhotos) {
                        blockEditSubmit(
                            'photos',
                            'Please wait a few seconds for your photos to finish uploading before saving changes.',
                            'edit-photos-section'
                        )
                        return
                    }
                    if (failedPhotoCount > 0) {
                        blockEditSubmit(
                            'photos',
                            'One or more photos failed to upload. Please remove or retry the failed photo.',
                            'edit-photos-section'
                        )
                        return
                    }
                    let submittedImagesFromInput: string[] = []
                    if (editFormRef.current) {
                        const hiddenImgInput = editFormRef.current.querySelector<HTMLInputElement>('input[name="images"]')
                        if (hiddenImgInput?.value) {
                            submittedImagesFromInput = getRealAdImages(hiddenImgInput.value)
                        }
                    }
                    const realEditPhotos =
                        submittedImagesFromInput.length > 0 ? submittedImagesFromInput : getRealAdImages(previewUrls)

                    // Ask free user to remove phone/URL or upgrade for ₹99
                    if (!isAiUnlocked) {
                        const contactCheck = detectPhoneOrUrlInAd({
                            title: titleValue,
                            description,
                            locality: localityValue,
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

                    const titleViol = detectBlockedAdText({ title: titleValue, customCategory })
                    if (titleViol.blocked) {
                        blockEditSubmit('title', titleViol.alertMessage || 'Short URLs and restricted words are not allowed.', 'title')
                        return
                    }
                    const locViol = detectBlockedAdText({ locality: localityValue })
                    if (locViol.blocked) {
                        blockEditSubmit('locality', locViol.alertMessage || 'Short URLs and restricted words are not allowed.', 'edit-locality')
                        return
                    }
                    const descViol = detectBlockedAdText({ description })
                    if (descViol.blocked) {
                        blockEditSubmit('description', descViol.alertMessage || 'Short URLs and restricted words are not allowed.', 'description')
                        return
                    }

                    const qCheck = validateListingQuality({
                        title: titleValue,
                        rawDescription: description,
                        category: selectedCategory === 'Other' ? customCategory : selectedCategory,
                        price: Number(priceValue || 0),
                        isFree: Number(priceValue || 0) === 0,
                        images: realEditPhotos,
                        allowMissingImage: true,
                    })
                    if (!qCheck.valid) {
                        const mapped = mapServerErrorToField(qCheck.error || '', 'edit')
                        blockEditSubmit(mapped.field, qCheck.error || 'Please check this field.', mapped.focusId || 'title')
                        return
                    }
                }}
                className="mai-form-shell"
            >
                <GlowFlashMessage flash={flashBanner} onDismiss={() => setFlashBanner(null)} />
                {fieldErrors.general && <FieldErrorGlow message={fieldErrors.general} />}
                <GlowFlashMessage flash={aiFeedback} onDismiss={() => setAiFeedback(null)} />

                {/* Section 1: Item Details */}
                <div className="mai-form-section">
                    <div className="mai-form-section-header">
                        <span className="mai-step-badge">1</span>
                        <div>
                            <h2 className="mai-form-section-title">Listing Information &amp; Price</h2>
                            <p className="mai-form-section-sub">Update title, category, or price</p>
                        </div>
                    </div>

                    <div className="mai-field">
                        <label htmlFor="title" className="mai-label">
                            Ad Title <span className="mai-req">*</span>
                        </label>
                        <input
                            name="title"
                            id="title"
                            minLength={3}
                            maxLength={120}
                            value={titleValue}
                            onChange={e => {
                                clearFieldError('title')
                                setTitleValue(e.target.value)
                            }}
                            required
                            className="mai-input"
                            style={getGlowInputStyle(Boolean(fieldErrors.title))}
                        />
                        <FieldErrorGlow message={fieldErrors.title} />
                        {smartCategorySuggestions.length > 0 && (
                            <div
                                style={{
                                    marginTop: '0.45rem',
                                    padding: '0.45rem 0.68rem',
                                    borderRadius: '10px',
                                    background: 'hsl(var(--primary) / 0.06)',
                                    border: '1px dashed hsl(var(--primary) / 0.35)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                }}
                            >
                                <span style={{ fontSize: '0.72rem', fontWeight: 850, color: 'hsl(var(--primary))' }}>
                                    ✨ Suggested Category:
                                </span>
                                {smartCategorySuggestions.map(sug => (
                                    <button
                                        key={`${sug.category}-${sug.matchedSubcategory || ''}`}
                                        type="button"
                                        onClick={() => {
                                            clearFieldError('category')
                                            setSelectedCategory(sug.category)
                                            if (sug.matchedSubcategory) {
                                                setSelectedSubcategory(sug.matchedSubcategory)
                                            }
                                        }}
                                        style={{
                                            padding: '0.2rem 0.58rem',
                                            borderRadius: '999px',
                                            fontSize: '0.72rem',
                                            fontWeight: 800,
                                            cursor: 'pointer',
                                            border: '1px solid hsl(var(--primary) / 0.35)',
                                            background: 'hsl(var(--bg-card))',
                                            color: 'hsl(var(--text-primary))',
                                        }}
                                    >
                                        {sug.icon} {sug.category}
                                        {sug.matchedSubcategory ? ` › ${sug.matchedSubcategory}` : ''}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="mai-form-row-2">
                        <div className="mai-field">
                            <label htmlFor="category" className="mai-label">
                                Category <span className="mai-req">*</span>
                            </label>
                            <select
                                name="category"
                                id="category"
                                value={selectedCategory}
                                onChange={e => {
                                    clearFieldError('category')
                                    clearFieldError('customCategory')
                                    setSelectedCategory(e.target.value)
                                    setSelectedSubcategory('')
                                }}
                                required
                                className="mai-select"
                                style={getGlowInputStyle(Boolean(fieldErrors.category))}
                            >
                                {CATEGORIES.map(cat => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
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
                                        style={{ fontSize: '0.82rem', padding: '0.45rem 0.68rem' }}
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
                                        id="edit-custom-category"
                                        name="customCategory"
                                        type="text"
                                        value={customCategory}
                                        onChange={e => {
                                            clearFieldError('customCategory')
                                            setCustomCategory(e.target.value)
                                        }}
                                        placeholder="Specify custom category..."
                                        required
                                        className="mai-input"
                                        style={getGlowInputStyle(Boolean(fieldErrors.customCategory), { marginTop: '0.5rem' })}
                                    />
                                    <FieldErrorGlow message={fieldErrors.customCategory} />
                                </>
                            )}
                        </div>

                        <div className="mai-field">
                            <label htmlFor="price" className="mai-label">
                                Price (INR) <span className="mai-req">*</span>
                            </label>
                            <div className="mai-currency-wrap">
                                <span className="mai-currency-symbol">₹</span>
                                <input
                                    name="price"
                                    id="price"
                                    type="number"
                                    step="any"
                                    value={priceValue}
                                    onChange={e => {
                                        clearFieldError('price')
                                        setPriceValue(e.target.value)
                                    }}
                                    required
                                    className="mai-input mai-currency-input"
                                    style={getGlowInputStyle(Boolean(fieldErrors.price))}
                                />
                            </div>
                            <FieldErrorGlow message={fieldErrors.price} />
                        </div>
                    </div>

                    <CategorySpecInputs category={selectedCategory} initialSpecs={parseCategorySpecs(ad.description)} />
                </div>

                {/* Section 2: Mandatory Location & Full Address */}
                <div className="mai-form-section">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div className="mai-form-section-header" style={{ marginBottom: 0 }}>
                            <span className="mai-step-badge">2</span>
                            <div>
                                <h2 className="mai-form-section-title">
                                    Full Location &amp; Address <span className="mai-req">*</span>
                                </h2>
                                <p className="mai-form-section-sub">State, City, and Area / Locality / Address are mandatory</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleAutoDetectLocation(false)}
                            disabled={isLocating}
                            className="mai-gps-btn"
                        >
                            <span>{isLocating ? '⏳ Detecting...' : '🎯 Auto-Detect Full Address'}</span>
                        </button>
                    </div>

                    {locationNotice && (
                        <div
                            role="status"
                            style={{
                                marginTop: '0.5rem',
                                padding: '0.42rem 0.75rem',
                                borderRadius: '10px',
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                background: 'hsl(142 70% 45% / 0.12)',
                                color: 'hsl(142 72% 30%)',
                                border: '1px solid hsl(142 70% 45% / 0.32)',
                            }}
                        >
                            {locationNotice}
                        </div>
                    )}

                    <div className="mai-form-row-2">
                        <div className="mai-field">
                            <label className="mai-label">
                                State / UT <span className="mai-req">*</span>
                            </label>
                            <select
                                id="edit-state"
                                name="state"
                                value={selectedState}
                                onChange={e => {
                                    clearFieldError('state')
                                    handleStateChange(e)
                                }}
                                required
                                className="mai-select"
                                style={getGlowInputStyle(Boolean(fieldErrors.state))}
                            >
                                <option value="">Select State</option>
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
                                        id="edit-custom-state"
                                        name="customState"
                                        type="text"
                                        value={customState}
                                        onChange={e => {
                                            clearFieldError('customState')
                                            setCustomState(e.target.value)
                                        }}
                                        placeholder="Specify state name..."
                                        required
                                        className="mai-input"
                                        style={getGlowInputStyle(Boolean(fieldErrors.customState), { marginTop: '0.5rem' })}
                                    />
                                    <FieldErrorGlow message={fieldErrors.customState} />
                                </>
                            )}
                        </div>

                        <div className="mai-field">
                            <label className="mai-label">
                                City / Town <span className="mai-req">*</span>
                            </label>
                            <input
                                id="edit-city"
                                list="edit-city-suggestions"
                                name="city"
                                value={cityValue}
                                onChange={e => {
                                    clearFieldError('city')
                                    setCityValue(e.target.value)
                                }}
                                placeholder="Type or choose city..."
                                required
                                className="mai-input"
                                style={getGlowInputStyle(Boolean(fieldErrors.city))}
                            />
                            <datalist id="edit-city-suggestions">
                                {availableCities.map(c => (
                                    <option key={c} value={c} />
                                ))}
                            </datalist>
                            <FieldErrorGlow message={fieldErrors.city} />
                        </div>
                    </div>

                    <div className="mai-field">
                        <label className="mai-label">
                            Area / Locality / Address <span className="mai-req">*</span>
                        </label>
                        <input
                            id="edit-locality"
                            list="edit-locality-suggestions"
                            name="locality"
                            required
                            minLength={2}
                            value={localityValue}
                            onChange={e => {
                                clearFieldError('locality')
                                setLocalityValue(e.target.value)
                            }}
                            placeholder="Street, Area, Locality, Landmark & PIN Code..."
                            className="mai-input"
                            style={getGlowInputStyle(Boolean(fieldErrors.locality))}
                        />
                        <datalist id="edit-locality-suggestions">
                            {popularCityLocalities.map(loc => (
                                <option key={loc} value={`${loc}, ${cityValue}`} />
                            ))}
                        </datalist>
                        {popularCityLocalities.length > 0 && (
                            <div style={{ marginTop: '0.4rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.32rem' }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--muted)' }}>
                                    📍 Popular in {cityValue}:
                                </span>
                                {popularCityLocalities.slice(0, 10).map(loc => (
                                    <button
                                        key={loc}
                                        type="button"
                                        onClick={() => {
                                            clearFieldError('locality')
                                            setLocalityValue(`${loc}, ${cityValue}`)
                                        }}
                                        style={{
                                            padding: '0.16rem 0.52rem',
                                            borderRadius: '999px',
                                            fontSize: '0.71rem',
                                            fontWeight: 700,
                                            border: '1px solid hsl(var(--border))',
                                            background: 'hsl(var(--bg-surface))',
                                            color: 'hsl(var(--text-secondary))',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {loc}
                                    </button>
                                ))}
                            </div>
                        )}
                        <FieldErrorGlow message={fieldErrors.locality} />
                    </div>

                    <input type="hidden" name="district" value={ad.district || cityValue || ''} />
                </div>

                {/* Section 3: Photos + AI Photo Generator */}
                <div
                    id="edit-photos-section"
                    tabIndex={-1}
                    className="mai-form-section"
                    style={
                        fieldErrors.photos
                            ? { borderRadius: '14px', padding: '0.9rem', ...getGlowInputStyle(true) }
                            : undefined
                    }
                >
                    <div className="mai-form-section-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <span className="mai-step-badge">3</span>
                            <div>
                                <h2 className="mai-form-section-title">
                                    Listing Photos
                                </h2>
                                <p className="mai-form-section-sub">
                                    {isAdmin
                                        ? 'Upload photos, select a professional category image below, or use Admin AI Photo Generator'
                                        : 'Upload clear real photos of your item or property (saving without a photo keeps your ad Unpublished until an image is added)'}
                                </p>
                            </div>
                        </div>

                        {isAdmin && (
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
                    </div>

                    <MultiImageUpload
                        name="images"
                        initialImages={images}
                        injectedUrls={aiGeneratedImages}
                        externalToggle={stockImageToggle}
                        maxImages={maxPhotos}
                        onUploadingChange={handleEditUploadingChange}
                        onFailedCountChange={setFailedPhotoCount}
                        onUploadError={handleEditUploadError}
                        onPreviewUrlsChange={handleEditPreviewUrlsChange}
                    />
                    {isAdmin && (
                        <CategoryImagePicker
                            category={selectedCategory}
                            selectedUrls={getRealAdImages(previewUrls)}
                            maxPhotos={maxPhotos}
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

                {/* Section 4: Human Description + AI Photo-to-Description */}
                <div className="mai-form-section" style={{ borderBottom: 'none', paddingBottom: '0.5rem' }}>
                    <div className="mai-form-section-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <span className="mai-step-badge">4</span>
                            <div>
                                <h2 className="mai-form-section-title">
                                    Genuine Owner Description <span className="mai-req">*</span>
                                </h2>
                                <p className="mai-form-section-sub">Highlight honest condition, age, and pickup details</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                disabled={aiBusyMode !== null}
                                onClick={() => handleClickAiStudio('photo-to-desc')}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.38rem',
                                    padding: '0.46rem 0.85rem',
                                    borderRadius: '999px',
                                    border: '1.5px solid hsl(var(--primary) / 0.45)',
                                    background:
                                        'linear-gradient(135deg, rgba(255, 107, 0, 0.13) 0%, rgba(124, 58, 237, 0.11) 100%)',
                                    color: 'hsl(var(--text-primary))',
                                    fontSize: '0.77rem',
                                    fontWeight: 850,
                                    cursor: aiBusyMode ? 'wait' : 'pointer',
                                }}
                            >
                                <span>
                                    {aiBusyMode === 'photo-to-desc'
                                        ? '⏳ Inspecting Photo...'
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
                                        padding: '0.42rem 0.75rem',
                                        borderRadius: '999px',
                                        border: '1px solid hsl(var(--border))',
                                        background: 'hsl(var(--bg-surface))',
                                        color: 'hsl(var(--text-secondary))',
                                        fontSize: '0.74rem',
                                        fontWeight: 750,
                                        cursor: 'pointer',
                                    }}
                                >
                                    ✍️ Tidy Up Text
                                </button>
                            )}
                        </div>
                    </div>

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
                                        onClick={() => {
                                            clearFieldError('description')
                                            setDescription(prev => {
                                                const cleanPrev = prev.trim()
                                                if (!cleanPrev) return st.text
                                                if (cleanPrev.toLowerCase().includes(st.text.toLowerCase())) {
                                                    return cleanPrev
                                                        .replace(st.text, '')
                                                        .replace(/\n{3,}/g, '\n\n')
                                                        .trim()
                                                }
                                                return `${st.text}\n\n${cleanPrev}`
                                            })
                                        }}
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
                                        <span style={{ color: isStarterUsed ? '#ffffff' : bulletTheme.color, fontWeight: 900 }}>
                                            {isStarterUsed ? '✓' : bulletTheme.starterMarker}
                                        </span>
                                        <span>{st.label}</span>
                                    </button>
                                )
                            })}
                        </div>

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

                    <div
                        style={{
                            padding: '0.58rem 0.78rem',
                            borderRadius: '12px',
                            background: 'hsl(var(--bg-surface) / 0.75)',
                            border: '1px solid hsl(var(--border))',
                            fontSize: '0.75rem',
                            marginBottom: '0.45rem',
                        }}
                    >
                        <div style={{ fontWeight: 850, marginBottom: '0.25rem' }}>
                            💡 Suggested Points to Mention {selectedCategory ? `for ${selectedCategory}` : ''}:
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.5 }}>
                            {categorySuggestedPoints.map((pt, idx) => (
                                <li key={idx}>{pt}</li>
                            ))}
                        </ul>
                    </div>

                    <textarea
                        name="description"
                        id="description"
                        rows={6}
                        value={description}
                        onChange={e => {
                            clearFieldError('description')
                            setDescription(e.target.value)
                        }}
                        placeholder="Write at least 25+ characters describing condition, age, and pickup details..."
                        className="mai-textarea"
                        style={getGlowInputStyle(Boolean(fieldErrors.description), { lineHeight: 1.6 })}
                    />
                    <FieldErrorGlow message={fieldErrors.description} />
                    <div
                        style={{
                            fontSize: '0.74rem',
                            color: description.trim().length < 25 ? '#b45309' : 'hsl(142 70% 34%)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '0.4rem',
                            fontWeight: 700,
                        }}
                    >
                        <span>
                            {description.trim().length >= 25
                                ? '✓ 25+ characters written — great detail for faster approval!'
                                : '💡 Write at least 25+ chars for faster approval (if left short/blank, AI drafts details from your title, category & photo, or holds Pending for Moderator review).'}
                        </span>
                        <span>{description.trim().length} chars</span>
                    </div>
                </div>

                {/* Ad-Specific Privacy Controls (Hidden until enabled in Admin Mode) */}
                {isPrivacyPanelEnabled && (
                    <AdPrivacyControls initialPrivacy={initialPrivacy} isUnlocked={isPrivacyUnlocked} />
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingTop: '0.35rem' }}>
                    <BottomActionStatusBanner
                        id="edit-bottom-action-feedback"
                        isPublishing={isSaving}
                        publishingText="Saving & publishing your updated listing — hold on a moment..."
                        feedback={bottomFeedback}
                        onDismiss={() => setBottomFeedback(null)}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={isSaving}
                            className="btn"
                            style={{
                                background: 'hsl(var(--danger) / 0.1)',
                                color: 'hsl(var(--danger))',
                                border: '1px solid hsl(var(--danger) / 0.25)',
                                fontWeight: 750,
                            }}
                        >
                            Delete Listing
                        </button>

                        <EditSaveButton isSaving={isSaving} isUploadingPhotos={isUploadingPhotos} />
                    </div>
                </div>
            </form>
        </>
    )
}
