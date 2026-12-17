import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import EditAdForm from '@/components/edit-ad-form'
import { updateAd } from '@/app/actions/ad'
import { getAdPrivacySettings, hasUserUnlockedPrivacy } from '@/lib/privacy-origin'
import { getAdRejectionReason } from '@/lib/admin-notifications'
import { adHasRealImage } from '@/lib/image-helper'
import { resolveSellerPlanLimits } from '@/lib/ad-quality'
import AdminAiImageButton from '@/components/admin/admin-ai-image-button'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function EditAdPage({ params }: { params: Promise<{ id: string }> }) {
    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }
    if (!session) redirect('/auth/login')

    const { id } = await params

    let ad: any = null
    try {
        ad = await prisma.ad.findUnique({ where: { id } })
    } catch (err) {
        console.error('Error fetching ad in EditAdPage:', err)
    }

    if (!ad) notFound()
    const isStaff = session.role === 'ADMIN' || session.role === 'MODERATOR'
    const isAdminOnly = session.role === 'ADMIN'
    if (ad.userId !== session.userId && !isStaff) {
        redirect('/dashboard/user/ads')
    }

    const updateActionWithId = updateAd.bind(null, id)
    const [initialPrivacy, userUnlocked, rejectionReason, imagePolicyRow, aiPlanRows] = await Promise.all([
        getAdPrivacySettings(ad.id),
        hasUserUnlockedPrivacy(ad.userId, session.role),
        ad.status === 'REJECTED' ? getAdRejectionReason(ad.id) : Promise.resolve(null),
        prisma.systemSetting.findUnique({ where: { key: 'require_images_for_ads' } }).catch(() => null),
        prisma.systemSetting
            .findMany({
                where: {
                    key: {
                        in: [
                            `user_plan_${session.userId}`,
                            `user_post_boost_credit_${session.userId}`,
                            'privacy_controls_panel_enabled',
                        ],
                    },
                },
            })
            .catch(() => []),
    ])
    const isPrivacyUnlocked = Boolean(userUnlocked || isStaff || ad.isFeatured)
    const aiMap = new Map(aiPlanRows.map(r => [r.key, r.value]))
    let hasPaidSellerPlan = session.role === 'PREMIUM' || isStaff
    let parsedPlanKey: string | null = null
    const rawPlanStr = aiMap.get(`user_plan_${session.userId}`)
    if (rawPlanStr) {
        try {
            const pt = JSON.parse(rawPlanStr)?.planType
            parsedPlanKey = pt || null
            if (pt === 'SMART_SELLER' || pt === 'PRO_SELLER' || pt === 'BUSINESS_HUB') {
                hasPaidSellerPlan = true
            }
        } catch {
            // ignore
        }
    }
    const maxPhotosForEditor = resolveSellerPlanLimits(session.role, parsedPlanKey).maxPhotosPerAd
    let hasBoostCredit = false
    const rawBoostStr = aiMap.get(`user_post_boost_credit_${session.userId}`)
    if (rawBoostStr) {
        try {
            hasBoostCredit = Boolean(JSON.parse(rawBoostStr)?.available)
        } catch {
            hasBoostCredit = false
        }
    }
    const isAiStudioUnlocked = Boolean(hasPaidSellerPlan || hasBoostCredit || ad.isFeatured)
    const isPrivacyPanelEnabled = aiMap.get('privacy_controls_panel_enabled') === 'true'
    const isImageRequired = true
    const hasRealImage = adHasRealImage(ad.images)

    return (
        <div className="animate-slide-up" style={{ width: '100%', maxWidth: '960px', paddingBottom: '2.5rem' }}>
            <div
                className="dashboard-hero-banner"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.65rem',
                    flexWrap: 'wrap',
                    gap: '0.6rem',
                    borderRadius: '15px',
                }}
            >
                <div>
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.38rem',
                            padding: '0.16rem 0.6rem',
                            borderRadius: '999px',
                            background: 'hsl(var(--primary) / 0.12)',
                            color: 'hsl(var(--primary))',
                            fontSize: '0.7rem',
                            fontWeight: 850,
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            marginBottom: '0.3rem',
                        }}
                    >
                        <span>✏️ Listing Editor</span>
                    </div>
                    <h1 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.7rem)', fontWeight: 900, margin: 0, color: 'hsl(var(--text-primary))' }}>
                        Edit Classified Listing
                    </h1>
                    <p style={{ color: 'var(--muted)', fontSize: '0.85rem', margin: '0.15rem 0 0' }}>
                        Update details, photos, location, or pricing for &quot;{ad.title}&quot;
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Link
                        href={`/ads/${ad.slug || ad.id}`}
                        className="btn btn-secondary btn-sm"
                        style={{ borderRadius: '999px', fontWeight: 750, background: 'hsl(var(--bg-card))' }}
                    >
                        🔗 View Ad
                    </Link>
                    <Link
                        href={isStaff ? '/dashboard/moderator?tab=all' : '/dashboard/user/ads'}
                        className="btn btn-secondary btn-sm"
                        style={{ borderRadius: '999px', fontWeight: 750, background: 'hsl(var(--bg-card))' }}
                    >
                        &larr; {isStaff ? 'All Ads Manager' : 'My Listings'}
                    </Link>
                </div>
            </div>

            {ad.status === 'REJECTED' && (
                <div
                    role="alert"
                    style={{
                        padding: '1rem 1.15rem',
                        marginBottom: '1.15rem',
                        borderRadius: '15px',
                        background: 'hsl(var(--danger) / 0.08)',
                        border: '1.5px solid hsl(var(--danger) / 0.32)',
                    }}
                >
                    <div
                        style={{
                            fontSize: '0.84rem',
                            fontWeight: 850,
                            color: 'hsl(var(--danger))',
                            marginBottom: '0.25rem',
                        }}
                    >
                        ⚠️ Action Required to Publish: {rejectionReason?.label || 'Listing Correction Needed'}
                    </div>
                    <p
                        style={{
                            margin: 0,
                            fontSize: '0.83rem',
                            color: 'hsl(var(--text-primary))',
                            lineHeight: 1.5,
                        }}
                    >
                        {rejectionReason?.message ||
                            'Please update your photos, title, and description with clear, accurate details.'}{' '}
                        <strong>Save your changes below to automatically resubmit this ad for approval!</strong>
                    </p>
                </div>
            )}

            {/* Admin-Only AI Image Generator (Strictly hidden from regular users and moderators) */}
            {isAdminOnly && !hasRealImage && (
                <div
                    style={{
                        padding: '0.9rem 1.15rem',
                        marginBottom: '1.15rem',
                        borderRadius: '15px',
                        background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.08) 0%, hsl(var(--bg-card)) 100%)',
                        border: '1.5px solid rgba(124, 58, 237, 0.32)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.85rem',
                        flexWrap: 'wrap',
                    }}
                >
                    <div style={{ flex: 1, minWidth: '220px' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 850, color: '#6d28d9', marginBottom: '0.15rem' }}>
                            👑 Admin Only · No Listing Photo Uploaded
                        </div>
                        <p style={{ margin: 0, fontSize: '0.79rem', color: 'var(--muted)', lineHeight: 1.45 }}>
                            Auto-generate a realistic AI photo matching this post&apos;s title &amp; category and attach it automatically.
                        </p>
                    </div>
                    <AdminAiImageButton adId={ad.id} adTitle={ad.title} />
                </div>
            )}

            <EditAdForm
                key={ad.images || ad.id}
                ad={ad}
                updateAction={updateActionWithId}
                initialPrivacy={initialPrivacy}
                isPrivacyUnlocked={isPrivacyUnlocked}
                isPrivacyPanelEnabled={isPrivacyPanelEnabled}
                isAiStudioUnlocked={isAiStudioUnlocked}
                isImageRequired={isImageRequired}
                maxPhotos={maxPhotosForEditor}
                isAdmin={isAdminOnly}
            />
        </div>
    )
}
