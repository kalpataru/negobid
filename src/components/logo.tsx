export default function Logo({ size = 'medium' }: { size?: 'small' | 'medium' | 'large' }) {
    const s = size === 'small' ? '1.22rem' : size === 'large' ? '2.4rem' : '1.68rem'
    return (
        <div
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.42rem',
                fontWeight: 900,
                fontSize: s,
                letterSpacing: '-0.03em',
                color: 'hsl(var(--text-primary))',
            }}
        >
            <span
                style={{
                    background: 'linear-gradient(135deg, #1d4ed8 0%, #0f766e 100%)',
                    color: '#ffffff',
                    padding: '0.08rem 0.48rem',
                    borderRadius: '0.36em',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 3px 12px rgba(29, 78, 216, 0.28)',
                }}
            >
                Nego
            </span>
            <span style={{ color: 'hsl(var(--primary))' }}>Bid</span>
        </div>
    )
}
