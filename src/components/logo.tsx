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
        filter: 'drop-shadow(0 3px 8px rgba(255, 95, 0, 0.26))',
        ...style,
      }}
    >
      <defs>
        <linearGradient id="nbMarkGrad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7A00" />
          <stop offset="52%" stopColor="#FF5500" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="nbMarkRim" x1="8" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#nbMarkGrad)" />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="14.25"
        stroke="url(#nbMarkRim)"
        strokeWidth="1.5"
      />
      <path
        d="M15.6 46.4V18H23.5L38.3 36.8V21.5H45.6V46.4H38L23.1 27.3V46.4H15.6Z"
        fill="#FFFFFF"
      />
      <path d="M41.95 12.2L50.6 22H33.3L41.95 12.2Z" fill="#FFFFFF" />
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
  const s = size === 'small' ? '1.28rem' : size === 'large' ? '2.25rem' : '1.52rem'
  const iconSize = size === 'small' ? 30 : size === 'large' ? 46 : 34
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.48rem',
        fontWeight: 900,
        fontSize: s,
        letterSpacing: '-0.035em',
        lineHeight: 1,
        fontFamily: 'var(--font-heading), var(--font-inter), sans-serif',
      }}
    >
      <NegoBidIcon size={iconSize} />
      <span style={{ display: 'inline-flex', alignItems: 'baseline' }}>
        <span style={{ color: lightText ? '#ffffff' : 'hsl(var(--text-primary))' }}>Nego</span>
        <span
          style={{
            background: 'linear-gradient(135deg, #FF6B00 0%, #E11D48 100%)',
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
