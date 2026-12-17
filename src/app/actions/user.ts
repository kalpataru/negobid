'use server'

import prisma from '@/lib/prisma'
import { getSession, createSession } from '@/lib/session'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import bcrypt from 'bcryptjs'
import { sendProfileUpdateEmail } from '@/lib/mail'
import { redirect } from 'next/navigation'
import { slugify } from '@/lib/seo'
import { recordAdminAuditLog } from '@/lib/audit-log'
import { notifyAdminPendingApproval } from '@/lib/admin-notifications'
import {
    getUserPrivacySettings,
    saveUserPrivacySettings,
    hasUserUnlockedPrivacy,
} from '@/lib/privacy-origin'
import {
    MAX_FREE_ADS_PER_USER,
    MAX_ACTIVE_FREE_ADS,
    MAX_FREE_PHOTOS_PER_AD,
    isAdPostedThisMonth,
    resolveSellerPlanLimits,
} from '@/lib/ad-quality'

export async function reportAd(adId: string, reason: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    if (!adId || !reason || reason.trim() === '') {
        return { error: 'Please provide a valid report reason.' }
    }

    try {
        const existing = await prisma.report.findFirst({
            where: {
                adId,
                userId: session.userId
            }
        })

        if (existing) {
            return { error: 'You have already reported this listing.' }
        }

        await prisma.report.create({
            data: {
                adId,
                userId: session.userId,
                reason: reason.trim()
            }
        })

        // Automatic threshold flagging: if an active ad receives 3 or more community reports,
        // move it to PENDING so it is paused from public search results until moderator review.
        const reportCount = await prisma.report.count({
            where: { adId }
        })
        if (reportCount >= 3) {
            const paused = await prisma.ad.updateMany({
                where: { id: adId, status: 'ACTIVE' },
                data: { status: 'PENDING' }
            })
            if (paused.count > 0) {
                const reasonText = reason.trim()
                after(async () => {
                    await notifyAdminPendingApproval({
                        adId,
                        trigger: 'FLAGGED_REPORTS',
                        reviewNote: `Automatically moved to Pending Approvals after receiving ${reportCount} community reports. Latest report: "${reasonText}"`,
                    })
                })
            }
            revalidatePath('/')
            revalidatePath('/ads')
        }
        revalidatePath('/dashboard/moderator')
        return { success: true }
    } catch (err) {
        console.error('Failed to report ad', err)
        return { error: 'Failed to submit report. Please try again.' }
    }
}

export async function reportSeller(sellerId: string, reason: string) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    if (!sellerId || !reason || reason.trim() === '') {
        return { error: 'Please select a valid reason for reporting this seller.' }
    }

    if (sellerId === session.userId) {
        return { error: 'You cannot report your own account.' }
    }

    try {
        const seller = await prisma.user.findUnique({
            where: { id: sellerId },
            select: {
                id: true,
                name: true,
                email: true,
                ads: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                    select: { id: true, title: true },
                },
            },
        })

        if (!seller) {
            return { error: 'Seller account not found.' }
        }

        // If the seller has a listing, attach a Report record so it also surfaces in the Flagged Listings queue
        const latestAd = seller.ads?.[0]
        if (latestAd) {
            const existing = await prisma.report.findFirst({
                where: {
                    adId: latestAd.id,
                    userId: session.userId,
                },
            })
            if (!existing) {
                await prisma.report.create({
                    data: {
                        adId: latestAd.id,
                        userId: session.userId,
                        reason: `[SELLER REPORT] ${reason.trim()}`,
                    },
                })
            }
        }

        await recordAdminAuditLog({
            actorId: session.userId,
            actorName: session.name || 'User',
            actorRole: session.role || 'USER',
            action: 'SELLER_REPORTED',
            targetType: 'USER',
            targetId: sellerId,
            details: `Seller "${seller.name || seller.email}" reported: ${reason.trim().slice(0, 120)}`,
        })

        revalidatePath('/dashboard/moderator')
        revalidatePath('/dashboard/admin')
        revalidatePath('/dashboard/admin/users')
        return { success: true }
    } catch (err) {
        console.error('Failed to report seller:', err)
        return { error: 'Could not submit seller report. Please try again.' }
    }
}

export async function updateProfile(formData: FormData) {
    const session = await getSession()
    if (!session) throw new Error('Unauthorized')

    const name = formData.get('name') as string
    const phone = formData.get('phone') as string
    const username = formData.get('username') as string
    const avatar = formData.get('avatar') as string
    const currentPassword = formData.get('currentPassword') as string
    const newPassword = formData.get('newPassword') as string

    if (!currentPassword) {
        redirect('/dashboard/user/profile?error=Current password is required to save changes')
    }

    let redirectDestination: string | null = null

    try {
        const user = await prisma.user.findUnique({
            where: { id: session.userId }
        })

        if (!user) {
            redirectDestination = '/dashboard/user/profile?error=User not found'
            return
        }

        // Verify current password
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password)
        if (!isPasswordValid) {
            redirectDestination = '/dashboard/user/profile?error=Invalid current password'
            return
        }

        // Validate username format and uniqueness if changed
        if (username && username.trim() !== '') {
            const cleanUsername = username.trim().toLowerCase()
            if (cleanUsername.includes('@') || cleanUsername.includes(' ') || cleanUsername.length < 3) {
                redirectDestination = '/dashboard/user/profile?error=Username must be at least 3 characters and cannot contain spaces or @ symbols'
                return
            }
            const existingUser = await prisma.user.findFirst({
                where: {
                    username: { equals: cleanUsername, mode: 'insensitive' },
                    id: { not: session.userId }
                }
            })
            if (existingUser) {
                redirectDestination = '/dashboard/user/profile?error=Username is already taken'
                return
            }
        }

        const showPhonePublicly = formData.get('showPhonePublicly') === 'true'
        const normalizedUsername = username && username.trim() !== '' ? slugify(username.trim()) : null
        const rawCompanyName = (formData.get('companyName') as string | null)?.trim()
        const rawBusinessType = (formData.get('businessType') as string | null)?.trim()
        const rawBusinessRole = (formData.get('businessRole') as string | null)?.trim()
        const rawGstin = (formData.get('gstin') as string | null)?.trim().toUpperCase()

        const updateData: any = {
            name: name ? name.trim() : user.name,
            phone: phone ? phone.trim() : null,
            showPhonePublicly,
            avatar: avatar || null,
            username: normalizedUsername,
            ...(rawCompanyName !== undefined ? { companyName: rawCompanyName || null } : {}),
            ...(rawBusinessType ? { businessType: rawBusinessType } : {}),
            ...(rawBusinessRole ? { businessRole: rawBusinessRole } : {}),
            ...(rawGstin !== undefined ? { gstin: rawGstin || null } : {}),
        }

        let hasPasswordError = false
        if (newPassword && newPassword.trim() !== '') {
            if (newPassword.length < 6) {
                hasPasswordError = true
            } else {
                updateData.password = await bcrypt.hash(newPassword, 10)
            }
        }

        if (hasPasswordError) {
            redirectDestination = '/dashboard/user/profile?error=New password must be at least 6 characters'
        } else {
            await prisma.user.update({
                where: { id: session.userId },
                data: updateData
            })

            const existingPrivacy = await getUserPrivacySettings(session.userId, showPhonePublicly)
            await saveUserPrivacySettings(session.userId, {
                ...existingPrivacy,
                hidePhonePublicly: !showPhonePublicly,
            }).catch(() => {})

            // Refresh session cookie so navbar immediately reflects updated name
            await createSession(session.userId, user.role, updateData.name || 'User')

            // Minimize email sending: only dispatch security notification email when password is changed
            if (newPassword && newPassword.trim() !== '') {
                await sendProfileUpdateEmail(user.email, updateData.name || 'User')
            }

            revalidatePath('/dashboard/user/profile')
            revalidatePath(`/seller/${normalizedUsername || session.userId}`)
            redirectDestination = '/dashboard/user/profile?success=true'
        }
    } catch (err: any) {
        console.error('Failed to update profile', err)
        redirectDestination = '/dashboard/user/profile?error=An unexpected error occurred'
    }

    if (redirectDestination) {
        redirect(redirectDestination)
    }
}

/**
 * Instant Seller Business & Storefront Identity update (no password re-entry required)
 */
export async function updateBusinessProfile(formData: FormData) {
    const session = await getSession()
    if (!session) redirect('/auth/login')

    const companyName = ((formData.get('companyName') as string) || '').trim().slice(0, 120) || null
    const businessType = ((formData.get('businessType') as string) || '').trim() || 'MANUFACTURER'
    const businessRole = ((formData.get('businessRole') as string) || '').trim() || 'BOTH'
    const gstinRaw = ((formData.get('gstin') as string) || '').trim().toUpperCase().slice(0, 15) || null
    const countryCode = ((formData.get('countryCode') as string) || '').trim().toUpperCase() || 'IN'
    const defaultCurrency = ((formData.get('defaultCurrency') as string) || '').trim().toUpperCase() || 'INR'

    let redirectDest = '/dashboard/user/profile?success=business'
    try {
        const updated = await prisma.user.update({
            where: { id: session.userId },
            data: {
                companyName,
                businessType,
                businessRole,
                gstin: gstinRaw,
                countryCode,
                defaultCurrency,
            },
            select: { username: true },
        })
        revalidatePath('/dashboard/user/profile')
        revalidatePath('/dashboard/user/post')
        revalidatePath('/businesses')
        revalidatePath(`/seller/${updated.username ? slugify(updated.username) : session.userId}`)
    } catch (err) {
        console.error('Failed to update business profile:', err)
        redirectDest = '/dashboard/user/profile?error=Unable+to+save+business+details.+Please+try+again.'
    }

    redirect(redirectDest)
}

/**
 * Instant Account Privacy Controls update (does not require re-entering current password)
 */
export async function updatePrivacySettings(formData: FormData) {
    const session = await getSession()
    if (!session) redirect('/auth/login')

    const hideAddressPublicly = formData.get('hideAddressPublicly') === 'true'
    const hidePhonePublicly = formData.get('hidePhonePublicly') === 'true'
    const hideNamePublicly = formData.get('hideNamePublicly') === 'true'
    const hideSellerProfile = formData.get('hideSellerProfile') === 'true'
    const publicAlias = ((formData.get('publicAlias') as string) || '').trim().slice(0, 40) || 'Private Seller'

    const unlocked = await hasUserUnlockedPrivacy(session.userId, session.role)
    if (!unlocked && (hideAddressPublicly || hidePhonePublicly || hideNamePublicly || hideSellerProfile)) {
        redirect('/dashboard/user/profile?error=Please+pay+₹99+or+upgrade+your+seller+plan+to+hide+your+address+and+personal+details.')
    }

    let redirectDest = '/dashboard/user/profile?success=privacy'
    try {
        const user = await prisma.user.update({
            where: { id: session.userId },
            data: { showPhonePublicly: !hidePhonePublicly },
            select: { username: true },
        })

        await saveUserPrivacySettings(session.userId, {
            hideAddressPublicly,
            hidePhonePublicly,
            hideNamePublicly,
            publicAlias,
            hideSellerProfile,
        })

        revalidatePath('/dashboard/user/profile')
        revalidatePath(`/seller/${user.username ? slugify(user.username) : session.userId}`)
        revalidatePath('/ads')
    } catch (err) {
        console.error('Failed to update privacy settings:', err)
        redirectDest = '/dashboard/user/profile?error=Unable+to+save+privacy+settings.+Please+try+again.'
    }

    redirect(redirectDest)
}

export async function subscribeEmail(email: string) {
    if (!email || !email.includes('@')) {
        return { error: 'Invalid email address' }
    }

    try {
        const cleanEmail = email.trim().toLowerCase()
        const existing = await prisma.subscriber.findUnique({
            where: { email: cleanEmail }
        })

        if (existing) {
            return { error: 'Email is already subscribed!' }
        }

        await prisma.subscriber.create({
            data: { email: cleanEmail }
        })

        // Import and send the subscription confirmation email
        const { sendNewsletterWelcomeEmail } = await import('@/lib/mail')
        await sendNewsletterWelcomeEmail(cleanEmail)

        return { success: true }
    } catch (err) {
        console.error('Failed to subscribe email', err)
        return { error: 'An unexpected error occurred. Please try again.' }
    }
}

/**
 * Checks email verification status, free ad quota (max 4 active/pending for USER),
 * and existing ads (for live duplicate detection) for the current session user.
 */
export async function checkUserVerification() {
    const session = await getSession()
    if (!session) {
        return {
            authenticated: false,
            emailVerified: false,
            emailVerificationRequired: false,
            imageUploadRequired: true,
            smsVerificationRequired: false,
            phoneVerified: false,
            phone: '',
            email: '',
            role: 'USER',
            planKey: 'FREE',
            planLabel: 'Starter Free',
            activeAdCount: 0,
            totalActiveAds: 0,
            maxFreeAds: MAX_FREE_ADS_PER_USER,
            maxActiveAds: MAX_ACTIVE_FREE_ADS,
            maxPhotos: MAX_FREE_PHOTOS_PER_AD,
            existingAds: [] as { id: string; title: string; description: string; category: string; status: string; price: number }[],
        }
    }

    try {
        const [user, userAds, postedLast30dCount, planRow, verifySettingRows] = await Promise.all([
            prisma.user.findUnique({
                where: { id: session.userId },
                select: {
                    email: true,
                    emailVerified: true,
                    phone: true,
                    role: true,
                    name: true,
                    companyName: true,
                    businessType: true,
                    businessRole: true,
                    gstin: true,
                    gstVerified: true,
                    countryCode: true,
                    defaultCurrency: true,
                    bidCredits: true,
                },
            }),
            prisma.ad.findMany({
                where: {
                    userId: session.userId,
                    status: { in: ['ACTIVE', 'PENDING', 'UNPUBLISHED', 'DRAFT'] },
                    deletedAt: null,
                },
                orderBy: { updatedAt: 'desc' },
                take: 80,
                select: {
                    id: true,
                    title: true,
                    description: true,
                    category: true,
                    customCategory: true,
                    state: true,
                    customState: true,
                    city: true,
                    locality: true,
                    images: true,
                    status: true,
                    price: true,
                    createdAt: true,
                    updatedAt: true,
                },
            }),
            prisma.ad.count({
                where: {
                    userId: session.userId,
                    status: { notIn: ['DRAFT', 'REJECTED'] },
                    createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
                },
            }),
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
                                'privacy_controls_panel_enabled',
                                'sms_verification_enabled',
                                `user_phone_verified_${session.userId}`,
                                `user_privacy_unlocked_${session.userId}`,
                                `user_post_boost_credit_${session.userId}`,
                            ],
                        },
                    },
                })
                .catch(() => []),
        ])

        if (!user) {
            return {
                authenticated: false,
                emailVerified: false,
                emailVerificationRequired: false,
                imageUploadRequired: true,
                smsVerificationRequired: false,
                phoneVerified: false,
                phone: '',
                hasBoostCredit: false,
                aiStudioUnlocked: false,
                email: '',
                role: 'USER',
                planKey: 'FREE',
                planLabel: 'Starter Free',
                activeAdCount: 0,
                totalActiveAds: 0,
                maxFreeAds: MAX_FREE_ADS_PER_USER,
                maxActiveAds: MAX_ACTIVE_FREE_ADS,
                maxPhotos: MAX_FREE_PHOTOS_PER_AD,
                existingAds: [],
            }
        }

        const vMap = new Map((verifySettingRows || []).map(r => [r.key, r.value]))
        const emailVerificationRequired = vMap.get('require_email_verification_for_ads') === 'true'
        const imageUploadRequired = true
        const privacyControlsPanelEnabled = vMap.get('privacy_controls_panel_enabled') === 'true'
        const smsVerificationRequired = vMap.get('sms_verification_enabled') === 'true'

        let isPhoneVerified = user.role === 'ADMIN' || user.role === 'MODERATOR'
        let verifiedPhoneStr = user.phone || ''
        if (!isPhoneVerified) {
            const rawPhoneRow = vMap.get(`user_phone_verified_${session.userId}`)
            if (rawPhoneRow) {
                try {
                    const parsed = JSON.parse(rawPhoneRow)
                    if (parsed?.verified && parsed?.phone) {
                        const { normalizePhoneNumber } = await import('@/lib/sms')
                        if (user.phone && user.phone.trim()) {
                            const normUserPhone = normalizePhoneNumber(user.phone)
                            isPhoneVerified = normUserPhone.valid && normUserPhone.e164 === parsed.phone
                        } else {
                            isPhoneVerified = true
                        }
                        if (isPhoneVerified) {
                            verifiedPhoneStr = String(parsed.phone)
                        }
                    }
                } catch {
                    isPhoneVerified = false
                }
            }
        }

        let savedPlanKey: string | null = null
        if (planRow?.value) {
            try {
                const parsed = JSON.parse(planRow.value)
                savedPlanKey = parsed?.planType || null
            } catch {
                savedPlanKey = null
            }
        }

        const planLimits = resolveSellerPlanLimits(user.role, savedPlanKey)
        let hasBoostCredit = false
        const rawBoostRow = vMap.get(`user_post_boost_credit_${session.userId}`)
        if (rawBoostRow) {
            try {
                hasBoostCredit = Boolean(JSON.parse(rawBoostRow)?.available)
            } catch {
                hasBoostCredit = false
            }
        }
        const aiStudioUnlocked =
            user.role !== 'USER' ||
            planLimits.planKey !== 'FREE' ||
            hasBoostCredit
        const privacyUnlocked =
            user.role !== 'USER' ||
            planLimits.planKey !== 'FREE' ||
            Boolean(vMap.get(`user_privacy_unlocked_${session.userId}`))
        const isVerified = user.role === 'ADMIN' || user.role === 'MODERATOR' || Boolean(user.emailVerified)
        const activeOrPending = (userAds || []).filter(a => a.status === 'ACTIVE' || a.status === 'PENDING')
        const activeAdCount = Math.max(
            postedLast30dCount ?? 0,
            activeOrPending.filter(a => isAdPostedThisMonth(a.createdAt)).length
        )
        const totalActiveAds = activeOrPending.length

        return {
            authenticated: true,
            emailVerified: isVerified,
            emailVerificationRequired,
            imageUploadRequired,
            smsVerificationRequired,
            phoneVerified: isPhoneVerified,
            phone: verifiedPhoneStr || user.phone || '',
            privacyUnlocked,
            privacyControlsPanelEnabled,
            hasBoostCredit,
            aiStudioUnlocked,
            email: user.email,
            name: user.name || 'User',
            role: user.role,
            companyName: user.companyName || '',
            businessType: user.businessType || 'MANUFACTURER',
            businessRole: user.businessRole || 'BOTH',
            gstin: user.gstin || '',
            gstVerified: Boolean(user.gstVerified),
            countryCode: user.countryCode || 'IN',
            defaultCurrency: user.defaultCurrency || 'INR',
            bidCredits: user.bidCredits ?? 25,
            planKey: planLimits.planKey,
            planLabel: planLimits.planLabel,
            activeAdCount,
            totalActiveAds,
            maxFreeAds: planLimits.monthlyPostLimit,
            maxActiveAds: planLimits.maxActiveAds,
            maxPhotos: planLimits.maxPhotosPerAd,
            existingAds: userAds || [],
        }
    } catch (err) {
        console.error('Error checking verification:', err)
        return {
            authenticated: true,
            emailVerified: true,
            emailVerificationRequired: false,
            imageUploadRequired: true,
            smsVerificationRequired: false,
            phoneVerified: true,
            phone: '',
            hasBoostCredit: false,
            aiStudioUnlocked: false,
            email: '',
            role: 'USER',
            planKey: 'FREE',
            planLabel: 'Starter Free',
            activeAdCount: 0,
            totalActiveAds: 0,
            maxFreeAds: MAX_FREE_ADS_PER_USER,
            maxActiveAds: MAX_ACTIVE_FREE_ADS,
            maxPhotos: MAX_FREE_PHOTOS_PER_AD,
            existingAds: [],
        }
    }
}

export async function sendMobileVerificationOtp(phone: string) {
    const session = await getSession()
    if (!session) {
        return { ok: false, error: 'Please sign in to verify your mobile number.' }
    }

    try {
        const { requestUserPhoneOtp } = await import('@/lib/sms')
        return await requestUserPhoneOtp(session.userId, phone)
    } catch (err) {
        console.error('sendMobileVerificationOtp error:', err)
        return { ok: false, error: 'Unable to send SMS OTP right now. Please try again.' }
    }
}

export async function verifyMobileOtpCode(phone: string, otp: string) {
    const session = await getSession()
    if (!session) {
        return { ok: false, error: 'Please sign in to verify your mobile number.' }
    }

    try {
        const { confirmUserPhoneOtp } = await import('@/lib/sms')
        const res = await confirmUserPhoneOtp(session.userId, phone, otp)
        if (res.ok) {
            revalidatePath('/dashboard/user/post')
            revalidatePath('/dashboard/user/profile')
            revalidatePath('/dashboard/admin/users')
        }
        return res
    } catch (err) {
        console.error('verifyMobileOtpCode error:', err)
        return { ok: false, error: 'Unable to verify OTP right now. Please try again.' }
    }
}

