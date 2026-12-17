export default function Logo({ size = 'medium' }: { size?: 'small' | 'medium' | 'large' }) {
    const s = size === 'small' ? '1.22rem' : size === 'large' ? '2.35rem' : '1.65rem'
    const iconSize = size === 'small' ? 26 : size === 'large' ? 44 : 34
    return (
        <div
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 900,
                fontSize: s,
                letterSpacing: '-0.03em',
                color: 'hsl(var(--text-primary))',
            }}
        >
            <svg
                width={iconSize}
                height={iconSize}
                viewBox="0 0 512 512"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                style={{ flexShrink: 0, filter: 'drop-shadow(0 3px 10px rgba(29, 78, 216, 0.25))' }}
            >
                <defs>
                    <linearGradient id="nb_logo_grad" x1="20" y1="20" x2="492" y2="492" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#1937A5" />
                        <stop offset="52%" stopColor="#1D4ED8" />
                        <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                </defs>
                <rect x="20" y="20" width="472" height="472" rx="118" fill="url(#nb_logo_grad)" />
                <path
                    d="M138 374V138L374 374V138"
                    stroke="white"
                    strokeWidth="58"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <circle cx="374" cy="133" r="38" fill="#6EE7B7" />
            </svg>
            <span>
                <span style={{ color: 'hsl(var(--text-primary))' }}>Nego</span>
                <span
                    style={{
                        background: 'linear-gradient(135deg, #1d4ed8 0%, #059669 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                    }}
                >
                    Bid
                </span>
            </span>
        </div>
    )
}
