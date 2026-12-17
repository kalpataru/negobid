export default function Logo({ size = 'medium' }: { size?: 'small' | 'medium' | 'large' }) {
    const s = size === 'small' ? '1.22rem' : size === 'large' ? '2.35rem' : '1.62rem'
    const iconSize = size === 'small' ? 28 : size === 'large' ? 46 : 34
    return (
        <div
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontWeight: 900,
                fontSize: s,
                letterSpacing: '-0.03em',
                color: 'hsl(var(--text-primary))',
                fontFamily: 'var(--font-heading), var(--font-inter), sans-serif',
            }}
        >
            <img
                src="/logo-icon.png"
                alt="NegoBid"
                width={iconSize}
                height={iconSize}
                style={{
                    width: `${iconSize}px`,
                    height: `${iconSize}px`,
                    borderRadius: '22%',
                    objectFit: 'contain',
                    flexShrink: 0,
                    boxShadow: '0 3px 10px hsl(25 95% 53% / 0.28)',
                }}
            />
            <span
                style={{
                    background: 'linear-gradient(135deg, hsl(25 95% 53%), hsl(340 80% 55%))',
                    color: '#ffffff',
                    padding: '0.09em 0.42em',
                    borderRadius: '0.34em',
                    boxShadow: '0 3px 10px hsl(25 95% 53% / 0.3)',
                }}
            >
                Nego
            </span>
            <span style={{ color: 'hsl(var(--text-primary))' }}>Bid</span>
        </div>
    )
}
