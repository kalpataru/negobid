import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import Link from 'next/link'
import { updateProfile, updatePrivacySettings, updateBusinessProfile } from '@/app/actions/user'
import { BUSINESS_TYPES, SUPPORTED_COUNTRIES, SUPPORTED_CURRENCIES } from '@/lib/negobid-meta'
import { getUserPrivacySettings, hasUserUnlockedPrivacy } from '@/lib/privacy-origin'
import ImageUpload from '@/components/image-upload'
import ProfileEmailBadge from '@/components/profile-email-badge'
import PhoneVerificationCard from '@/components/phone-verification-card'
import { isUserPhoneVerified } from '@/lib/sms'
import { getCanonicalSellerHandle } from '@/lib/seo'
import { getUserSellerTier } from '@/lib/seller-identity'

export const dynamic = 'force-dynamic'

export default async function ProfilePage({
    searchParams,
}: {
    searchParams: Promise<{ success?: string; error?: string }>
}) {
    let session = null
    try {
        session = await getSession()
    } catch {
        // Silent
    }
    if (!session) {
        return (
            <div className="container card" style={{ padding: '2rem', textAlign: 'center', marginTop: '2rem' }}>
                Unauthorized
            </div>
        )
    }

    const params = await searchParams
    const success = params.success
    const error = params.error

    let user: any = null
    try {
        user = await prisma.user.findUnique({
            where: { id: session.userId },
        })
    } catch (err) {
        console.error('Error fetching user in ProfilePage:', err)
    }

    if (!user) {
        return (
            <div className="container card" style={{ padding: '2rem', textAlign: 'center', marginTop: '2rem' }}>
                User not found
            </div>
        )
    }

    const isPremium = user.role === 'PREMIUM'
    const isAdmin = user.role === 'ADMIN'
    const isMod = user.role === 'MODERATOR'
    const sellerHandle = getCanonicalSellerHandle(user)
    const [privacy, privacyUnlocked, phoneCheck, verifyFlags, sellerTier] = await Promise.all([
        getUserPrivacySettings(user.id, user.showPhonePublicly),
        hasUserUnlockedPrivacy(user.id, user.role),
        isUserPhoneVerified(user.id, user.phone),
        prisma.systemSetting
            .findMany({
                where: {
                    key: { in: ['require_email_verification_for_ads', 'sms_verification_enabled'] },
                },
            })
            .catch(() => []),
        getUserSellerTier(user.id, user.role),
    ])
    const isFreeTier = sellerTier === 'FREE'
    const vfMap = new Map((verifyFlags || []).map(r => [r.key, r.value]))
    const requireEmailForAds = vfMap.get('require_email_verification_for_ads') === 'true'
    const smsVerificationEnabled = vfMap.get('sms_verification_enabled') === 'true'
    const isPhoneVerified = isAdmin || isMod || phoneCheck.verified

    return (
        <div className="animate-slide-up" style={{ width: '100%', paddingBottom: '2rem' }}>
            {/* Header Banner */}
            <div
                className="dashboard-hero-banner"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                    borderRadius: '18px',
                }}
            >
                <div>
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.18rem 0.65rem',
                            borderRadius: '9999px',
                            background: 'hsl(var(--primary) / 0.12)',
                            color: 'hsl(var(--primary))',
                            fontSize: '0.7rem',
                            fontWeight: 850,
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            marginBottom: '0.35rem',
                        }}
                    >
                        <span>⚙️ Account &amp; Storefront Studio</span>
                    </div>
                    <h1 style={{ fontSize: 'clamp(1.35rem, 2.8vw, 1.75rem)', fontWeight: 900, marginBottom: '0.2rem', letterSpacing: '-0.03em', color: 'hsl(var(--text-primary))' }}>
                        Business Storefront, Profile &amp; Security
                    </h1>
                    <p style={{ color: 'var(--muted)', fontSize: '0.85rem', margin: 0 }}>
                        Configure your company name, seller role, GSTIN badge, contact preferences, and account security on NegoBid.
                    </p>
                </div>

                <Link
                    href={`/seller/${sellerHandle}`}
                    className="btn btn-secondary btn-sm"
                    style={{ borderRadius: '999px', fontWeight: 750, background: 'hsl(var(--bg-card))' }}
                >
                    🏢 View Public Business Storefront &rarr;
                </Link>
            </div>

            {success && (
                <div
                    role="status"
                    style={{
                        padding: '0.85rem 1.15rem',
                        background: 'hsl(140 70% 45% / 0.1)',
                        color: 'hsl(140 70% 32%)',
                        borderRadius: '12px',
                        marginBottom: '1.15rem',
                        fontSize: '0.86rem',
                        fontWeight: 750,
                        border: '1.5px solid hsl(140 70% 45% / 0.28)',
                    }}
                >
                    {success === 'privacy'
                        ? '🔒 Privacy settings saved! Your public listing visibility has been updated immediately.'
                        : success === 'business'
                          ? '🏢 Business & Storefront details saved! They will now auto-fill on your product listings and RFQ bids.'
                          : '✓ Profile updated successfully!'}
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    style={{
                        padding: '0.85rem 1.15rem',
                        background: 'hsl(var(--danger) / 0.1)',
                        color: 'hsl(var(--danger))',
                        borderRadius: '12px',
                        marginBottom: '1.15rem',
                        fontSize: '0.86rem',
                        fontWeight: 750,
                        border: '1.5px solid hsl(var(--danger) / 0.25)',
                    }}
                >
                    ✕ {error}
                </div>
            )}

            {/* ── BUSINESS DETAILS & SELLER STOREFRONT PROFILE (No Password Required) ── */}
            <form
                action={updateBusinessProfile}
                className="card"
                style={{
                    padding: '1.25rem 1.35rem',
                    borderRadius: '18px',
                    marginBottom: '1.25rem',
                    border: '1.5px solid rgba(5, 150, 105, 0.35)',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.06) 0%, hsl(var(--bg-card)) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.95rem',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                            🏢 Business Details, GSTIN &amp; Seller Identity
                        </h2>
                        <p style={{ margin: '0.22rem 0 0', fontSize: '0.81rem', color: 'var(--muted)' }}>
                            Shown on your public Seller Storefront, product listings, and structured bids on Buyer Requirements (RFQs).
                        </p>
                    </div>
                    <span className="badge" style={{ fontSize: '0.72rem', fontWeight: 850, background: 'rgba(16, 185, 129, 0.14)', color: '#047857' }}>
                        {user.gstin ? '✓ GST Registered Seller' : `🔨 ${user.bidCredits ?? 25} Bid Credits Available`}
                    </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.8rem' }}>
                    <div>
                        <label htmlFor="biz-company" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            Company / Business / Trade Name
                        </label>
                        <input
                            id="biz-company"
                            name="companyName"
                            type="text"
                            maxLength={120}
                            defaultValue={user.companyName || ''}
                            placeholder="e.g. Apex Packaging & Polymers Pvt. Ltd."
                            className="mai-input"
                        />
                    </div>

                    <div>
                        <label htmlFor="biz-role" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            Marketplace Role
                        </label>
                        <select
                            id="biz-role"
                            name="businessRole"
                            defaultValue={user.businessRole || 'BOTH'}
                            className="mai-select"
                        >
                            <option value="BOTH">🔄 Both Buyer &amp; Seller</option>
                            <option value="SELLER">🏢 Seller / Manufacturer / Agency</option>
                            <option value="BUYER">🎯 Procurement Buyer (Post RFQs)</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="biz-type" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            Business Category / Seller Type
                        </label>
                        <select
                            id="biz-type"
                            name="businessType"
                            defaultValue={user.businessType || 'MANUFACTURER'}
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
                        <label htmlFor="biz-gstin" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            15-Digit GSTIN (Trust Badge)
                        </label>
                        <input
                            id="biz-gstin"
                            name="gstin"
                            type="text"
                            maxLength={15}
                            defaultValue={user.gstin || ''}
                            placeholder="e.g. 27AABCU9603R1ZM"
                            className="mai-input"
                            style={{ textTransform: 'uppercase' }}
                        />
                    </div>

                    <div>
                        <label htmlFor="biz-country" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            Operating Country
                        </label>
                        <select
                            id="biz-country"
                            name="countryCode"
                            defaultValue={user.countryCode || 'IN'}
                            className="mai-select"
                        >
                            {SUPPORTED_COUNTRIES.map(c => (
                                <option key={c.code} value={c.code}>
                                    {c.flag} {c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="biz-currency" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            Default Deal Currency
                        </label>
                        <select
                            id="biz-currency"
                            name="defaultCurrency"
                            defaultValue={user.defaultCurrency || 'INR'}
                            className="mai-select"
                        >
                            {SUPPORTED_CURRENCIES.map(cur => (
                                <option key={cur.code} value={cur.code}>
                                    {cur.code} ({cur.symbol.trim()}) — {cur.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.77rem', color: 'hsl(var(--text-secondary))' }}>
                        💡 Saved details automatically pre-fill when you list products or bid on buyer requirements.
                    </span>
                    <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        style={{
                            borderRadius: '999px',
                            fontWeight: 850,
                            padding: '0.58rem 1.35rem',
                            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                        }}
                    >
                        🏢 Save Business Details
                    </button>
                </div>
            </form>

            {/* ── INSTANT ACCOUNT PRIVACY CONTROLS (No Password Required) ── */}
            <form
                action={updatePrivacySettings}
                className="card"
                style={{
                    padding: '1.2rem 1.35rem',
                    borderRadius: '18px',
                    marginBottom: '1.25rem',
                    border: '1.5px solid hsl(var(--primary) / 0.35)',
                    background: 'linear-gradient(135deg, hsl(var(--primary) / 0.04) 0%, hsl(var(--bg-card)) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.9rem',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: 'hsl(var(--text-primary))' }}>
                            🔒 Hide Address &amp; Personal Details Controls
                        </h2>
                        <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: 'var(--muted)' }}>
                            Hide your exact address/locality, phone number, and real name from the public across your ads.
                        </p>
                    </div>
                    <span className="badge badge-primary" style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                        {privacyUnlocked ? '✓ Privacy Shield Active' : '💎 ₹99 or Paid Plan Required'}
                    </span>
                </div>

                {!privacyUnlocked && (
                    <div
                        style={{
                            padding: '0.9rem 1.05rem',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, hsl(var(--primary) / 0.1) 0%, hsl(var(--accent) / 0.06) 100%)',
                            border: '1.5px solid hsl(var(--primary) / 0.35)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '0.75rem',
                        }}
                    >
                        <div style={{ fontSize: '0.8rem', lineHeight: 1.5, color: 'hsl(var(--text-primary))', flex: '1 1 260px' }}>
                            🛡️ <strong>Pay ₹99 or Upgrade Plan to Hide Your Address &amp; Personal Details:</strong> Unlock the ₹99 Privacy Shield while posting/editing an ad or upgrade to a Seller Plan from ₹149/month.
                        </div>
                        <Link
                            href="/pricing"
                            className="btn btn-primary btn-sm"
                            style={{ borderRadius: '999px', fontWeight: 850, padding: '0.48rem 1.05rem', textDecoration: 'none' }}
                        >
                            💎 Pay ₹99 or Upgrade Plan &rarr;
                        </Link>
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem', opacity: privacyUnlocked ? 1 : 0.6 }}>
                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.6rem',
                            padding: '0.75rem 0.9rem',
                            borderRadius: '12px',
                            border: '1px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-card))',
                            cursor: privacyUnlocked ? 'pointer' : 'not-allowed',
                        }}
                    >
                        <input
                            type="checkbox"
                            name="hideAddressPublicly"
                            value="true"
                            disabled={!privacyUnlocked}
                            defaultChecked={privacy.hideAddressPublicly}
                            style={{ width: '17px', height: '17px', marginTop: '2px', accentColor: 'hsl(var(--primary))' }}
                        />
                        <span>
                            <strong style={{ display: 'block', fontSize: '0.84rem' }}>📍 Hide My Exact Address</strong>
                            <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Hides your locality &amp; city address on public ad pages
                            </span>
                        </span>
                    </label>

                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.6rem',
                            padding: '0.75rem 0.9rem',
                            borderRadius: '12px',
                            border: '1px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-card))',
                            cursor: privacyUnlocked ? 'pointer' : 'not-allowed',
                        }}
                    >
                        <input
                            type="checkbox"
                            name="hidePhonePublicly"
                            value="true"
                            disabled={!privacyUnlocked}
                            defaultChecked={privacy.hidePhonePublicly}
                            style={{ width: '17px', height: '17px', marginTop: '2px', accentColor: 'hsl(var(--primary))' }}
                        />
                        <span>
                            <strong style={{ display: 'block', fontSize: '0.84rem' }}>📵 Hide Phone &amp; WhatsApp</strong>
                            <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Hides Call &amp; WhatsApp buttons on your ads (Chat-Only mode)
                            </span>
                        </span>
                    </label>

                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.6rem',
                            padding: '0.75rem 0.9rem',
                            borderRadius: '12px',
                            border: '1px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-card))',
                            cursor: privacyUnlocked ? 'pointer' : 'not-allowed',
                        }}
                    >
                        <input
                            type="checkbox"
                            name="hideNamePublicly"
                            value="true"
                            disabled={!privacyUnlocked}
                            defaultChecked={privacy.hideNamePublicly}
                            style={{ width: '17px', height: '17px', marginTop: '2px', accentColor: 'hsl(var(--primary))' }}
                        />
                        <span>
                            <strong style={{ display: 'block', fontSize: '0.84rem' }}>🕶️ Hide My Real Name</strong>
                            <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Displays your chosen Public Alias instead of your real name
                            </span>
                        </span>
                    </label>

                    <label
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.6rem',
                            padding: '0.75rem 0.9rem',
                            borderRadius: '12px',
                            border: '1px solid hsl(var(--border))',
                            background: 'hsl(var(--bg-card))',
                            cursor: privacyUnlocked ? 'pointer' : 'not-allowed',
                        }}
                    >
                        <input
                            type="checkbox"
                            name="hideSellerProfile"
                            value="true"
                            disabled={!privacyUnlocked}
                            defaultChecked={privacy.hideSellerProfile}
                            style={{ width: '17px', height: '17px', marginTop: '2px', accentColor: 'hsl(var(--primary))' }}
                        />
                        <span>
                            <strong style={{ display: 'block', fontSize: '0.84rem' }}>🚫 Make Seller Profile Private</strong>
                            <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Hides your public profile page &amp; &quot;View All Listings&quot; link
                            </span>
                        </span>
                    </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ flex: '1 1 260px', maxWidth: '380px' }}>
                        <label htmlFor="privacy-alias" className="mai-label" style={{ display: 'block', marginBottom: '0.28rem' }}>
                            Public Display Alias (used when &quot;Hide My Real Name&quot; is on)
                        </label>
                        <input
                            id="privacy-alias"
                            name="publicAlias"
                            type="text"
                            maxLength={40}
                            defaultValue={privacy.publicAlias || 'Private Seller'}
                            placeholder="e.g. Private Seller, Verified Owner"
                            className="mai-input"
                            style={{ padding: '0.48rem 0.8rem', fontSize: '0.84rem' }}
                        />
                    </div>
                    <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        style={{ borderRadius: '999px', fontWeight: 850, padding: '0.58rem 1.3rem' }}
                    >
                        🔒 Save Privacy Settings
                    </button>
                </div>
            </form>

            <div className="seller-studio-grid">
                {/* Left Column: Settings Form */}
                <div className="mai-form-shell">
                    <form action={updateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                        <div className="mai-form-section">
                            <div className="mai-form-section-header">
                                <span className="mai-step-badge">1</span>
                                <div>
                                    <h2 className="mai-form-section-title">Owner / Contact Identity</h2>
                                    <p className="mai-form-section-sub">Shown on your business storefront, product listings, and deal threads</p>
                                </div>
                            </div>

                            <div>
                                <label className="mai-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                                    Profile Picture / Avatar
                                </label>
                                <ImageUpload name="avatar" initialValue={user.avatar || ''} />
                            </div>

                            <div className="mai-form-row-2">
                                <div className="mai-field">
                                    <label htmlFor="prof-name" className="mai-label">
                                        Full Name <span className="mai-req">*</span>
                                    </label>
                                    <input
                                        id="prof-name"
                                        name="name"
                                        type="text"
                                        defaultValue={user.name || ''}
                                        required
                                        className="mai-input"
                                    />
                                </div>

                                <div className="mai-field">
                                    <label htmlFor="prof-username" className="mai-label">
                                        Seller Handle (Username)
                                    </label>
                                    <input
                                        id="prof-username"
                                        name="username"
                                        type="text"
                                        defaultValue={user.username || ''}
                                        placeholder="e.g. apex_packaging"
                                        className="mai-input"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mai-form-section">
                            <div className="mai-form-section-header">
                                <span className="mai-step-badge">2</span>
                                <div>
                                    <h2 className="mai-form-section-title">Contact &amp; Privacy</h2>
                                    <p className="mai-form-section-sub">Control how verified buyers contact you</p>
                                </div>
                            </div>

                            <div className="mai-form-row-2">
                                <div className="mai-field">
                                    <label htmlFor="prof-email" className="mai-label">
                                        Registered Email Address
                                    </label>
                                    <input
                                        id="prof-email"
                                        type="email"
                                        disabled
                                        value={user.email}
                                        className="mai-input"
                                        style={{ background: 'hsl(var(--bg-surface))', color: 'var(--muted)', cursor: 'not-allowed' }}
                                    />
                                    <ProfileEmailBadge
                                        email={user.email}
                                        isVerified={Boolean(user.emailVerified)}
                                        role={user.role || 'USER'}
                                        isRequiredForPosting={requireEmailForAds}
                                    />
                                    <span style={{ fontSize: '0.73rem', color: 'var(--muted)', display: 'block', marginTop: '0.25rem' }}>
                                        🔒 Your email address is always kept private and never shown publicly.
                                    </span>
                                </div>

                                <div className="mai-field">
                                    <label htmlFor="prof-phone" className="mai-label">
                                        Mobile / WhatsApp Number
                                    </label>
                                    <input
                                        id="prof-phone"
                                        name="phone"
                                        type="tel"
                                        defaultValue={user.phone || ''}
                                        placeholder="+91 98765 43210"
                                        className="mai-input"
                                    />
                                    <PhoneVerificationCard
                                        initialPhone={user.phone || ''}
                                        isVerified={isPhoneVerified}
                                        isMandatory={smsVerificationEnabled && !isPhoneVerified}
                                        compact
                                    />
                                    {isFreeTier ? (
                                        <div
                                            style={{
                                                marginTop: '0.5rem',
                                                padding: '0.5rem 0.7rem',
                                                borderRadius: '9px',
                                                background: 'hsl(var(--bg-surface))',
                                                border: '1px solid hsl(var(--border))',
                                                fontSize: '0.75rem',
                                                color: 'hsl(var(--text-secondary))',
                                                lineHeight: 1.45,
                                            }}
                                        >
                                            🔒 <strong>Hidden Publicly on Free Plan:</strong> Your phone number, email &amp; web links are automatically hidden on your profile and free ads (buyers message via In-App Chat).{' '}
                                            <Link href="/pricing" style={{ color: 'hsl(var(--primary))', fontWeight: 800 }}>
                                                Upgrade or pay ₹99/ad
                                            </Link>{' '}
                                            to display phone &amp; links publicly.
                                        </div>
                                    ) : (
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.78rem', fontWeight: 650, cursor: 'pointer', color: 'hsl(var(--text-secondary))', marginTop: '0.45rem' }}>
                                            <input
                                                name="showPhonePublicly"
                                                type="checkbox"
                                                value="true"
                                                defaultChecked={user.showPhonePublicly ?? true}
                                                style={{ width: '16px', height: '16px', accentColor: 'hsl(var(--primary))', cursor: 'pointer' }}
                                            />
                                            <span>Show phone number on my ads &amp; profile (uncheck for chat-only)</span>
                                        </label>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mai-form-section" style={{ borderBottom: 'none', paddingBottom: '0.2rem' }}>
                            <div className="mai-form-section-header">
                                <span className="mai-step-badge">3</span>
                                <div>
                                    <h2 className="mai-form-section-title">Password &amp; Security</h2>
                                    <p className="mai-form-section-sub">Enter your current password to confirm profile updates</p>
                                </div>
                            </div>

                            <div className="mai-form-row-2">
                                <div className="mai-field">
                                    <label htmlFor="prof-new-pw" className="mai-label">
                                        New Password (Optional)
                                    </label>
                                    <input
                                        id="prof-new-pw"
                                        name="newPassword"
                                        type="password"
                                        placeholder="Leave blank to keep current"
                                        className="mai-input"
                                    />
                                </div>

                                <div className="mai-field">
                                    <label htmlFor="prof-cur-pw" className="mai-label">
                                        Current Password <span className="mai-req">*</span>
                                    </label>
                                    <input
                                        id="prof-cur-pw"
                                        name="currentPassword"
                                        type="password"
                                        required
                                        placeholder="Enter current password to save"
                                        className="mai-input"
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            style={{ width: '100%', justifyContent: 'center', padding: '0.78rem 1.2rem', fontWeight: 850, borderRadius: '12px', fontSize: '0.94rem' }}
                        >
                            💾 Save Profile Changes
                        </button>
                    </form>
                </div>

                {/* Right Sticky Column: Storefront Card & Membership Tier */}
                <aside className="seller-studio-aside">
                    <div
                        className="card"
                        style={{
                            padding: '1.15rem',
                            borderRadius: '18px',
                            border: '1px solid hsl(var(--border))',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.85rem',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            {user.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt={user.name || 'Seller'}
                                    style={{ width: '52px', height: '52px', borderRadius: '14px', objectFit: 'cover', border: '1px solid hsl(var(--border))' }}
                                />
                            ) : (
                                <div
                                    style={{
                                        width: '52px',
                                        height: '52px',
                                        borderRadius: '14px',
                                        background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))',
                                        color: '#ffffff',
                                        fontWeight: 900,
                                        fontSize: '1.25rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                    }}
                                >
                                    {(user.name || 'S').charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 850, fontSize: '0.98rem', color: 'hsl(var(--text-primary))' }}>
                                    {user.name || 'Seller'}
                                </div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                                    {user.username ? `@${user.username}` : 'Public Marketplace Seller'}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem', padding: '0.7rem', borderRadius: '12px', background: 'hsl(var(--bg-surface) / 0.65)', border: '1px solid hsl(var(--border) / 0.8)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--muted)' }}>Account Tier</span>
                                <span style={{ fontWeight: 800, color: isPremium ? '#8b5cf6' : 'hsl(var(--primary))' }}>
                                    {isAdmin ? '👑 Admin' : isMod ? '🛡️ Moderator' : isPremium ? '💎 Pro Seller' : 'Starter Free'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--muted)' }}>Email Status</span>
                                <span style={{ fontWeight: 800, color: user.emailVerified ? '#10b981' : '#f59e0b' }}>
                                    {user.emailVerified ? '✓ Verified' : 'Pending'}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--muted)' }}>Member Since</span>
                                <span style={{ fontWeight: 700, color: 'hsl(var(--text-primary))' }}>
                                    {new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                                </span>
                            </div>
                        </div>

                        {isFreeTier && (
                            <Link
                                href="/pricing"
                                className="btn btn-primary btn-sm"
                                style={{ width: '100%', justifyContent: 'center', borderRadius: '11px', fontWeight: 800, padding: '0.58rem 0.9rem' }}
                            >
                                💎 Upgrade Plan — From ₹149/mo
                            </Link>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    )
}
