import React from 'react'

export function NegoBidIcon({
  size = 32,
  className,
  style,
}: {
  size?: number
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        display: 'block',
        filter: 'drop-shadow(0 3px 8px rgba(15, 23, 42, 0.22))',
        ...style,
      }}
    >
      <defs>
        <linearGradient id="nbShieldGrad" x1="2" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id="nbSaffronGrad" x1="12" y1="38" x2="52" y2="13" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5A00" />
          <stop offset="100%" stopColor="#FFB224" />
        </linearGradient>
        <linearGradient id="nbBlueGrad" x1="52" y1="26" x2="12" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="nbRimGrad" x1="2" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A00" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15.5" fill="url(#nbShieldGrad)" />
      <rect
        x="2.9"
        y="2.9"
        width="58.2"
        height="58.2"
        rx="14.6"
        stroke="url(#nbRimGrad)"
        strokeWidth="1.8"
      />
      <path
        d="M15.5 32.5L26.8 21.2L34.2 28.6L44.2 18.6"
        stroke="url(#nbSaffronGrad)"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M50.5 13.5V26.5L37.5 13.5H50.5Z" fill="url(#nbSaffronGrad)" />
      <path
        d="M48.5 31.5L37.2 42.8L29.8 35.4L19.8 45.4"
        stroke="url(#nbBlueGrad)"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13.5 50.5V37.5L26.5 50.5H13.5Z" fill="url(#nbBlueGrad)" />
      <path d="M32 27.4L36.6 32L32 36.6L27.4 32L32 27.4Z" fill="#FFFFFF" />
    </svg>
  )
}

export default function Logo({
  size = 'medium',
  lightText = false,
}: {
  size?: 'small' | 'medium' | 'large'
  lightText?: boolean
}) {
  const s = size === 'small' ? '1.3rem' : size === 'large' ? '2.25rem' : '1.55rem'
  const iconSize = size === 'small' ? 32 : size === 'large' ? 46 : 36
  return (
    <span
      aria-label="NegoBid"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.52rem',
        fontWeight: 900,
        fontSize: s,
        letterSpacing: '-0.035em',
        lineHeight: 1,
        fontFamily: 'var(--font-heading), var(--font-inter), sans-serif',
      }}
    >
      <NegoBidIcon size={iconSize} />
      <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'baseline' }}>
        <span style={{ color: lightText ? '#ffffff' : 'hsl(var(--text-primary))' }}>Nego</span>
        <span
          style={{
            background: 'linear-gradient(135deg, #FF6B00 0%, #EA580C 60%, #E11D48 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Bid
        </span>
      </span>
    </span>
  )
}
