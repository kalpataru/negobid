'use client'

import { useEffect, useState } from 'react'
import {
  detectBlockedAdText,
  detectPhoneOrUrlInAd,
  isParasiteSeoOrFakeAdSpam,
} from '@/lib/scam-filter'

export interface PolicyFlashItem {
  kind: 'photo' | 'text' | 'contact' | 'submit'
  severity: 'danger' | 'warning'
  title: string
  message: string
  canAutoStripContact?: boolean
}

export function evaluateLivePolicyViolation(params: {
  title: string
  description: string
  locality?: string
  customCategory?: string
  isPaidOrBoosted?: boolean
  photoError?: string | null
  submitError?: string | null
}): PolicyFlashItem | null {
  if (params.photoError && params.photoError.trim()) {
    return {
      kind: 'photo',
      severity: 'danger',
      title: '🚫 Non-Approved Photo Alert',
      message: params.photoError.replace(/^🚫\s*Non-Approved Photo Blocked:\s*/i, ''),
    }
  }

  const blocked = detectBlockedAdText({
    title: params.title,
    description: params.description,
    locality: params.locality,
    customCategory: params.customCategory,
  })
  if (blocked.blocked) {
    return {
      kind: 'text',
      severity: 'danger',
      title: blocked.alertTitle || '🚫 Non-Approved Text Detected',
      message:
        blocked.alertMessage ||
        'Your text contains prohibited, illegal, or AdSense-restricted keywords that cannot be published on MyAdsIndia.',
    }
  }

  if (
    (params.title.trim().length >= 5 || params.description.trim().length >= 15) &&
    isParasiteSeoOrFakeAdSpam(params.title, params.description)
  ) {
    return {
      kind: 'text',
      severity: 'danger',
      title: '🚫 Non-Approved Post Format Detected',
      message:
        'SEO guest-post blog articles, medical/YMYL essays, government-portal impersonation, unreleased product bait, and phone-number-only titles are not approved on MyAdsIndia. Please describe a genuine local item, job, or service.',
    }
  }

  if (!params.isPaidOrBoosted) {
    const contact = detectPhoneOrUrlInAd({
      title: params.title,
      description: params.description,
      locality: params.locality,
      customCategory: params.customCategory,
    })
    if (contact.hasUrl) {
      return {
        kind: 'contact',
        severity: 'warning',
        title: '⚠️ External Website Link Detected',
        message: `Detected "${contact.matches.slice(0, 2).join(', ')}". Phone numbers & email IDs are allowed for free, while external website URLs require removal in 1 tap below (or a ₹99 upgrade on submit).`,
        canAutoStripContact: true,
      }
    }
  }

  if (params.submitError && params.submitError.trim()) {
    return {
      kind: 'submit',
      severity: 'danger',
      title: '🚫 Listing Needs Attention Before Approval',
      message: params.submitError,
    }
  }

  return null
}

export default function PolicyFlashAlert({
  alert,
  onClearPhotoError,
  onClearSubmitError,
  onStripContacts,
}: {
  alert: PolicyFlashItem | null
  onClearPhotoError?: () => void
  onClearSubmitError?: () => void
  onStripContacts?: () => void
}) {
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)

  const alertKey = alert ? `${alert.kind}:${alert.title}:${alert.message}` : null

  useEffect(() => {
    if (!alertKey) {
      setDismissedKey(null)
    }
  }, [alertKey])

  if (!alert || (alertKey && dismissedKey === alertKey)) {
    return null
  }

  const isDanger = alert.severity === 'danger'

  const handleDismiss = () => {
    setDismissedKey(alertKey)
    if (alert.kind === 'photo') onClearPhotoError?.()
    if (alert.kind === 'submit') onClearSubmitError?.()
  }

  return (
    <>
      <style>{`
        @keyframes maiPolicyFlashIn {
          0% { opacity: 0; transform: translate(-50%, -18px) scale(0.97); }
          60% { opacity: 1; transform: translate(-50%, 3px) scale(1.01); }
          100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        @keyframes maiPolicyPulseRing {
          0%, 100% { box-shadow: 0 12px 32px rgba(220, 38, 38, 0.28), 0 0 0 3px rgba(239, 68, 68, 0.25); }
          50% { box-shadow: 0 14px 36px rgba(220, 38, 38, 0.4), 0 0 0 6px rgba(239, 68, 68, 0.14); }
        }
      `}</style>

      {/* Floating Viewport-Top Flash Alert Toast so users NEVER miss policy alerts even when scrolled */}
      <div
        role="alert"
        aria-live="assertive"
        style={{
          position: 'fixed',
          top: '4.4rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9950,
          width: 'min(94vw, 660px)',
          padding: '0.85rem 1.05rem',
          borderRadius: '14px',
          background: isDanger
            ? 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)'
            : 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
          border: `2px solid ${isDanger ? '#dc2626' : '#d97706'}`,
          color: isDanger ? '#991b1b' : '#92400e',
          animation: isDanger
            ? 'maiPolicyFlashIn 0.26s ease-out forwards, maiPolicyPulseRing 2.2s infinite'
            : 'maiPolicyFlashIn 0.26s ease-out forwards',
          boxShadow: isDanger
            ? '0 12px 32px rgba(220, 38, 38, 0.28)'
            : '0 12px 28px rgba(217, 119, 6, 0.22)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 900, fontSize: '0.88rem', marginBottom: '0.2rem' }}>
            {alert.title}
          </div>
          <div style={{ fontSize: '0.8rem', fontWeight: 650, lineHeight: 1.45 }}>
            {alert.message}
          </div>
          {alert.canAutoStripContact && onStripContacts && (
            <div style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={onStripContacts}
                style={{
                  padding: '0.3rem 0.78rem',
                  borderRadius: '999px',
                  border: 'none',
                  background: '#d97706',
                  color: '#ffffff',
                  fontSize: '0.75rem',
                  fontWeight: 850,
                  cursor: 'pointer',
                }}
              >
                🧹 Remove External Link in 1 Tap (Post Free)
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss policy alert"
          style={{
            background: 'rgba(0,0,0,0.07)',
            border: 'none',
            borderRadius: '8px',
            width: '26px',
            height: '26px',
            fontWeight: 900,
            fontSize: '0.85rem',
            color: 'inherit',
            cursor: 'pointer',
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ✕
        </button>
      </div>
    </>
  )
}
