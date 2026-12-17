'use client'

import { triggerAppInstall } from './pwa-install-banner'

export default function InstallAppBtn({ className, style }: { className?: string, style?: React.CSSProperties }) {
  return (
    <button
      type="button"
      onClick={triggerAppInstall}
      className={className || 'btn btn-secondary btn-sm'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        cursor: 'pointer',
        fontWeight: 750,
        ...style
      }}
      title="Install MyAdsIndia App on your Phone"
    >
      <span>📲</span>
      <span>Install Mobile App</span>
    </button>
  )
}
