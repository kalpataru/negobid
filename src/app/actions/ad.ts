'use server'

import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { pingSearchEngines } from '@/lib/seo'
import { invalidateSitemapCache } from '@/lib/sitemap-data'
import { formatDescriptionWithSpecs } from '@/lib/ad-spec-helper'
import slugify from 'slugify'
import {
    evaluateListingSafety,
    detectPhoneOrUrlInAd,
    isParasiteSeoOrFakeAdSpam,
} from '@/lib/scam-filter'
import {
    buildAiRejectionFeedback,
    expandThinAdDescriptionWithAI,
    moderateAdWithAI,
    saveAdAiReviewNote,
    type AiModerationResult,
} from '@/lib/ai-moderation'
import { isUserPhoneVerified } from '@/lib/sms'
import {
    validateListingQuality,
    normalizeForComparison,
    calculateTextSimilarity,
    MAX_FREE_ADS_PER_USER,
    MAX_ACTIVE_FREE_ADS,
    MAX_FREE_PHOTOS_PER_AD,
    resolveSellerPlanLimits,
    getCurrentMonthStartDate,
    findDuplicateAdMatch,
} from '@/lib/ad-quality'
import { cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'
import { rateLimit, delByPattern, delCache } from '@/lib/redis'

function invalidateLiveAdminCaches() {
    return delCache([
        'admin:today-pulse:v2',
        'admin:live-marketplace-stats:v2',
        'admin:system-monitoring:v2',
    ])
}
import { DEFAULT_AD_PLACEHOLDER, adHasRealImage, getRealAdImages } from '@/lib/image-helper'
import { recordAdminAuditLog } from '@/lib/audit-log'
import { recordAnalyticsEvent } from '@/lib/business-intelligence'
import {
    clearAdRejectionReason,
    clearPendingApprovalMailLock,
    clearPublishedAdMailLock,
    notifyAdminPendingApproval,
    notifyUserAdPublished,
    notifyUserAdRejected,
    saveAdRejectionReason,
} from '@/lib/admin-notifications'
import { AdRejectionInput } from '@/lib/rejection-reasons'
import {
    saveAdOriginMeta,
    saveUserOriginMeta,
    saveAdPrivacySettings,
    hasUserUnlockedPrivacy,
    type AdPhonePrivacyMode,
} from '@/lib/privacy-origin'
import {
    extractRequestSecurityMeta,
    checkIpSecurityBan,
    verifyAntiBotSubmission,
} from '@/lib/bot-security'

export async function createAd(currentState: any, formData: FormData) {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized: Please log in to post classified ads.' }

    // Enforce 24h brute-force IP lockout & anti-bot / anti-AI-agent auto-posting checks
    const securityMeta = await extractRequestSecurityMeta()
    const ipBan = await checkIpSecurityBan(securityMeta.ip)
    if (ipBan.blocked) {
        return { error: ipBan.message }
    }

    if (session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
        const botCheck = await verifyAntiBotSubmission({
            honeypot: (formData.get('website_url_confirm') as string) || '',
            formRenderedAt: (formData.get('_mai_ft') as string) || null,
            minFillMs: 2200,
            turnstileToken: (formData.get('cf-turnstile-response') as string) || '',
            meta: securityMeta,
            actionType: 'POST_AD',
            identifier: session.userId,
        })
        if (!botCheck.allowed) {
            return { error: botCheck.error || 'Automated posting blocked by security shield.' }
        }
    }

    let allowedPhotosPerAd = 10
    let posterPlanKey = 'BUSINESS_HUB'
    let isUserEmailVerified = true
    let requireEmailForAds = false
    let smsVerifyRequired = false
    let isBlanketAutoApprove = false
    let isAiAutoApprove = false

    const policyRows = await prisma.systemSetting
        .findMany({
            where: {
                key: {
                    in: [
                        'require_email_verification_for_ads',
                        'require_images_for_ads',
                        'sms_verification_enabled',
                        'ads_auto_approve',
                        'ai_auto_approve_enabled',
                    ],
                },
            },
        })
        .catch(() => [])
    const policyMap = new Map(policyRows.map(r => [r.key, r.value]))
    requireEmailForAds = policyMap.get('require_email_verification_for_ads') === 'true'
    smsVerifyRequired = policyMap.get('sms_verification_enabled') === 'true'
    isBlanketAutoApprove = policyMap.get('ads_auto_approve') === 'true'
    isAiAutoApprove = policyMap.get('ai_auto_approve_enabled') === 'true'

    // Enforce Seller Plan Quotas & Verification Policies for non-staff users
    const incomingDraftId = (formData.get('draftAdId') as string)?.trim() || ''
    if (session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
        const windowStart30d = getCurrentMonthStartDate()
        const [user, postedLast30dCount, totalActiveCount, planRow] = await Promise.all([
            prisma.user.findUnique({
                where: { id: session.userId },
                select: { emailVerified: true, phone: true, role: true },
            }),
            prisma.ad.count({
                where: {
                    userId: session.userId,
                    status: { notIn: ['DRAFT', 'REJECTED'] },
                    createdAt: { gte: windowStart30d },
                    ...(incomingDraftId ? { id: { not: incomingDraftId } } : {}),
                },
            }),
            prisma.ad.count({
                where: {
                    userId: session.userId,
                    status: { in: ['ACTIVE', 'PENDING'] },
                    deletedAt: null,
                    ...(incomingDraftId ? { id: { not: incomingDraftId } } : {}),
                },
            }),
            prisma.systemSetting
                .findUnique({ where: { key: `user_plan_${session.userId}` } })
                .catch(() => null),
        ])

        if (!user) return { error: 'User account not found.' }

        const banRow = await prisma.systemSetting
            .findUnique({ where: { key: `user_banned_${session.userId}` }, select: { value: true } })
            .catch(() => null)
        if (banRow?.value) {
            return { error: 'Your account is currently suspended and cannot publish new listings. Please contact support.' }
        }

        isUserEmailVerified = Boolean(user.emailVerified)

        if (requireEmailForAds && !isUserEmailVerified) {
            return {
                error: 'Email verification is required before posting an advertisement. Please verify your email address (check your inbox or click Resend Link above).',
            }
        }

        if (smsVerifyRequired) {
            const phoneCheck = await isUserPhoneVerified(session.userId, user.phone)
            if (!phoneCheck.verified) {
                return {
                    error: 'Mobile number SMS verification is mandatory to post ads. Please verify your mobile number via SMS OTP at the top of the page.',
                }
            }
        }

        let savedPlanKey: string | null = null
        if (planRow?.value) {
            try {
                savedPlanKey = JSON.parse(planRow.value)?.planType || null
            } catch {
                savedPlanKey = null
            }
        }

        const planLimits = resolveSellerPlanLimits(user.role, savedPlanKey)
        posterPlanKey = planLimits.planKey
        allowedPhotosPerAd = planLimits.maxPhotosPerAd

        if (totalActiveCount >= planLimits.maxActiveAds) {
            return {
                error: `Live Posts Limit Reached (${totalActiveCount}/${planLimits.maxActiveAds} live posts allowed on ${planLimits.planLabel}): Please unpublish or delete an active post first, or upgrade your plan from ₹149/month.`,
            }
        }

        if (postedLast30dCount >= planLimits.monthlyPostLimit) {
            return {
                error: `30-Day Posting Limit Reached (${postedLast30dCount}/${planLimits.monthlyPostLimit} posts in 30 days on ${planLimits.planLabel}): Free users can post up to ${planLimits.monthlyPostLimit} ads every 30 days (with max ${planLimits.maxActiveAds} live at once). Upgrade your seller plan from ₹149/month to post more.`,
            }
        }
    }

    const title = (formData.get('title') as string)?.trim() || ''
    if (!title) {
        return { error: 'Please enter an Ad Title.' }
    }
    if (title.length < 3) {
        return { error: 'Ad Title must be at least 3 characters long.' }
    }

    let category = (formData.get('category') as string)?.trim() || ''
    const customCategory = (formData.get('customCategory') as string)?.trim()
    if (category === 'Other' && customCategory) {
        category = customCategory
    }
    if (!category) {
        return { error: 'Please select an Ad Category.' }
    }

    // Parse NegoBid Two-Way Listing Engine Type & B2B / Global fields
    const rawListingType = (formData.get('listingType') as string)?.trim()
    const listingType: 'BUYER_REQUIREMENT' | 'SELLER_BUSINESS' =
        rawListingType === 'BUYER_REQUIREMENT' ? 'BUYER_REQUIREMENT' : 'SELLER_BUSINESS'
    const isBuyerRequirement = listingType === 'BUYER_REQUIREMENT'

    const countryCode = ((formData.get('countryCode') as string)?.trim() || 'IN').toUpperCase()
    const currencyCode = ((formData.get('currencyCode') as string)?.trim() || 'INR').toUpperCase()

    // Buyer Requirement (RFQ) specific fields
    const rawQty = parseFloat(((formData.get('quantity') as string) || '').replace(/[^0-9.]/g, ''))
    const quantity = !isNaN(rawQty) && rawQty > 0 ? rawQty : null
    const unit = ((formData.get('unit') as string) || '').trim() || (quantity ? 'Units' : null)
    const rawBudgetMin = parseFloat(((formData.get('budgetMin') as string) || '').replace(/[^0-9.]/g, ''))
    const budgetMin = !isNaN(rawBudgetMin) && rawBudgetMin > 0 ? rawBudgetMin : null
    const rawBudgetMax = parseFloat(((formData.get('budgetMax') as string) || '').replace(/[^0-9.]/g, ''))
    const budgetMax = !isNaN(rawBudgetMax) && rawBudgetMax > 0 ? rawBudgetMax : null
    const rawDeadline = ((formData.get('deadline') as string) || '').trim()
    const parsedDeadline = rawDeadline ? new Date(rawDeadline) : null
    const deadline = parsedDeadline && !isNaN(parsedDeadline.getTime()) ? parsedDeadline : null
    const deliveryTimeline = ((formData.get('deliveryTimeline') as string) || '').trim() || null
    const rfqPrivacyMode =
        ((formData.get('rfqPrivacyMode') as string) || '').trim() === 'OPEN' ? 'OPEN' : 'MASKED'
    const requireGstSeller = formData.get('requireGstSeller') === 'true' || formData.get('requireGstSeller') === 'on'

    // Seller Business Storefront specific fields
    const companyName = ((formData.get('companyName') as string) || '').trim() || null
    const businessType = ((formData.get('businessType') as string) || '').trim() || null
    const gstin = ((formData.get('gstin') as string) || '').trim().toUpperCase() || null
    const rawMoq = parseFloat(((formData.get('moq') as string) || '').replace(/[^0-9.]/g, ''))
    const moq = !isNaN(rawMoq) && rawMoq > 0 ? rawMoq : null
    const moqUnit = ((formData.get('moqUnit') as string) || '').trim() || (moq ? 'Units' : null)
    const supplyCapacity = ((formData.get('supplyCapacity') as string) || '').trim() || null
    const rawLeadDays = parseInt(((formData.get('leadTimeDays') as string) || '').replace(/[^0-9]/g, ''), 10)
    const leadTimeDays = !isNaN(rawLeadDays) && rawLeadDays > 0 ? rawLeadDays : null
    const serviceCoverage = ((formData.get('serviceCoverage') as string) || '').trim() || 'PAN_INDIA'
    const allowNegotiation = formData.get('allowNegotiation') !== 'false'
    const allowSampleRequest =
        formData.get('allowSampleRequest') === 'true' || formData.get('allowSampleRequest') === 'on'

    // Resilient price parsing (supports Open-to-Bids RFQs, budgetMax fallback, and starting business rates)
    const rawPrice = formData.get('price') as string | null
    const isFree =
        formData.get('isFreeAd') === 'true' ||
        rawPrice === '0' ||
        (isBuyerRequirement && !rawPrice && !budgetMax && !budgetMin)
    let price = 0
    if (rawPrice !== null && rawPrice.trim() !== '') {
        const parsed = parseFloat(rawPrice.replace(/[^0-9.]/g, ''))
        price = !isNaN(parsed) && parsed >= 0 ? parsed : 0
    }
    if (isBuyerRequirement && price <= 0) {
        price = budgetMax || budgetMin || 0
    }

    let state = (formData.get('state') as string)?.trim() || ''
    const customState = (formData.get('customState') as string)?.trim()
    if (state === 'Other' && customState) {
        state = customState
    }

    let district = (formData.get('district') as string)?.trim() || ''
    const customDistrict = (formData.get('customDistrict') as string)?.trim()
    if (district === 'Other' && customDistrict) {
        district = customDistrict
    }

    let city = (formData.get('city') as string)?.trim() || ''
    const customCity = (formData.get('customCity') as string)?.trim()
    if (city === 'Other' && customCity) {
        city = customCity
    }

    let locality = (formData.get('locality') as string)?.trim() || ''
    const customLocality = (formData.get('customLocality') as string)?.trim()
    if (locality === 'Other' && customLocality) {
        locality = customLocality
    }

    const effectiveState = (state || customState || '').trim()
    if (!effectiveState || effectiveState.toLowerCase() === 'all india') {
        return { error: 'Please select or auto-detect your State / Union Territory.' }
    }

    const effectiveCity = (city || customCity || '').trim()
    if (!effectiveCity || effectiveCity.toLowerCase() === 'all india') {
        return { error: 'Please enter or auto-detect your City / Town.' }
    }

    const areaType = (formData.get('areaType') as string)?.trim()
    const placeName = (formData.get('placeName') as string)?.trim()
    const landmark = (formData.get('landmark') as string)?.trim()

    let fullLocality = locality || customLocality || ''
    if (placeName) {
        fullLocality = fullLocality ? `${placeName}, ${fullLocality}` : placeName
    }
    if (landmark) {
        fullLocality = fullLocality ? `${fullLocality} (Near ${landmark})` : `Near ${landmark}`
    }

    const effectiveLocality = fullLocality.trim()
    if (!effectiveLocality || effectiveLocality.length < 2) {
        return { error: 'Please enter or auto-detect your Area / Locality / Full Address.' }
    }
    const effectiveDistrict = district || customDistrict || ''

    const rawLocSegments = [effectiveLocality, effectiveCity, effectiveDistrict, effectiveState]
    const dedupedLocParts: string[] = []
    for (const seg of rawLocSegments) {
        const trimmed = (seg || '').trim()
        if (!trimmed) continue
        const lower = trimmed.toLowerCase()
        if (!dedupedLocParts.some(ex => ex.toLowerCase() === lower || ex.toLowerCase().includes(lower))) {
            dedupedLocParts.push(trimmed)
        }
    }
    const location =
        dedupedLocParts.length > 0
            ? dedupedLocParts.join(', ')
            : (formData.get('location') as string || 'India')

    // Extract category-specific specs
    const specs: Record<string, string> = {}
    for (const [key, value] of formData.entries()) {
        if (key.startsWith('spec_') && typeof value === 'string' && value.trim().length > 0) {
            specs[key.replace('spec_', '')] = value.trim()
        }
    }

    let rawDescription = (formData.get('description') as string)?.trim() || ''

    const rawImages = formData.get('images') as string
    const imageUrl = formData.get('imageUrl') as string
    let parsedImages = getRealAdImages(rawImages)
    if (parsedImages.length === 0 && imageUrl) {
        parsedImages = getRealAdImages([imageUrl])
    }
    if (parsedImages.length > allowedPhotosPerAd) {
        parsedImages = parsedImages.slice(0, allowedPhotosPerAd)
    }
    const hasRealSubmittedImage = parsedImages.length > 0

    // Block Parasite-SEO guest-post blog articles, fake product bait, gov-portal impersonation & phone-only titles
    if (isParasiteSeoOrFakeAdSpam(title, rawDescription)) {
        return {
            error: '🚫 Non-Approved Content: SEO guest-post blog articles, medical/YMYL essays, government-portal impersonation, unreleased product bait, and phone-number-only titles are not permitted on NegoBid.',
        }
    }

    // If user submitted empty or <25-character description, ask AI to write a factual description from Title, Category, Specs, Location & Photo.
    // If AI fails or is unavailable, keep the listing in PENDING so a Moderator or Admin checks it manually.
    const isStaffPosterEarly = session.role === 'ADMIN' || session.role === 'MODERATOR'
    let thinDescNeedsManualReview = false
    if (rawDescription.length < 25) {
        const aiExpansion = await expandThinAdDescriptionWithAI({
            title,
            category,
            subcategory: specs['Subcategory'] || customCategory || '',
            price,
            city: effectiveCity,
            state: effectiveState,
            locality: effectiveLocality,
            specs,
            imageUrl: parsedImages[0] || null,
            existingText: rawDescription,
            stripContactForFreeUser: !isStaffPosterEarly && posterPlanKey === 'FREE',
        })
        if (aiExpansion.ok && aiExpansion.description && aiExpansion.description.length >= 25) {
            rawDescription = aiExpansion.description
        } else {
            thinDescNeedsManualReview = true
        }
    }

    let description = formatDescriptionWithSpecs(rawDescription, specs)?.trim() || ''
    if (!description) {
        description = rawDescription || title
    }

    // Comprehensive Quality, Title, Description, Repeated Content, Price & Image Validation
    // If no image is provided, allow submission so the ad stays UNPUBLISHED awaiting an image from Admin or Seller
    const qualityResult = validateListingQuality({
        title,
        rawDescription,
        category,
        price,
        isFree: isFree || isBuyerRequirement || price === 0,
        images: parsedImages,
        allowMissingImage: true,
    })
    if (!qualityResult.valid) {
        return { error: qualityResult.error || 'Please review your listing details and try again.' }
    }

    const finalImagesJson = JSON.stringify(
        hasRealSubmittedImage ? parsedImages : [DEFAULT_AD_PLACEHOLDER]
    )

    // Duplicate & Repeated Advertisement Detection (scoped to same seller's active/pending listings so genuine sellers in the same category are never blocked)
    try {
        const userRecentAds = await prisma.ad.findMany({
            where: {
                userId: session.userId,
                status: { in: ['ACTIVE', 'PENDING'] },
            },
            select: {
                id: true,
                title: true,
                description: true,
                category: true,
                city: true,
                status: true,
                images: true,
                userId: true,
            },
            take: 25,
            orderBy: { createdAt: 'desc' },
        })

        const selfDup = findDuplicateAdMatch(
            {
                title,
                description: rawDescription,
                category,
                city: effectiveCity,
                images: parsedImages,
                userId: session.userId,
            },
            userRecentAds
        )

        if (selfDup.isDuplicate && selfDup.matchedAd) {
            return {
                error: `Duplicate advertisement detected (${selfDup.reason}): You already have an active/pending listing ("${selfDup.matchedAd.title}"). Please edit or delete your existing listing instead of posting a duplicate.`,
            }
        }
    } catch (dupErr) {
        console.error('Duplicate check warning:', dupErr)
    }

    // Automated Anti-Fraud, Short-URL, Scam & Prohibited Content Filter (checks title, description, locality & customCategory)
    const safetyCheck = evaluateListingSafety(
        title,
        description,
        `${effectiveLocality || ''} ${customCategory || ''}`
    )
    if (safetyCheck.recommendation === 'AUTO_REJECT') {
        return {
            error: `Listing blocked by safety & prohibited content policy: ${safetyCheck.matchedPatterns[0] || 'Violates community guidelines'}`,
        }
    }

    const baseSlug = slugify(title, { lower: true, strict: true }) || 'ad'
    const uniqueSlug = `${baseSlug}-${Date.now()}`

    // Instant save strategy:
    // - Unverified email accounts NEVER auto-go-live without review
    // - If Blanket Auto-Approve is ON (and AI mode is OFF, and email is verified), publish immediately as ACTIVE.
    // - Otherwise save as PENDING and run AI / moderation in background via after()!
    const isStaffPoster = session.role === 'ADMIN' || session.role === 'MODERATOR'
    const emailGatePassed = isStaffPoster || isUserEmailVerified
    const shouldRunBackgroundAi =
        !isStaffPoster && !thinDescNeedsManualReview && isAiAutoApprove && hasRealSubmittedImage
    const initialStatus: 'ACTIVE' | 'PENDING' | 'UNPUBLISHED' =
        !hasRealSubmittedImage && !isBuyerRequirement
            ? 'UNPUBLISHED'
            : isStaffPoster ||
              (!thinDescNeedsManualReview &&
                  !shouldRunBackgroundAi &&
                  (isBlanketAutoApprove || isBuyerRequirement) &&
                  emailGatePassed &&
                  safetyCheck.recommendation !== 'FLAG_FOR_REVIEW')
              ? 'ACTIVE'
              : 'PENDING'

    const privacyUnlocked = isStaffPoster || (await hasUserUnlockedPrivacy(session.userId, session.role))
    const rawPhoneMode = (formData.get('privacyPhoneMode') as string)?.trim()
    const privacyPhoneMode: AdPhonePrivacyMode =
        privacyUnlocked && (rawPhoneMode === 'SHOW' || rawPhoneMode === 'HIDE' || rawPhoneMode === 'INHERIT')
            ? rawPhoneMode
            : 'INHERIT'
    const privacyHideAddress = false
    const privacyHideName = false
    const privacyHideProfile = false
    const privacyDisplayName = ''
    const hasCustomPrivacy = privacyPhoneMode !== 'INHERIT'

    // Check if the seller unlocked a prepaid ₹99 Post Boost / Phone & Link Display credit during ad creation
    let shouldApplyPrepaidBoost = false
    const boostCreditKey = `user_post_boost_credit_${session.userId}`
    const boostCreditRow = await prisma.systemSetting
        .findUnique({ where: { key: boostCreditKey } })
        .catch(() => null)
    if (boostCreditRow?.value) {
        try {
            if (JSON.parse(boostCreditRow.value)?.available) {
                shouldApplyPrepaidBoost = true
            }
        } catch {
            shouldApplyPrepaidBoost = false
        }
    }

    // Enforce Phone Number & URL rule for Free users without ₹99 upgrade
    if (!isStaffPoster && posterPlanKey === 'FREE' && !shouldApplyPrepaidBoost) {
        const contactCheck = detectPhoneOrUrlInAd({
            title,
            description: rawDescription,
            locality: effectiveLocality,
            customCategory,
        })
        if (contactCheck.hasUrl) {
            return {
                error: 'External website link / URL detected: Phone numbers & email IDs are allowed for free, but please remove external web links to post for free, or pay ₹99 to display website links on your ad.',
            }
        }
    }

    let createdAdId = ''
    const draftAdId = (formData.get('draftAdId') as string)?.trim() || ''

    try {
        let existingDraft: { id: string } | null = null
        if (draftAdId) {
            existingDraft = await prisma.ad
                .findFirst({
                    where: { id: draftAdId, userId: session.userId, status: 'DRAFT', deletedAt: null },
                    select: { id: true },
                })
                .catch(() => null)
        }

        const adPayload = {
            listingType,
            title,
            description,
            price,
            countryCode,
            currencyCode,
            quantity: isBuyerRequirement ? quantity : null,
            unit: isBuyerRequirement ? unit : null,
            budgetMin: isBuyerRequirement ? budgetMin : null,
            budgetMax: isBuyerRequirement ? budgetMax : null,
            deadline: isBuyerRequirement ? deadline : null,
            deliveryTimeline: isBuyerRequirement ? deliveryTimeline : null,
            rfqPrivacyMode: isBuyerRequirement ? rfqPrivacyMode : 'OPEN',
            requireGstSeller: isBuyerRequirement ? requireGstSeller : false,
            companyName: !isBuyerRequirement ? companyName : null,
            businessType: !isBuyerRequirement ? businessType : null,
            gstin: !isBuyerRequirement ? gstin : null,
            moq: !isBuyerRequirement ? moq : null,
            moqUnit: !isBuyerRequirement ? moqUnit : null,
            supplyCapacity: !isBuyerRequirement ? supplyCapacity : null,
            leadTimeDays: !isBuyerRequirement ? leadTimeDays : null,
            serviceCoverage: !isBuyerRequirement ? serviceCoverage : 'PAN_INDIA',
            allowNegotiation: !isBuyerRequirement ? allowNegotiation : true,
            allowSampleRequest: !isBuyerRequirement ? allowSampleRequest : false,
            category,
            customCategory: customCategory || null,
            state: effectiveState,
            customState: customState || null,
            district: effectiveDistrict || null,
            customDistrict: customDistrict || null,
            city: effectiveCity || null,
            customCity: customCity || null,
            locality: effectiveLocality || null,
            customLocality: customLocality || null,
            location,
            slug: uniqueSlug,
            images: finalImagesJson,
            status: initialStatus,
            isFeatured: shouldApplyPrepaidBoost,
        }

        const createdAd = existingDraft
            ? await prisma.ad.update({
                  where: { id: existingDraft.id },
                  data: {
                      ...adPayload,
                      createdAt: new Date(),
                  },
              })
            : await prisma.ad.create({
                  data: {
                      ...adPayload,
                      userId: session.userId,
                  },
              })
        createdAdId = createdAd.id

        // Automatically sync seller business identity onto their User profile if not set yet
        if (!isBuyerRequirement && (companyName || businessType || gstin)) {
            prisma.user
                .update({
                    where: { id: session.userId },
                    data: {
                        ...(companyName ? { companyName } : {}),
                        ...(businessType ? { businessType } : {}),
                        ...(gstin ? { gstin } : {}),
                    },
                })
                .catch(() => null)
        }

        if (shouldApplyPrepaidBoost) {
            await prisma.systemSetting.deleteMany({ where: { key: boostCreditKey } }).catch(() => null)
        }

        if (hasCustomPrivacy) {
            await saveAdPrivacySettings(createdAd.id, {
                hideAddress: privacyHideAddress,
                phoneMode: privacyPhoneMode,
                hideName: privacyHideName,
                hideSellerProfile: privacyHideProfile,
                customDisplayName: privacyDisplayName,
                baseState: '',
                baseCity: '',
            }).catch(() => null)
        }
    } catch (err) {
        console.error(err)
        return { error: 'Failed to create ad' }
    }

    const posterUserId = session.userId

    // Run AI moderation, origin tracking, search engine pings, and email dispatch in the background AFTER responding!
    after(async () => {
        try {
            await Promise.all([
                saveAdOriginMeta(createdAdId).catch(() => null),
                saveUserOriginMeta(posterUserId).catch(() => null),
                recordAnalyticsEvent('ad_submission').catch(() => null),
            ])

            if (initialStatus === 'UNPUBLISHED') {
                await notifyAdminPendingApproval({
                    adId: createdAdId,
                    trigger: 'NEW_AD',
                    reviewNote:
                        'Submitted without an image — kept UNPUBLISHED until an Admin or the Seller attaches an image.',
                })
                return
            }

            if (initialStatus === 'ACTIVE') {
                recordAnalyticsEvent('ad_approval').catch(() => {})
                pingSearchEngines([`/ads/${uniqueSlug}`], { forceProduction: true })
                await notifyUserAdPublished(createdAdId)
                return
            }

            if (shouldRunBackgroundAi) {
                const realPhotoCount = parsedImages.filter(
                    u => u && u !== DEFAULT_AD_PLACEHOLDER
                ).length
                const aiOutcome = await moderateAdWithAI({
                    title,
                    description: rawDescription || description,
                    category,
                    price,
                    location,
                    imageCount: realPhotoCount,
                })
                await saveAdAiReviewNote(createdAdId, aiOutcome).catch(() => null)

                if (
                    aiOutcome.decision === 'APPROVE' &&
                    realPhotoCount > 0 &&
                    emailGatePassed &&
                    safetyCheck.recommendation !== 'FLAG_FOR_REVIEW'
                ) {
                    const aiActivated = await prisma.ad.updateMany({
                        where: { id: createdAdId, status: 'PENDING' },
                        data: { status: 'ACTIVE' },
                    })
                    if (aiActivated.count === 0) return
                    await clearPendingApprovalMailLock(createdAdId)
                    await recordAdminAuditLog({
                        actorId: 'AI_MODERATOR',
                        actorName: `AI Moderator (${(aiOutcome.providerUsed || 'ai').toUpperCase()})`,
                        actorRole: 'SYSTEM',
                        action: 'AI_AD_AUTO_APPROVED',
                        targetType: 'AD',
                        targetId: createdAdId,
                        details: `AI auto-approved "${title}" (${category}): ${aiOutcome.reason}`,
                    }).catch(() => null)
                    recordAnalyticsEvent('ad_approval').catch(() => {})
                    await delByPattern('home:*')
                    await invalidateLiveAdminCaches()
                    invalidateSitemapCache()
                    const catSlug = slugify(category, { lower: true, strict: true })
                    const stateSlug = effectiveState ? slugify(effectiveState, { lower: true, strict: true }) : ''
                    revalidatePath('/')
                    revalidatePath('/ads')
                    revalidatePath(`/ads/${uniqueSlug}`)
                    if (catSlug) revalidatePath(`/ads/category/${catSlug}`)
                    if (stateSlug) revalidatePath(`/ads/state/${stateSlug}`)
                    revalidatePath('/sitemap.xml')
                    revalidatePath('/sitemap-index.xml')
                    revalidatePath('/rss.xml')
                    pingSearchEngines(
                        [
                            `/ads/${uniqueSlug}`,
                            catSlug ? `/ads/category/${catSlug}` : '',
                            stateSlug ? `/ads/state/${stateSlug}` : '',
                            catSlug && stateSlug ? `/ads/category/${catSlug}/state/${stateSlug}` : '',
                            '/',
                        ].filter(Boolean),
                        { forceProduction: true }
                    )
                    await notifyUserAdPublished(createdAdId)
                    return
                }

                if (aiOutcome.decision === 'REJECT') {
                    const aiFeedback = buildAiRejectionFeedback(aiOutcome)
                    const aiRejected = await prisma.ad.updateMany({
                        where: { id: createdAdId, status: 'PENDING' },
                        data: { status: 'REJECTED' },
                    })
                    if (aiRejected.count === 0) return
                    await clearPendingApprovalMailLock(createdAdId)
                    recordAnalyticsEvent('ad_rejection').catch(() => {})
                    await Promise.all([
                        notifyUserAdRejected({
                            adId: createdAdId,
                            reasonLabel: aiFeedback.label,
                            reasonMessage: aiFeedback.message,
                            isAiAutoRejected: true,
                            howToFixSteps: aiFeedback.howToFixSteps,
                        }),
                        saveAdRejectionReason(
                            createdAdId,
                            {
                                code: aiFeedback.code,
                                label: aiFeedback.label,
                                message: aiFeedback.message,
                            },
                            'AI Moderator'
                        ),
                        recordAdminAuditLog({
                            actorId: 'AI_MODERATOR',
                            actorName: `AI Moderator (${(aiOutcome.providerUsed || 'ai').toUpperCase()})`,
                            actorRole: 'SYSTEM',
                            action: 'AI_AD_AUTO_REJECTED',
                            targetType: 'AD',
                            targetId: createdAdId,
                            details: `AI auto-rejected "${title}" (${category}): ${aiOutcome.reason}`,
                        }).catch(() => null),
                        invalidateLiveAdminCaches(),
                    ])
                    return
                }

                const aiHoldNote = aiOutcome.reason
                    ? `AI Moderation (${aiOutcome.decision}): ${aiOutcome.reason}`
                    : !emailGatePassed
                    ? 'Held for review because seller email is not yet verified.'
                    : 'Flagged for manual staff review.'

                await notifyAdminPendingApproval({
                    adId: createdAdId,
                    trigger: 'NEW_AD',
                    reviewNote: aiHoldNote,
                })
                return
            }

            // Manual review mode
            const manualPendingNote =
                safetyCheck.recommendation === 'FLAG_FOR_REVIEW'
                    ? `Flagged for manual review: ${safetyCheck.matchedPatterns.join(', ') || 'Matched review rule'}`
                    : !emailGatePassed
                    ? 'Held for review because seller email is not yet verified.'
                    : null

            await notifyAdminPendingApproval({
                adId: createdAdId,
                trigger: 'NEW_AD',
                reviewNote: manualPendingNote,
            })
        } catch (bgErr) {
            console.error('[CREATE_AD_AFTER_ERROR]', bgErr)
        }
    })

    await Promise.all([delByPattern('home:*'), invalidateLiveAdminCaches()])
    invalidateSitemapCache()
    revalidatePath('/')
    revalidatePath('/dashboard/user')
    revalidatePath('/dashboard/user/ads')
    revalidatePath('/dashboard/moderator')
    revalidatePath('/dashboard/admin/images')
    revalidatePath('/ads')
    const createPopupKind =
        initialStatus === 'ACTIVE'
            ? 'published'
            : initialStatus === 'UNPUBLISHED'
              ? 'unpublished_no_image'
              : 'review'
    redirect(`/dashboard/user/ads?popup=${createPopupKind}&adTitle=${encodeURIComponent(title)}`)
}

export async function updateAd(
    id: string,
    formData: FormData
) {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized' }

    let allowedPhotosPerAd = 10
    let editPlanKey = 'BUSINESS_HUB'
    let editRequireEmail = false
    let editIsUserEmailVerified = true
    let editIsAiAutoApprove = false
    let editIsBlanketAutoApprove = false

    const editPolicyRows = await prisma.systemSetting
        .findMany({
            where: {
                key: {
                    in: [
                        'require_email_verification_for_ads',
                        'require_images_for_ads',
                        'sms_verification_enabled',
                        'ads_auto_approve',
                        'ai_auto_approve_enabled',
                    ],
                },
            },
        })
        .catch(() => [])
    const editPolicyMap = new Map(editPolicyRows.map(r => [r.key, r.value]))
    editRequireEmail = editPolicyMap.get('require_email_verification_for_ads') === 'true'
    const editSmsRequired = editPolicyMap.get('sms_verification_enabled') === 'true'
    editIsBlanketAutoApprove = editPolicyMap.get('ads_auto_approve') === 'true'
    editIsAiAutoApprove = editPolicyMap.get('ai_auto_approve_enabled') === 'true'

    if (session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
        const [ownerUser, planRow] = await Promise.all([
            prisma.user.findUnique({ where: { id: session.userId }, select: { role: true, emailVerified: true, phone: true } }),
            prisma.systemSetting.findUnique({ where: { key: `user_plan_${session.userId}` } }).catch(() => null),
        ])
        editIsUserEmailVerified = Boolean(ownerUser?.emailVerified)
        if (editRequireEmail && !editIsUserEmailVerified) {
            return { error: 'Please verify your email address before updating or publishing listings.' }
        }
        if (editSmsRequired) {
            const phoneCheck = await isUserPhoneVerified(session.userId, ownerUser?.phone)
            if (!phoneCheck.verified) {
                return { error: 'Mobile number SMS verification is required. Please verify your mobile number in Profile Settings first.' }
            }
        }
        let savedPlanKey: string | null = null
        if (planRow?.value) {
            try {
                savedPlanKey = JSON.parse(planRow.value)?.planType || null
            } catch {
                savedPlanKey = null
            }
        }
        const resolvedEditPlan = resolveSellerPlanLimits(ownerUser?.role || session.role, savedPlanKey)
        editPlanKey = resolvedEditPlan.planKey
        allowedPhotosPerAd = resolvedEditPlan.maxPhotosPerAd
    }

    const title = (formData.get('title') as string)?.trim() || ''
    if (!title) {
        return { error: 'Please enter an Ad Title.' }
    }

    let category = (formData.get('category') as string)?.trim() || ''
    const customCategory = (formData.get('customCategory') as string)?.trim()
    if (category === 'Other' && customCategory) {
        category = customCategory
    }
    if (!category) {
        return { error: 'Please select an Ad Category.' }
    }

    // Resilient price parsing
    const rawPrice = formData.get('price') as string | null
    const isFree = formData.get('isFreeAd') === 'true' || rawPrice === '0'
    let price = 0
    if (!isFree && rawPrice !== null && rawPrice.trim() !== '') {
        const parsed = parseFloat(rawPrice.replace(/[^0-9.]/g, ''))
        price = !isNaN(parsed) && parsed >= 0 ? parsed : 0
    }

    let rawDescription = (formData.get('description') as string)?.trim() || ''
    // Extract category-specific specs
    const specs: Record<string, string> = {}
    for (const [key, value] of formData.entries()) {
        if (key.startsWith('spec_') && typeof value === 'string' && value.trim().length > 0) {
            specs[key.replace('spec_', '')] = value.trim()
        }
    }
    let description = formatDescriptionWithSpecs(rawDescription, specs)?.trim() || ''
    
    let state = (formData.get('state') as string)?.trim() || ''
    const customState = (formData.get('customState') as string)?.trim()
    if (state === 'Other' && customState) state = customState

    let district = (formData.get('district') as string)?.trim() || ''
    const customDistrict = (formData.get('customDistrict') as string)?.trim()
    if (district === 'Other' && customDistrict) district = customDistrict

    let city = (formData.get('city') as string)?.trim() || ''
    const customCity = (formData.get('customCity') as string)?.trim()
    if (city === 'Other' && customCity) city = customCity

    let locality = (formData.get('locality') as string)?.trim() || ''
    const customLocality = (formData.get('customLocality') as string)?.trim()
    if (locality === 'Other' && customLocality) locality = customLocality

    const effectiveState = (state || customState || '').trim()
    if (!effectiveState || effectiveState.toLowerCase() === 'all india') {
        return { error: 'Please select or auto-detect your State / Union Territory.' }
    }
    const effectiveCity = (city || customCity || '').trim()
    if (!effectiveCity || effectiveCity.toLowerCase() === 'all india') {
        return { error: 'Please enter or auto-detect your City / Town.' }
    }
    const effectiveLocality = (locality || customLocality || '').trim()
    if (!effectiveLocality || effectiveLocality.length < 2) {
        return { error: 'Please enter or auto-detect your Area / Locality / Full Address.' }
    }
    const effectiveDistrict = district || customDistrict || ''

    const rawLocSegments = [effectiveLocality, effectiveCity, effectiveDistrict, effectiveState]
    const dedupedLocParts: string[] = []
    for (const seg of rawLocSegments) {
        const trimmed = (seg || '').trim()
        if (!trimmed) continue
        const lower = trimmed.toLowerCase()
        if (!dedupedLocParts.some(ex => ex.toLowerCase() === lower || ex.toLowerCase().includes(lower))) {
            dedupedLocParts.push(trimmed)
        }
    }
    const location =
        dedupedLocParts.length > 0
            ? dedupedLocParts.join(', ')
            : (formData.get('location') as string || 'India')

    const rawImages = formData.get('images') as string
    const imageUrl = formData.get('imageUrl') as string
    let parsedImages = getRealAdImages(rawImages)
    if (parsedImages.length === 0 && imageUrl) {
        parsedImages = getRealAdImages([imageUrl])
    }
    if (parsedImages.length > allowedPhotosPerAd) {
        parsedImages = parsedImages.slice(0, allowedPhotosPerAd)
    }
    const hasRealEditedImage = parsedImages.length > 0

    if (isParasiteSeoOrFakeAdSpam(title, rawDescription)) {
        return {
            error: '🚫 Non-Approved Content: SEO guest-post blog articles, medical/YMYL essays, government-portal impersonation, unreleased product bait, and phone-number-only titles are not permitted on NegoBid.',
        }
    }

    const isStaffEarlyEdit = session.role === 'ADMIN' || session.role === 'MODERATOR'
    let editThinDescNeedsManualReview = false
    if (rawDescription.length < 25) {
        const aiEditExpansion = await expandThinAdDescriptionWithAI({
            title,
            category,
            subcategory: specs['Subcategory'] || customCategory || '',
            price,
            city: effectiveCity,
            state: effectiveState,
            locality: effectiveLocality,
            specs,
            imageUrl: parsedImages[0] || null,
            existingText: rawDescription,
            stripContactForFreeUser: !isStaffEarlyEdit && editPlanKey === 'FREE',
        })
        if (aiEditExpansion.ok && aiEditExpansion.description && aiEditExpansion.description.length >= 25) {
            rawDescription = aiEditExpansion.description
        } else {
            editThinDescNeedsManualReview = true
        }
    }
    description = formatDescriptionWithSpecs(rawDescription, specs)?.trim() || rawDescription || title

    const qualityResult = validateListingQuality({
        title,
        rawDescription,
        category,
        price,
        isFree: isFree || price === 0,
        images: parsedImages,
        allowMissingImage: true,
    })
    if (!qualityResult.valid) {
        return { error: qualityResult.error || 'Please review your listing details and try again.' }
    }

    const safetyCheck = evaluateListingSafety(
        title,
        description,
        `${effectiveLocality || ''} ${customCategory || ''}`
    )
    if (safetyCheck.recommendation === 'AUTO_REJECT') {
        return {
            error: `Listing blocked by safety & prohibited content policy: ${safetyCheck.matchedPatterns[0] || 'Violates community guidelines'}`,
        }
    }

    const finalImagesJson = JSON.stringify(
        hasRealEditedImage ? parsedImages : [DEFAULT_AD_PLACEHOLDER]
    )

    const isStaff = session.role === 'ADMIN' || session.role === 'MODERATOR'
    let finalUpdateStatusForRedirect = 'PENDING'

    try {
        const ad = await prisma.ad.findUnique({
            where: { id },
            select: { id: true, userId: true, slug: true, status: true, isFeatured: true }
        })
        if (!ad || (ad.userId !== session.userId && !isStaff)) {
            return { error: 'Not authorized to edit this ad' }
        }

        // Check if seller purchased a ₹99 Post Boost credit while editing this ad
        let shouldApplyEditBoost = false
        const editBoostKey = `user_post_boost_credit_${session.userId}`
        const editBoostRow = await prisma.systemSetting
            .findUnique({ where: { key: editBoostKey } })
            .catch(() => null)
        if (editBoostRow?.value) {
            try {
                if (JSON.parse(editBoostRow.value)?.available) {
                    shouldApplyEditBoost = true
                }
            } catch {
                shouldApplyEditBoost = false
            }
        }

        if (!isStaff && editPlanKey === 'FREE' && !ad.isFeatured && !shouldApplyEditBoost) {
            const editContactCheck = detectPhoneOrUrlInAd({
                title,
                description: rawDescription,
                locality: effectiveLocality,
                customCategory,
            })
            if (editContactCheck.hasUrl) {
                return {
                    error: 'External website link / URL detected: Phone numbers & email IDs are allowed for free, but please remove external web links to save for free, or pay ₹99 to display website links on your ad.',
                }
            }
        }

        // Fast save strategy: save immediately and run AI re-approval + emails asynchronously via after()
        const previousStatus = ad.status
        const emailOk = isStaff || editIsUserEmailVerified
        const shouldRunEditBackgroundAi =
            !isStaff && !editThinDescNeedsManualReview && editIsAiAutoApprove && hasRealEditedImage

        let updateStatus: string = ad.status
        if (!hasRealEditedImage) {
            updateStatus = 'UNPUBLISHED'
        } else if (!isStaff) {
            if (
                !editThinDescNeedsManualReview &&
                !shouldRunEditBackgroundAi &&
                editIsBlanketAutoApprove &&
                emailOk &&
                safetyCheck.recommendation !== 'FLAG_FOR_REVIEW'
            ) {
                updateStatus = 'ACTIVE'
            } else {
                updateStatus = 'PENDING'
            }
        } else if (ad.status === 'PENDING') {
            updateStatus = 'ACTIVE'
        }
        finalUpdateStatusForRedirect = updateStatus

        await prisma.ad.update({
            where: { id },
            data: {
                title,
                description,
                price,
                category,
                customCategory: customCategory || null,
                state: effectiveState,
                customState: customState || null,
                district: effectiveDistrict || null,
                customDistrict: customDistrict || null,
                city: effectiveCity || null,
                customCity: customCity || null,
                locality: effectiveLocality || null,
                customLocality: customLocality || null,
                location,
                images: finalImagesJson,
                status: updateStatus,
                ...(shouldApplyEditBoost ? { isFeatured: true } : {}),
            },
        })

        if (shouldApplyEditBoost) {
            await prisma.systemSetting.deleteMany({ where: { key: editBoostKey } }).catch(() => null)
        }

        // Clear any previous rejection banner once the seller saves updated details
        await clearAdRejectionReason(id)
        // Only clear published-email lock if the ad was NOT already ACTIVE (prevents sending a 2nd "Your ad is live!" email when editing a live ad)
        if (updateStatus !== 'ACTIVE' && previousStatus !== 'ACTIVE') {
            await clearPublishedAdMailLock(id)
        }

        // Save ad-specific privacy controls if present in form and user has unlocked privacy
        if (formData.has('privacyControlsPresent')) {
            const privacyUnlocked =
                isStaff || (await hasUserUnlockedPrivacy(ad.userId, session.role))
            const rawPhoneMode = (formData.get('privacyPhoneMode') as string)?.trim()
            const privacyPhoneMode: AdPhonePrivacyMode =
                privacyUnlocked && (rawPhoneMode === 'SHOW' || rawPhoneMode === 'HIDE' || rawPhoneMode === 'INHERIT')
                    ? rawPhoneMode
                    : 'INHERIT'

            await saveAdPrivacySettings(id, {
                hideAddress: false,
                phoneMode: privacyPhoneMode,
                hideName: false,
                hideSellerProfile: false,
                customDisplayName: '',
                baseState: '',
                baseCity: '',
            }).catch(() => null)
        }

        const adSlugOrId = ad.slug || ad.id

        after(async () => {
            try {
                if (updateStatus === 'UNPUBLISHED') {
                    return
                }
                if (updateStatus === 'ACTIVE') {
                    pingSearchEngines([`/ads/${adSlugOrId}`], { forceProduction: true })
                    if (previousStatus !== 'ACTIVE') {
                        await notifyUserAdPublished(id)
                    }
                    return
                }

                if (shouldRunEditBackgroundAi) {
                    const editRealPhotoCount = parsedImages.filter(
                        u => u && u !== DEFAULT_AD_PLACEHOLDER
                    ).length
                    const editAiResult = await moderateAdWithAI({
                        title,
                        description: rawDescription || description,
                        category,
                        price,
                        location,
                        imageCount: editRealPhotoCount,
                    })
                    await saveAdAiReviewNote(id, editAiResult).catch(() => null)

                    if (
                        editAiResult.decision === 'APPROVE' &&
                        editRealPhotoCount > 0 &&
                        emailOk &&
                        safetyCheck.recommendation !== 'FLAG_FOR_REVIEW'
                    ) {
                        const editActivated = await prisma.ad.updateMany({
                            where: { id, status: 'PENDING' },
                            data: { status: 'ACTIVE' },
                        })
                        if (editActivated.count === 0) return
                        await clearPendingApprovalMailLock(id)
                        recordAnalyticsEvent('ad_approval').catch(() => {})
                        await delByPattern('home:*')
                        await invalidateLiveAdminCaches()
                        invalidateSitemapCache()
                        const editCatSlug = slugify(category, { lower: true, strict: true })
                        const editStateSlug = effectiveState ? slugify(effectiveState, { lower: true, strict: true }) : ''
                        revalidatePath('/')
                        revalidatePath('/ads')
                        revalidatePath(`/ads/${adSlugOrId}`)
                        if (editCatSlug) revalidatePath(`/ads/category/${editCatSlug}`)
                        if (editStateSlug) revalidatePath(`/ads/state/${editStateSlug}`)
                        revalidatePath('/sitemap.xml')
                        revalidatePath('/sitemap-index.xml')
                        revalidatePath('/rss.xml')
                        pingSearchEngines(
                            [
                                `/ads/${adSlugOrId}`,
                                editCatSlug ? `/ads/category/${editCatSlug}` : '',
                                editStateSlug ? `/ads/state/${editStateSlug}` : '',
                                editCatSlug && editStateSlug ? `/ads/category/${editCatSlug}/state/${editStateSlug}` : '',
                                '/',
                            ].filter(Boolean),
                            { forceProduction: true }
                        )
                        await notifyUserAdPublished(id)
                        return
                    }

                    if (editAiResult.decision === 'REJECT') {
                        const editFeedback = buildAiRejectionFeedback(editAiResult)
                        const editRejected = await prisma.ad.updateMany({
                            where: { id, status: 'PENDING' },
                            data: { status: 'REJECTED' },
                        })
                        if (editRejected.count === 0) return
                        await clearPendingApprovalMailLock(id)
                        await clearPublishedAdMailLock(id)
                        recordAnalyticsEvent('ad_rejection').catch(() => {})
                        await Promise.all([
                            notifyUserAdRejected({
                                adId: id,
                                reasonLabel: editFeedback.label,
                                reasonMessage: editFeedback.message,
                                isAiAutoRejected: true,
                                howToFixSteps: editFeedback.howToFixSteps,
                            }),
                            saveAdRejectionReason(
                                id,
                                {
                                    code: editFeedback.code,
                                    label: editFeedback.label,
                                    message: editFeedback.message,
                                },
                                'AI Moderator'
                            ),
                            recordAdminAuditLog({
                                actorId: 'AI_MODERATOR',
                                actorName: `AI Moderator (${(editAiResult.providerUsed || 'ai').toUpperCase()})`,
                                actorRole: 'SYSTEM',
                                action: 'AI_AD_AUTO_REJECTED',
                                targetType: 'AD',
                                targetId: id,
                                details: `AI auto-rejected edited ad "${title}" (${category}): ${editAiResult.reason}`,
                            }).catch(() => null),
                            invalidateLiveAdminCaches(),
                        ])
                        return
                    }

                    await notifyAdminPendingApproval({
                        adId: id,
                        trigger: 'EDITED_AD',
                        reviewNote: `AI Moderation (${editAiResult.decision}): ${editAiResult.reason}`,
                    })
                    return
                }

                if (updateStatus === 'PENDING') {
                    const editPendingNote =
                        safetyCheck.recommendation === 'FLAG_FOR_REVIEW'
                            ? `Flagged for manual review: ${safetyCheck.matchedPatterns.join(', ') || 'Matched review rule'}`
                            : 'Seller updated listing details; awaiting moderator/admin re-approval.'

                    await notifyAdminPendingApproval({
                        adId: id,
                        trigger: 'EDITED_AD',
                        reviewNote: editPendingNote,
                    })
                }
            } catch (bgErr) {
                console.error('[UPDATE_AD_AFTER_ERROR]', bgErr)
            }
        })

        revalidatePath(`/ads/${ad.slug || ad.id}`)
    } catch (err) {
        console.error('Update ad error:', err)
        return { error: 'Failed to update ad' }
    }

    await delByPattern('home:*')
    await invalidateLiveAdminCaches()
    revalidatePath('/')
    revalidatePath('/dashboard/user/ads')
    revalidatePath('/dashboard/moderator')
    revalidatePath('/dashboard/admin')
    revalidatePath('/dashboard/admin/images')
    revalidatePath('/ads')
    if (isStaff) {
        redirect('/dashboard/moderator?tab=all&success=Listing+updated+successfully')
    }
    const editPopupKind =
        finalUpdateStatusForRedirect === 'ACTIVE'
            ? 'updated_live'
            : finalUpdateStatusForRedirect === 'UNPUBLISHED'
              ? 'unpublished_no_image'
              : 'updated_review'
    redirect(`/dashboard/user/ads?popup=${editPopupKind}&adTitle=${encodeURIComponent(title)}`)
}

export async function deleteAd(id: string): Promise<void> {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    let limitRedirectUrl: string | null = null

    try {
        const ad = await prisma.ad.findUnique({ where: { id } })
        if (!ad) {
            throw new Error('Ad not found')
        }

        if (ad.userId !== session.userId && session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
            throw new Error('Not authorized to delete this ad')
        }

        // Daily limit check for moderators
        if (session.role === 'MODERATOR') {
            const limitSetting = await prisma.systemSetting.findUnique({
                where: { key: 'moderator_delete_limit' }
            })
            const limit = limitSetting ? parseInt(limitSetting.value) : 5 // Default limit 5
            
            const startOfToday = new Date()
            startOfToday.setHours(0, 0, 0, 0)
            const endOfToday = new Date()
            endOfToday.setHours(23, 59, 59, 999)

            const count = await prisma.moderatorAction.count({
                where: {
                    moderatorId: session.userId,
                    actionType: 'DELETED',
                    createdAt: {
                        gte: startOfToday,
                        lte: endOfToday
                    }
                }
            })

            if (count >= limit) {
                limitRedirectUrl = `/dashboard/moderator?error=${encodeURIComponent(`Daily delete limit of ${limit} listings reached!`)}`
            }
        }

        if (!limitRedirectUrl) {
            // SOFT DELETE: Move to Trash for 30 days
            await prisma.ad.update({
                where: { id },
                data: {
                    status: 'TRASHED',
                    deletedAt: new Date(),
                    deletedByRole: session.role
                }
            })

            // Log moderator action
            if (session.role === 'MODERATOR') {
                await prisma.moderatorAction.create({
                    data: {
                        moderatorId: session.userId,
                        actionType: 'DELETED',
                        adId: id,
                        adTitle: ad.title
                    }
                })
            }

            const adPath = `/ads/${ad.slug || ad.id}`
            pingSearchEngines([adPath], { forceProduction: true })

            await delByPattern('home:*')
            await invalidateLiveAdminCaches()

            revalidatePath('/')
            revalidatePath('/dashboard/user/ads')
            revalidatePath('/dashboard/user/trash')
            revalidatePath('/dashboard/admin/trash')
            revalidatePath('/dashboard/admin')
            revalidatePath('/dashboard/moderator')
            revalidatePath('/ads')
        }
    } catch (err) {
        console.error('Failed to delete ad', err)
        throw err
    }

    if (limitRedirectUrl) {
        redirect(limitRedirectUrl)
    }

    if (session.role === 'MODERATOR') {
        redirect('/dashboard/moderator?success=Listing moved to Trash')
    } else if (session.role === 'ADMIN') {
        redirect('/dashboard/admin/trash?success=Listing moved to Trash')
    } else {
        redirect('/dashboard/user/trash?success=Listing moved to Trash')
    }
}

export async function restoreAd(id: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    let restoreRedirectUrl: string | null = null

    try {
        const [ad, user, planRow, emailPolicyRow] = await Promise.all([
            prisma.ad.findUnique({ where: { id } }),
            prisma.user.findUnique({
                where: { id: session.userId },
                select: { role: true, emailVerified: true },
            }),
            prisma.systemSetting.findUnique({ where: { key: `user_plan_${session.userId}` } }).catch(() => null),
            prisma.systemSetting.findUnique({ where: { key: 'require_email_verification_for_ads' } }).catch(() => null),
        ])
        if (!ad) throw new Error('Ad not found')

        const isStaff = session.role === 'ADMIN' || session.role === 'MODERATOR'
        if (ad.userId !== session.userId && !isStaff) {
            throw new Error('Not authorized to restore this ad')
        }

        const hasRealPhoto = adHasRealImage(ad.images)
        let targetRestoreStatus: 'ACTIVE' | 'PENDING' | 'UNPUBLISHED' =
            !hasRealPhoto ? 'UNPUBLISHED' : isStaff ? 'ACTIVE' : 'UNPUBLISHED'
        if (!hasRealPhoto) {
            restoreRedirectUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                `Restored "${ad.title}" as Unpublished because it does not have any uploaded photo. Please edit the ad and upload at least 1 photo before publishing.`
            )}`
        } else if (!isStaff) {
            const mustVerifyEmail = emailPolicyRow?.value === 'true'
            if (mustVerifyEmail && !user?.emailVerified) {
                targetRestoreStatus = 'UNPUBLISHED'
                restoreRedirectUrl = `/dashboard/user/ads?popup=email_unverified&error=${encodeURIComponent(
                    `"${ad.title}" was restored as Unpublished because your email address is not verified yet. Please verify your email before publishing live.`
                )}`
            } else {
                let savedPlanKey: string | null = null
                if (planRow?.value) {
                    try {
                        savedPlanKey = JSON.parse(planRow.value)?.planType || null
                    } catch {
                        savedPlanKey = null
                    }
                }
                const limits = resolveSellerPlanLimits(user?.role || session.role, savedPlanKey)
                const liveCount = await prisma.ad.count({
                    where: {
                        userId: session.userId,
                        status: { in: ['ACTIVE', 'PENDING'] },
                        deletedAt: null,
                        id: { not: id },
                    },
                })
                if (liveCount >= limits.maxActiveAds) {
                    targetRestoreStatus = 'UNPUBLISHED'
                    restoreRedirectUrl = `/dashboard/user/ads?error=${encodeURIComponent(
                        `Restored "${ad.title}" as Unpublished because you already have ${liveCount}/${limits.maxActiveAds} live posts.`
                    )}`
                } else {
                    targetRestoreStatus = 'PENDING'
                }
            }
        }

        await prisma.ad.update({
            where: { id },
            data: {
                status: targetRestoreStatus,
                deletedAt: null,
                deletedByRole: null,
            },
        })

        await delByPattern('home:*')
        await invalidateLiveAdminCaches()

        revalidatePath('/dashboard/user/ads')
        revalidatePath('/dashboard/user/trash')
        revalidatePath('/dashboard/admin/trash')
        revalidatePath('/dashboard/admin')
        revalidatePath('/ads')
        revalidatePath(`/ads/${id}`)
    } catch (err) {
        console.error('Failed to restore ad', err)
    }

    if (restoreRedirectUrl) {
        redirect(restoreRedirectUrl)
    }
}

export async function permanentDeleteAd(id: string) {
    const session = await getSession()
    if (!session || session.role !== 'ADMIN') throw new Error('Unauthorized')

    try {
        await prisma.report.deleteMany({ where: { adId: id } })
        await prisma.favorite.deleteMany({ where: { adId: id } })
        await prisma.systemSetting.deleteMany({ where: { key: `ai_mod_${id}` } }).catch(() => {})
        await prisma.ad.delete({ where: { id } })

        await delByPattern('home:*')
        await invalidateLiveAdminCaches()

        revalidatePath('/dashboard/admin/trash')
        revalidatePath('/dashboard/admin')
    } catch (err) {
        console.error('Failed to permanently delete ad', err)
    }
}

export async function markAsSold(id: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    try {
        const ad = await prisma.ad.findUnique({ where: { id } })
        if (!ad || ad.userId !== session.userId) throw new Error('Unauthorized')

        await prisma.ad.update({
            where: { id },
            data: { status: 'SOLD' }
        })
        await delByPattern('home:*')
        await invalidateLiveAdminCaches()
        revalidatePath('/')
        revalidatePath('/dashboard/user/ads')
        revalidatePath('/dashboard/user')
        revalidatePath('/ads')
        revalidatePath(`/ads/${ad.slug || ad.id}`)
    } catch (err) {
        console.error('Failed to mark as sold', err)
    }
}

export async function toggleAdFeature(id: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    try {
        const ad = await prisma.ad.findUnique({ where: { id } })
        if (!ad) throw new Error('Ad not found')
        
        // Only owner, admin, or moderator can boost/feature an ad
        if (ad.userId !== session.userId && session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
            throw new Error('Unauthorized')
        }

        const newFeaturedState = !ad.isFeatured

        // Free (standard USER) sellers must purchase a boost via Razorpay; only premium/staff can toggle it on for free
        if (newFeaturedState && session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
            const owner = await prisma.user.findUnique({
                where: { id: session.userId },
                select: { role: true },
            })
            if (!owner || owner.role === 'USER') {
                throw new Error('Featured boost requires payment for free accounts')
            }
        }

        await prisma.ad.update({
            where: { id },
            data: { isFeatured: newFeaturedState }
        })
        if (newFeaturedState) {
            recordAnalyticsEvent('featured_ad_purchase').catch(() => {})
        }
        
        await delByPattern('home:*')
        await invalidateLiveAdminCaches()
        revalidatePath('/dashboard/user/ads')
        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/')
        revalidatePath('/ads')
        revalidatePath(`/ads/${ad.slug || ad.id}`)
    } catch (err) {
        console.error('Failed to toggle feature state', err)
    }
}

export async function setAdStatusByStaff(
    adId: string,
    newStatus: 'ACTIVE' | 'UNPUBLISHED' | 'PENDING' | 'REJECTED' | 'SOLD' | 'EXPIRED' | 'TRASHED',
    formDataOrRejection?: FormData | AdRejectionInput | null
) {
    const rejectionInput: AdRejectionInput | null =
        formDataOrRejection && !(formDataOrRejection instanceof FormData)
            ? formDataOrRejection
            : formDataOrRejection instanceof FormData
            ? {
                  code: (formDataOrRejection.get('reasonCode') as string) || null,
                  label: (formDataOrRejection.get('reasonLabel') as string) || null,
                  message: (formDataOrRejection.get('reasonMessage') as string) || null,
              }
            : null
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        throw new Error('Unauthorized')
    }

    let limitRedirectUrl: string | null = null

    try {
        const ad = await prisma.ad.findUnique({ where: { id: adId } })
        if (!ad) return

        if (newStatus === 'TRASHED' && session.role === 'MODERATOR') {
            const limitSetting = await prisma.systemSetting.findUnique({
                where: { key: 'moderator_delete_limit' }
            })
            const limit = limitSetting ? parseInt(limitSetting.value) : 5
            const startOfToday = new Date()
            startOfToday.setHours(0, 0, 0, 0)
            const endOfToday = new Date()
            endOfToday.setHours(23, 59, 59, 999)

            const count = await prisma.moderatorAction.count({
                where: {
                    moderatorId: session.userId,
                    actionType: 'DELETED',
                    createdAt: { gte: startOfToday, lte: endOfToday }
                }
            })

            if (count >= limit) {
                limitRedirectUrl = `/dashboard/moderator?tab=all&error=${encodeURIComponent(`Daily delete limit of ${limit} listings reached!`)}`
            }
        }

        if (!limitRedirectUrl && newStatus === 'ACTIVE' && !adHasRealImage(ad.images)) {
            limitRedirectUrl = `/dashboard/moderator?tab=all&error=${encodeURIComponent(
                `Cannot publish "${ad.title}" without an image. Please upload or generate at least 1 photo first.`
            )}`
        }

        if (!limitRedirectUrl) {
            await prisma.ad.update({
                where: { id: adId },
                data: {
                    status: newStatus,
                    ...(newStatus === 'ACTIVE' ? { updatedAt: new Date() } : {}),
                    deletedAt: newStatus === 'TRASHED' ? new Date() : null,
                    deletedByRole: newStatus === 'TRASHED' ? session.role : null,
                }
            })

            if (newStatus !== 'PENDING') {
                await clearPendingApprovalMailLock(adId)
            }
            if (newStatus !== 'ACTIVE') {
                await clearPublishedAdMailLock(adId)
            }

            let savedRejectMeta: { label: string; message: string } | null = null
            if (newStatus === 'REJECTED') {
                const stored = await saveAdRejectionReason(
                    adId,
                    rejectionInput,
                    session.name || session.role
                )
                savedRejectMeta = { label: stored.label, message: stored.message }
            } else if (newStatus === 'ACTIVE') {
                await clearAdRejectionReason(adId)
            }

            await recordAdminAuditLog({
                actorId: session.userId,
                actorName: session.name,
                actorRole: session.role,
                action: `AD_STATUS_${newStatus}`,
                targetType: 'AD',
                targetId: adId,
                details:
                    newStatus === 'REJECTED' && savedRejectMeta
                        ? `Rejected advertisement "${ad.title}" — Reason: ${savedRejectMeta.label}`
                        : `Changed advertisement "${ad.title}" status from ${ad.status} to ${newStatus}`,
            })

            if (session.role === 'MODERATOR') {
                if (newStatus === 'ACTIVE') {
                    await prisma.moderatorAction.create({
                        data: {
                            moderatorId: session.userId,
                            actionType: 'APPROVED',
                            adId,
                            adTitle: ad.title
                        }
                    })
                } else if (newStatus === 'REJECTED') {
                    await prisma.moderatorAction.create({
                        data: {
                            moderatorId: session.userId,
                            actionType: 'REJECTED',
                            adId,
                            adTitle: ad.title
                        }
                    })
                } else if (newStatus === 'TRASHED') {
                    await prisma.moderatorAction.create({
                        data: {
                            moderatorId: session.userId,
                            actionType: 'DELETED',
                            adId,
                            adTitle: ad.title
                        }
                    })
                }
            }

            if (newStatus === 'ACTIVE') {
                pingSearchEngines([`/ads/${ad.slug || ad.id}`], { forceProduction: true })
                recordAnalyticsEvent('ad_approval').catch(() => {})
                if (ad.status !== 'ACTIVE') {
                    after(async () => {
                        await notifyUserAdPublished(adId)
                    })
                }
            } else if (newStatus === 'REJECTED') {
                recordAnalyticsEvent('ad_rejection').catch(() => {})
                if (savedRejectMeta) {
                    const { label, message } = savedRejectMeta
                    after(async () => {
                        await notifyUserAdRejected({
                            adId,
                            reasonLabel: label,
                            reasonMessage: message,
                        })
                    })
                }
            }

            await delByPattern('home:*')
            await invalidateLiveAdminCaches()
            invalidateSitemapCache()
            revalidatePath('/')
            revalidatePath('/sitemap.xml')
            revalidatePath('/sitemap-index.xml')
            revalidatePath('/ads')
            revalidatePath(`/ads/${ad.slug || ad.id}`)
            revalidatePath('/dashboard/moderator')
            revalidatePath('/dashboard/admin')
            revalidatePath('/dashboard/admin/trash')
            revalidatePath('/dashboard/user/ads')
        }
    } catch (err) {
        console.error('Failed to change ad status by staff:', err)
    }

    if (limitRedirectUrl) {
        redirect(limitRedirectUrl)
    }
}

export async function dismissReports(adId: string) {
    const session = await getSession()
    if (!session || (session.role !== 'ADMIN' && session.role !== 'MODERATOR')) {
        throw new Error('Unauthorized')
    }

    try {
        await prisma.report.deleteMany({ where: { adId } })
        revalidatePath('/dashboard/moderator')
    } catch (err) {
        console.error('Failed to dismiss reports', err)
    }
}

export async function renewAd(id: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    let quotaErrorUrl: string | null = null

    try {
        const ad = await prisma.ad.findUnique({
            where: { id },
            select: {
                id: true,
                userId: true,
                slug: true,
                status: true,
                title: true,
                description: true,
                category: true,
                price: true,
                location: true,
                locality: true,
                customCategory: true,
                isFeatured: true,
                images: true,
            },
        })
        if (!ad) throw new Error('Ad not found')

        const isStaff = session.role === 'ADMIN' || session.role === 'MODERATOR'
        if (ad.userId !== session.userId && !isStaff) {
            throw new Error('Not authorized to renew this ad')
        }

        if (!adHasRealImage(ad.images)) {
            quotaErrorUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                `Photo upload is mandatory: "${ad.title}" cannot be published without an image. Please click Edit and upload at least 1 real photo first.`
            )}`
        }

        // Enforce verification, ban, safety, phone/URL rule, and plan limits (4 live posts & 2 posts in 30 days on Free) before renewing
        let renewOwnerEmailVerified = isStaff
        if (!quotaErrorUrl && !isStaff) {
            const [owner, banRow, planRow, policyRows] = await Promise.all([
                prisma.user.findUnique({
                    where: { id: session.userId },
                    select: { role: true, emailVerified: true, phone: true },
                }),
                prisma.systemSetting
                    .findUnique({ where: { key: `user_banned_${session.userId}` }, select: { value: true } })
                    .catch(() => null),
                prisma.systemSetting
                    .findUnique({ where: { key: `user_plan_${session.userId}` } })
                    .catch(() => null),
                prisma.systemSetting
                    .findMany({
                        where: {
                            key: { in: ['require_email_verification_for_ads', 'sms_verification_enabled'] },
                        },
                    })
                    .catch(() => []),
            ])

            renewOwnerEmailVerified = Boolean(owner?.emailVerified)
            const pMap = new Map(policyRows.map(r => [r.key, r.value]))
            const mustVerifyEmail = pMap.get('require_email_verification_for_ads') === 'true'
            const mustVerifySms = pMap.get('sms_verification_enabled') === 'true'

            if (banRow?.value) {
                quotaErrorUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                    'Your account is currently suspended and cannot publish or renew listings.'
                )}`
            } else if (mustVerifyEmail && !renewOwnerEmailVerified) {
                quotaErrorUrl = `/dashboard/user/ads?popup=email_unverified&error=${encodeURIComponent(
                    'Email Verification Required: Please verify your email address first before publishing or renewing your listing.'
                )}`
            } else if (mustVerifySms) {
                const phoneCheck = await isUserPhoneVerified(session.userId, owner?.phone)
                if (!phoneCheck.verified) {
                    quotaErrorUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                        'Mobile SMS OTP verification is required before publishing or renewing listings.'
                    )}`
                }
            }

            if (!quotaErrorUrl && ad.status !== 'ACTIVE' && ad.status !== 'PENDING') {
                let savedPlanKey: string | null = null
                if (planRow?.value) {
                    try {
                        savedPlanKey = JSON.parse(planRow.value)?.planType || null
                    } catch {
                        savedPlanKey = null
                    }
                }
                const limits = resolveSellerPlanLimits(owner?.role || session.role, savedPlanKey)
                if (limits.planKey === 'FREE' && !ad.isFeatured) {
                    const renewContactCheck = detectPhoneOrUrlInAd({
                        title: ad.title,
                        description: cleanDescriptionWithoutSpecs(ad.description || ''),
                        locality: ad.locality || '',
                        customCategory: ad.customCategory || '',
                    })
                    if (renewContactCheck.detected) {
                        quotaErrorUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                            `Mobile number or URL detected in "${ad.title}": Please click Edit to remove the phone number/link, or Boost for ₹99 to display them publicly.`
                        )}`
                    }
                }
                const [posted30dCount, totalActive] = await Promise.all([
                    prisma.ad.count({
                        where: {
                            userId: session.userId,
                            status: { notIn: ['DRAFT', 'REJECTED'] },
                            createdAt: { gte: getCurrentMonthStartDate() },
                            id: { not: id },
                        },
                    }),
                    prisma.ad.count({
                        where: {
                            userId: session.userId,
                            status: { in: ['ACTIVE', 'PENDING'] },
                            deletedAt: null,
                            id: { not: id },
                        },
                    }),
                ])
                if (!quotaErrorUrl && totalActive >= limits.maxActiveAds) {
                    quotaErrorUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                        `Live Posts Limit Reached (${totalActive}/${limits.maxActiveAds} live posts allowed on ${limits.planLabel}): Unpublish or delete an active post first, or upgrade from ₹149/mo.`
                    )}`
                } else if (posted30dCount >= limits.monthlyPostLimit) {
                    quotaErrorUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                        `30-Day Limit Reached (${posted30dCount}/${limits.monthlyPostLimit} posts in 30 days on ${limits.planLabel}): Upgrade from ₹149/mo to post or renew more ads.`
                    )}`
                }
            }
        }

        if (!quotaErrorUrl) {
            let targetStatus: string = 'ACTIVE'
            if (!isStaff && (ad.status === 'REJECTED' || !renewOwnerEmailVerified)) {
                targetStatus = 'PENDING'
            }

            await prisma.ad.update({
                where: { id },
                data: {
                    status: targetStatus,
                    updatedAt: new Date(),
                    deletedAt: null,
                    deletedByRole: null,
                }
            })

            await clearAdRejectionReason(id)

            if (targetStatus === 'ACTIVE') {
                pingSearchEngines([`/ads/${ad.slug || ad.id}`], { forceProduction: true })
                if (ad.status !== 'ACTIVE') {
                    after(async () => {
                        await notifyUserAdPublished(id)
                    })
                }
            } else if (targetStatus === 'PENDING') {
                after(async () => {
                    try {
                        const aiSetting = await prisma.systemSetting
                            .findUnique({ where: { key: 'ai_auto_approve_enabled' } })
                            .catch(() => null)

                        if (aiSetting?.value === 'true') {
                            let photoCnt = 0
                            try {
                                const imgs = JSON.parse(ad.images || '[]')
                                if (Array.isArray(imgs)) {
                                    photoCnt = imgs.filter(
                                        (u: any) => typeof u === 'string' && u && u !== DEFAULT_AD_PLACEHOLDER
                                    ).length
                                }
                            } catch {
                                // ignore
                            }
                            const renewAi = await moderateAdWithAI({
                                title: ad.title,
                                description: ad.description || '',
                                category: ad.category,
                                price: ad.price,
                                location: ad.location || 'India',
                                imageCount: photoCnt,
                            })
                            await saveAdAiReviewNote(id, renewAi).catch(() => null)

                            if (renewAi.decision === 'APPROVE' && (isStaff || renewOwnerEmailVerified)) {
                                const renewActivated = await prisma.ad.updateMany({
                                    where: { id, status: 'PENDING' },
                                    data: { status: 'ACTIVE' },
                                })
                                if (renewActivated.count === 0) return
                                await clearPendingApprovalMailLock(id)
                                recordAnalyticsEvent('ad_approval').catch(() => {})
                                await delByPattern('home:*')
                                await invalidateLiveAdminCaches()
                                invalidateSitemapCache()
                                revalidatePath('/')
                                revalidatePath('/ads')
                                revalidatePath(`/ads/${ad.slug || ad.id}`)
                                revalidatePath('/sitemap.xml')
                                revalidatePath('/rss.xml')
                                pingSearchEngines([`/ads/${ad.slug || ad.id}`, '/'], { forceProduction: true })
                                await notifyUserAdPublished(id)
                                return
                            }

                            if (renewAi.decision === 'REJECT') {
                                const renewFeedback = buildAiRejectionFeedback(renewAi)
                                await prisma.ad.update({
                                    where: { id },
                                    data: { status: 'REJECTED' },
                                })
                                recordAnalyticsEvent('ad_rejection').catch(() => {})
                                await Promise.all([
                                    notifyUserAdRejected({
                                        adId: id,
                                        reasonLabel: renewFeedback.label,
                                        reasonMessage: renewFeedback.message,
                                        isAiAutoRejected: true,
                                        howToFixSteps: renewFeedback.howToFixSteps,
                                    }),
                                    saveAdRejectionReason(
                                        id,
                                        {
                                            code: renewFeedback.code,
                                            label: renewFeedback.label,
                                            message: renewFeedback.message,
                                        },
                                        'AI Moderator'
                                    ),
                                    invalidateLiveAdminCaches(),
                                ])
                                return
                            }
                        }

                        await notifyAdminPendingApproval({
                            adId: id,
                            trigger: 'RENEWED_AD',
                            reviewNote: 'Seller renewed a previously rejected listing for re-evaluation.',
                        })
                    } catch (err) {
                        console.error('[RENEW_AD_AFTER_ERROR]', err)
                    }
                })
            }

            await delByPattern('home:*')
            await invalidateLiveAdminCaches()
            invalidateSitemapCache()
            revalidatePath('/')
            revalidatePath('/sitemap.xml')
            revalidatePath('/sitemap-index.xml')
            revalidatePath('/ads')
            revalidatePath(`/ads/${ad.slug || ad.id}`)
            revalidatePath('/dashboard/user/ads')
            revalidatePath('/dashboard/user')
            revalidatePath('/dashboard/moderator')
            quotaErrorUrl = `/dashboard/user/ads?popup=${targetStatus === 'ACTIVE' ? 'published' : 'review'}&adTitle=${encodeURIComponent(ad.title)}`
        }
    } catch (err) {
        console.error('Failed to renew ad:', err)
    }

    if (quotaErrorUrl) {
        redirect(quotaErrorUrl)
    }
}

/**
 * Allows a user to Unpublish (pause) an active/pending ad to free up one of their 4 free ad slots,
 * or Republish an unpublished ad if they have an available free ad slot.
 */
export async function toggleUserAdPublishStatus(id: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    let redirectUrl: string | null = null

    try {
        const [ad, user, banRow, planRow, policyRows] = await Promise.all([
            prisma.ad.findUnique({
                where: { id },
                select: {
                    id: true,
                    userId: true,
                    slug: true,
                    status: true,
                    title: true,
                    description: true,
                    category: true,
                    customCategory: true,
                    price: true,
                    state: true,
                    city: true,
                    locality: true,
                    location: true,
                    isFeatured: true,
                    images: true,
                    createdAt: true,
                },
            }),
            prisma.user.findUnique({
                where: { id: session.userId },
                select: { role: true, emailVerified: true, phone: true },
            }),
            prisma.systemSetting
                .findUnique({ where: { key: `user_banned_${session.userId}` }, select: { value: true } })
                .catch(() => null),
            prisma.systemSetting
                .findUnique({ where: { key: `user_plan_${session.userId}` } })
                .catch(() => null),
            prisma.systemSetting
                .findMany({
                    where: {
                        key: {
                            in: [
                                'require_email_verification_for_ads',
                                'require_images_for_ads',
                                'sms_verification_enabled',
                                'ads_auto_approve',
                                'ai_auto_approve_enabled',
                            ],
                        },
                    },
                })
                .catch(() => []),
        ])

        if (!ad) return
        const effectiveRole = user?.role || session.role
        const isStaff = effectiveRole === 'ADMIN' || effectiveRole === 'MODERATOR'
        if (ad.userId !== session.userId && !isStaff) {
            throw new Error('Unauthorized')
        }

        const pMap = new Map(policyRows.map(r => [r.key, r.value]))
        const requireEmailForPublish = pMap.get('require_email_verification_for_ads') === 'true'
        const requireImagesForPublish = pMap.get('require_images_for_ads') === 'true'
        const requireSmsForPublish = pMap.get('sms_verification_enabled') === 'true'
        const isUserEmailVerified = Boolean(user?.emailVerified)

        if (ad.status === 'ACTIVE' || ad.status === 'PENDING') {
            // Unpublish the ad -> frees up a live ad slot
            await prisma.ad.update({
                where: { id },
                data: { status: 'UNPUBLISHED' },
            })
            await clearPublishedAdMailLock(id)
            redirectUrl =
                '/dashboard/user/ads?popup=unpublished&success=' +
                encodeURIComponent(
                    `"${ad.title}" has been unpublished. You now have a free live slot to post or republish another ad.`
                )
        } else if (ad.status === 'UNPUBLISHED' || ad.status === 'DRAFT') {
            // 1. Strictly enforce suspension, Email Verification, and SMS Verification BEFORE publishing any saved Draft or Unpublished ad!
            if (!isStaff) {
                if (banRow?.value) {
                    redirectUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                        'Your account is currently suspended and cannot publish listings.'
                    )}`
                } else if ((requireEmailForPublish || ad.status === 'DRAFT') && !isUserEmailVerified) {
                    redirectUrl = `/dashboard/user/ads?popup=email_unverified&error=${encodeURIComponent(
                        `Email Verification Required: You cannot publish "${ad.title}" until you verify your email address. Please check your inbox or resend the verification link.`
                    )}`
                } else if (requireSmsForPublish) {
                    const phoneCheck = await isUserPhoneVerified(session.userId, user?.phone)
                    if (!phoneCheck.verified) {
                        redirectUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                            'Mobile SMS verification is required before publishing your saved listing.'
                        )}`
                    }
                }
            }

            // 2. Verify required fields, mandatory photo requirement (for ALL users), and short-URL / banned-text safety before publishing
            if (!redirectUrl) {
                const parsedImgs = getRealAdImages(ad.images)
                if (parsedImgs.length === 0) {
                    const noImgMsg = 'Photo upload is mandatory: Please upload at least 1 real photo before publishing this ad.'
                    redirectUrl =
                        ad.status === 'DRAFT'
                            ? `/dashboard/user/post?draft=${encodeURIComponent(ad.id)}&draftError=${encodeURIComponent(noImgMsg)}`
                            : `/dashboard/user/ads?popup=error&error=${encodeURIComponent(`Cannot publish "${ad.title}" without a photo. Click Edit to upload at least 1 photo first.`)}`
                } else if (!isStaff) {
                    const missingDraftFields =
                        !ad.title ||
                        ad.title === 'Untitled Draft Listing' ||
                        ad.title.trim().length < 3 ||
                        !ad.category ||
                        !ad.state ||
                        !ad.city ||
                        !ad.locality ||
                        ad.locality.trim().length < 2

                    if (missingDraftFields) {
                        const missingReason =
                            'Please complete all required fields (Title, Category, State, City, and Area/Address) before publishing your draft.'
                        redirectUrl = `/dashboard/user/post?draft=${encodeURIComponent(ad.id)}&draftError=${encodeURIComponent(missingReason)}`
                    } else {
                        const safetyCheck = evaluateListingSafety(
                            ad.title,
                            ad.description || '',
                            `${ad.locality || ''} ${ad.customCategory || ''}`
                        )
                        if (safetyCheck.recommendation === 'AUTO_REJECT') {
                            redirectUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                                `Listing blocked by safety policy: ${safetyCheck.matchedPatterns[0] || 'Contains prohibited links or banned text.'}`
                            )}`
                        }
                    }
                }
            }

            // 3. Enforce Plan Limits (Max 4 Live Posts & Max 2 Posts in 30 Days on Starter Free) + ₹99 Phone/URL Rule
            if (!redirectUrl && !isStaff) {
                let savedPlanKey: string | null = null
                if (planRow?.value) {
                    try {
                        savedPlanKey = JSON.parse(planRow.value)?.planType || null
                    } catch {
                        savedPlanKey = null
                    }
                }
                const limits = resolveSellerPlanLimits(effectiveRole, savedPlanKey)
                if (limits.planKey === 'FREE' && !ad.isFeatured) {
                    const pubContactCheck = detectPhoneOrUrlInAd({
                        title: ad.title,
                        description: cleanDescriptionWithoutSpecs(ad.description || ''),
                        locality: ad.locality || '',
                        customCategory: ad.customCategory || '',
                    })
                    if (pubContactCheck.detected) {
                        const contactMsg =
                            'Mobile number or URL detected: Please remove the phone number/link to publish for free, or pay ₹99 to display phone numbers and links.'
                        redirectUrl =
                            ad.status === 'DRAFT'
                                ? `/dashboard/user/post?draft=${encodeURIComponent(ad.id)}&draftError=${encodeURIComponent(contactMsg)}`
                                : `/dashboard/user/ads?popup=error&error=${encodeURIComponent(contactMsg)}`
                    }
                }
                const [posted30dCount, totalActive] = await Promise.all([
                    prisma.ad.count({
                        where: {
                            userId: session.userId,
                            status: { notIn: ['DRAFT', 'REJECTED'] },
                            createdAt: { gte: getCurrentMonthStartDate() },
                            id: { not: id },
                        },
                    }),
                    prisma.ad.count({
                        where: {
                            userId: session.userId,
                            status: { in: ['ACTIVE', 'PENDING'] },
                            deletedAt: null,
                            id: { not: id },
                        },
                    }),
                ])

                if (!redirectUrl && totalActive >= limits.maxActiveAds) {
                    redirectUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                        `Live Posts Limit Reached (${totalActive}/${limits.maxActiveAds} live posts allowed on ${limits.planLabel}): Unpublish or delete an existing live post before publishing "${ad.title}", or upgrade from ₹149/mo.`
                    )}`
                } else if (ad.status === 'DRAFT' && posted30dCount >= limits.monthlyPostLimit) {
                    redirectUrl = `/dashboard/user/ads?popup=error&error=${encodeURIComponent(
                        `30-Day Posting Limit Reached (${posted30dCount}/${limits.monthlyPostLimit} posts in 30 days on ${limits.planLabel}): Upgrade from ₹149/mo to publish more posts.`
                    )}`
                }
            }

            if (!redirectUrl) {
                let targetStatus: 'ACTIVE' | 'PENDING' = 'ACTIVE'
                let republishRunAi = false
                if (!isStaff) {
                    republishRunAi = pMap.get('ai_auto_approve_enabled') === 'true'
                    const autoApproveOn = pMap.get('ads_auto_approve') === 'true'
                    targetStatus =
                        !republishRunAi && autoApproveOn && isUserEmailVerified ? 'ACTIVE' : 'PENDING'
                }

                await prisma.ad.update({
                    where: { id },
                    data: {
                        status: targetStatus,
                        updatedAt: new Date(),
                        ...(ad.status === 'DRAFT' ? { createdAt: new Date() } : {}),
                    },
                })
                if (targetStatus === 'PENDING') {
                    after(async () => {
                        try {
                            if (republishRunAi) {
                                let photoCnt = 0
                                try {
                                    const imgs = JSON.parse(ad.images || '[]')
                                    if (Array.isArray(imgs)) {
                                        photoCnt = imgs.filter(
                                            (u: any) => typeof u === 'string' && u && u !== DEFAULT_AD_PLACEHOLDER
                                        ).length
                                    }
                                } catch {
                                    // ignore
                                }
                                const repubAi = await moderateAdWithAI({
                                    title: ad.title,
                                    description: ad.description || '',
                                    category: ad.category,
                                    price: ad.price,
                                    location: ad.location || 'India',
                                    imageCount: photoCnt,
                                })
                                await saveAdAiReviewNote(id, repubAi).catch(() => null)

                                if (repubAi.decision === 'APPROVE' && (isStaff || isUserEmailVerified)) {
                                    const repubActivated = await prisma.ad.updateMany({
                                        where: { id, status: 'PENDING' },
                                        data: { status: 'ACTIVE' },
                                    })
                                    if (repubActivated.count === 0) return
                                    await clearPendingApprovalMailLock(id)
                                    recordAnalyticsEvent('ad_approval').catch(() => {})
                                    await delByPattern('home:*')
                                    await invalidateLiveAdminCaches()
                                    invalidateSitemapCache()
                                    revalidatePath('/')
                                    revalidatePath('/ads')
                                    revalidatePath(`/ads/${ad.slug || ad.id}`)
                                    revalidatePath('/sitemap.xml')
                                    revalidatePath('/rss.xml')
                                    pingSearchEngines([`/ads/${ad.slug || ad.id}`, '/'], { forceProduction: true })
                                    await notifyUserAdPublished(id)
                                    return
                                }

                                if (repubAi.decision === 'REJECT') {
                                    const repubFeedback = buildAiRejectionFeedback(repubAi)
                                    await prisma.ad.update({
                                        where: { id },
                                        data: { status: 'REJECTED' },
                                    })
                                    recordAnalyticsEvent('ad_rejection').catch(() => {})
                                    await Promise.all([
                                        notifyUserAdRejected({
                                            adId: id,
                                            reasonLabel: repubFeedback.label,
                                            reasonMessage: repubFeedback.message,
                                            isAiAutoRejected: true,
                                            howToFixSteps: repubFeedback.howToFixSteps,
                                        }),
                                        saveAdRejectionReason(
                                            id,
                                            {
                                                code: repubFeedback.code,
                                                label: repubFeedback.label,
                                                message: repubFeedback.message,
                                            },
                                            'AI Moderator'
                                        ),
                                        invalidateLiveAdminCaches(),
                                    ])
                                    return
                                }
                            }

                            await notifyAdminPendingApproval({
                                adId: id,
                                trigger: 'REPUBLISHED_AD',
                                reviewNote: !isUserEmailVerified
                                    ? 'Held for review because seller email is not yet verified.'
                                    : 'Seller published a saved/unpublished listing while review is enabled.',
                            })
                        } catch (err) {
                            console.error('[REPUBLISH_AD_AFTER_ERROR]', err)
                        }
                    })
                } else if (targetStatus === 'ACTIVE') {
                    after(async () => {
                        await notifyUserAdPublished(id)
                    })
                }
                const pubPopup = targetStatus === 'ACTIVE' ? 'published' : 'review'
                redirectUrl =
                    `/dashboard/user/ads?popup=${pubPopup}&adTitle=${encodeURIComponent(ad.title)}&success=` +
                    encodeURIComponent(
                        targetStatus === 'ACTIVE'
                            ? `"${ad.title}" has been published live!`
                            : `"${ad.title}" has been submitted — hold on for quick review!`
                    )
            }
        }

        await delByPattern('home:*')
        await invalidateLiveAdminCaches()
        revalidatePath('/')
        revalidatePath('/ads')
        revalidatePath(`/ads/${ad.slug || ad.id}`)
        revalidatePath('/dashboard/user/ads')
        revalidatePath('/dashboard/user')
        revalidatePath('/dashboard/user/post')
        revalidatePath('/dashboard/moderator')
    } catch (err) {
        console.error('Failed to toggle user ad publish status:', err)
    }

    if (redirectUrl) {
        redirect(redirectUrl)
    }
}

/**
 * Saves an in-progress ad as a private DRAFT so the user can finish and publish it later
 * without consuming monthly active ad quota or triggering moderation emails prematurely.
 */
export async function saveAdDraft(formData: FormData): Promise<{
    ok: boolean
    draftId?: string
    savedAt?: string
    error?: string
}> {
    const session = await getSession()
    if (!session) {
        return { ok: false, error: 'Please sign in to save your draft.' }
    }

    const securityMeta = await extractRequestSecurityMeta()
    const ipBan = await checkIpSecurityBan(securityMeta.ip)
    if (ipBan.blocked) {
        return { ok: false, error: ipBan.message }
    }

    const draftRate = await rateLimit(`draft:save:${session.userId}`, 15, 300)
    if (!draftRate.success) {
        return { ok: false, error: 'Too many draft saves in a short period. Please wait a minute.' }
    }

    const draftAdId = (formData.get('draftAdId') as string)?.trim() || ''
    const rawTitle = (formData.get('title') as string)?.trim() || ''
    const rawCategory = (formData.get('category') as string)?.trim() || ''
    const customCategory = (formData.get('customCategory') as string)?.trim() || ''
    const rawDescription = (formData.get('description') as string)?.trim() || ''

    if (!rawTitle && !rawDescription && !rawCategory) {
        return {
            ok: false,
            error: 'Please enter at least a title, category, or short note before saving as a draft.',
        }
    }

    const title = rawTitle || 'Untitled Draft Listing'
    const category = rawCategory === 'Other' && customCategory ? customCategory : rawCategory || 'Other'

    const rawPrice = formData.get('price') as string | null
    const isFree = formData.get('isFreeAd') === 'true' || rawPrice === '0'
    let price = 0
    if (!isFree && rawPrice !== null && rawPrice.trim() !== '') {
        const parsed = parseFloat(rawPrice.replace(/[^0-9.]/g, ''))
        price = !isNaN(parsed) && parsed >= 0 ? parsed : 0
    }

    let state = (formData.get('state') as string)?.trim() || ''
    const customState = (formData.get('customState') as string)?.trim() || ''
    if (state === 'Other' && customState) state = customState

    const city = (formData.get('city') as string)?.trim() || ''
    const locality = (formData.get('locality') as string)?.trim() || ''

    const rawLocParts = [locality, city, state]
    const dedupedLoc: string[] = []
    for (const seg of rawLocParts) {
        const trimmed = seg.trim()
        if (!trimmed) continue
        const low = trimmed.toLowerCase()
        if (!dedupedLoc.some(ex => ex.toLowerCase() === low || ex.toLowerCase().includes(low))) {
            dedupedLoc.push(trimmed)
        }
    }
    const location = dedupedLoc.length > 0 ? dedupedLoc.join(', ') : 'India'

    const specs: Record<string, string> = {}
    for (const [key, value] of formData.entries()) {
        if (key.startsWith('spec_') && typeof value === 'string' && value.trim().length > 0) {
            specs[key.replace('spec_', '')] = value.trim()
        }
    }
    const description = formatDescriptionWithSpecs(rawDescription, specs)?.trim() || ''

    const rawImages = (formData.get('images') as string) || ''
    let parsedImages: string[] = []
    if (rawImages) {
        try {
            const arr = JSON.parse(rawImages)
            if (Array.isArray(arr)) {
                parsedImages = arr.filter(
                    (u: any) => typeof u === 'string' && u.trim() && u.trim() !== DEFAULT_AD_PLACEHOLDER
                )
            }
        } catch {
            // ignore
        }
    }
    const finalImagesJson = JSON.stringify(parsedImages.length > 0 ? parsedImages : [DEFAULT_AD_PLACEHOLDER])

    try {
        let existingDraft: { id: string } | null = null
        if (draftAdId) {
            existingDraft = await prisma.ad
                .findFirst({
                    where: { id: draftAdId, userId: session.userId, status: 'DRAFT', deletedAt: null },
                    select: { id: true },
                })
                .catch(() => null)
        }

        if (!existingDraft) {
            const draftCount = await prisma.ad.count({
                where: { userId: session.userId, status: 'DRAFT', deletedAt: null },
            })
            if (draftCount >= 10) {
                return {
                    ok: false,
                    error: 'You already have 10 saved drafts. Please publish or delete an older draft first.',
                }
            }
        }

        const baseSlug = slugify(title, { lower: true, strict: true }) || 'draft-ad'
        const savedAd = existingDraft
            ? await prisma.ad.update({
                  where: { id: existingDraft.id },
                  data: {
                      title,
                      description,
                      price,
                      category,
                      customCategory: customCategory || null,
                      state: state || null,
                      customState: customState || null,
                      district: city || null,
                      city: city || null,
                      locality: locality || null,
                      location,
                      images: finalImagesJson,
                      status: 'DRAFT',
                  },
              })
            : await prisma.ad.create({
                  data: {
                      title,
                      description,
                      price,
                      category,
                      customCategory: customCategory || null,
                      state: state || null,
                      customState: customState || null,
                      district: city || null,
                      city: city || null,
                      locality: locality || null,
                      location,
                      slug: `${baseSlug}-draft-${Date.now()}`,
                      images: finalImagesJson,
                      status: 'DRAFT',
                      userId: session.userId,
                  },
              })

        revalidatePath('/dashboard/user/ads')
        revalidatePath('/dashboard/user/post')

        return {
            ok: true,
            draftId: savedAd.id,
            savedAt: new Date().toISOString(),
        }
    } catch (err) {
        console.error('[SAVE_AD_DRAFT_ERROR]', err)
        return { ok: false, error: 'Could not save draft right now. Please try again.' }
    }
}

