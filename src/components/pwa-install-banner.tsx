'use client'

import { useState, useEffect } from 'react'

let globalDeferredPrompt: any = null

export function triggerAppInstall() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('trigger_pwa_install'))
  }
}

export default function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showGuideModal, setShowGuideModal] = useState(false)
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isPwa =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://')

      if (isPwa) {
        setIsStandalone(true)
        return
      }
    }

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          reg.update().catch(() => {})
        })
        .catch(() => {})
    }

    // Capture native beforeinstallprompt silently without showing any automatic popup
    const beforeInstallHandler = (e: any) => {
      e.preventDefault()
      globalDeferredPrompt = e
      setDeferredPrompt(e)
    }

    // Only trigger install prompt when user explicitly clicks an "Install App" button
    const triggerHandler = async () => {
      const prompt = globalDeferredPrompt || deferredPrompt
      if (prompt) {
        try {
          prompt.prompt()
          const choice = await prompt.userChoice
          if (choice.outcome === 'accepted') {
            setShowSuccessToast(true)
          }
          globalDeferredPrompt = null
          setDeferredPrompt(null)
        } catch {
          setShowGuideModal(true)
        }
      } else {
        setShowGuideModal(true)
      }
    }

    const appInstalledHandler = () => {
      setShowGuideModal(false)
      setShowSuccessToast(true)
      localStorage.setItem('pwa_installed', 'true')
      setTimeout(() => setShowSuccessToast(false), 5000)
    }

    window.addEventListener('beforeinstallprompt', beforeInstallHandler)
    window.addEventListener('trigger_pwa_install', triggerHandler)
    window.addEventListener('appinstalled', appInstalledHandler)

    return () => {
      window.removeEventListener('beforeinstallprompt', beforeInstallHandler)
      window.removeEventListener('trigger_pwa_install', triggerHandler)
      window.removeEventListener('appinstalled', appInstalledHandler)
    }
  }, [isStandalone, deferredPrompt])

  if (isStandalone) return null

  return (
    <>
      {showSuccessToast && (
        <div style={{
          position: 'fixed',
          top: '1.5rem',
          left: '1rem',
          right: '1rem',
          maxWidth: '440px',
          margin: '0 auto',
          background: 'hsl(140 70% 35%)',
          color: 'white',
          borderRadius: '14px',
          padding: '0.85rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          zIndex: 10001,
          animation: 'slideDown 0.3s ease'
        }}>
          <span style={{ fontSize: '1.4rem' }}>🎉</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>App Installed Successfully!</div>
            <div style={{ fontSize: '0.76rem', opacity: 0.95 }}>You can now launch MyAdsIndia directly from your home screen.</div>
          </div>
          <button
            type="button"
            onClick={() => setShowSuccessToast(false)}
            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '1rem' }}
          >
            ✕
          </button>
        </div>
      )}

      {showGuideModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.25rem'
        }} onClick={() => setShowGuideModal(false)}>
          <div style={{
            background: 'hsl(var(--bg-card))',
            color: 'hsl(var(--text-primary))',
            borderRadius: '20px',
            maxWidth: '420px',
            width: '100%',
            padding: '1.5rem',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
            border: '1px solid hsl(var(--border))',
            position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 850, margin: 0 }}>Install MyAdsIndia App</h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.1rem', cursor: 'pointer', color: 'var(--muted)' }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'hsl(var(--text-secondary))', lineHeight: 1.55, marginBottom: '1rem' }}>
              To add MyAdsIndia to your phone home screen:
            </p>
            <div style={{ fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.25rem' }}>
              <div><strong>Android (Chrome):</strong> Tap the browser menu <strong>(⋮)</strong> and choose <strong>&quot;Install App&quot;</strong> or <strong>&quot;Add to Home screen&quot;</strong>.</div>
              <div><strong>iPhone (Safari):</strong> Tap the <strong>Share</strong> button at the bottom and choose <strong>&quot;Add to Home Screen&quot;</strong>.</div>
            </div>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="btn btn-primary btn-sm"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  )
}
