export default function AdminLoading() {
    return (
        <div className="admin-page-stack" style={{ minHeight: '78vh' }}>
            {/* Executive Header Banner Skeleton */}
            <div
                className="admin-panel"
                style={{
                    padding: '1.15rem 1.35rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <div style={{ width: '130px', height: '20px', background: 'hsl(var(--border))', borderRadius: '999px', animation: 'pulse 1.5s infinite' }} />
                    <div style={{ width: '230px', height: '28px', background: 'hsl(var(--border))', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
                    <div style={{ width: '290px', height: '13px', background: 'hsl(var(--border))', borderRadius: '6px', animation: 'pulse 1.5s infinite', opacity: 0.65 }} />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <div style={{ width: '150px', height: '34px', background: 'hsl(var(--border))', borderRadius: '999px', animation: 'pulse 1.5s infinite' }} />
                    <div style={{ width: '88px', height: '34px', background: 'hsl(var(--border))', borderRadius: '999px', animation: 'pulse 1.5s infinite' }} />
                </div>
            </div>

            {/* Navigation Strip Skeleton */}
            <div
                className="admin-panel"
                style={{
                    padding: '0.55rem 0.7rem',
                    display: 'flex',
                    gap: '0.45rem',
                    overflow: 'hidden',
                }}
            >
                {[110, 125, 115, 130, 105, 95, 110].map((w, idx) => (
                    <div
                        key={idx}
                        style={{
                            width: `${w}px`,
                            height: '32px',
                            borderRadius: '9px',
                            background: 'hsl(var(--border))',
                            animation: 'pulse 1.5s infinite',
                            opacity: idx === 0 ? 0.95 : 0.55,
                            flexShrink: 0,
                        }}
                    />
                ))}
            </div>

            {/* KPI Cards Row Skeleton */}
            <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
                {[1, 2, 3, 4, 5].map((i) => (
                    <div
                        key={i}
                        className="admin-kpi-card"
                        style={{ gap: '0.55rem' }}
                    >
                        <div style={{ width: '62%', height: '12px', background: 'hsl(var(--border))', borderRadius: '4px', animation: 'pulse 1.5s infinite' }} />
                        <div style={{ width: '74%', height: '26px', background: 'hsl(var(--border))', borderRadius: '6px', animation: 'pulse 1.5s infinite' }} />
                        <div style={{ width: '48%', height: '11px', background: 'hsl(var(--border))', borderRadius: '4px', animation: 'pulse 1.5s infinite', opacity: 0.6 }} />
                    </div>
                ))}
            </div>

            {/* Chart Area Skeleton */}
            <div
                className="admin-panel"
                style={{
                    padding: '1.35rem',
                    minHeight: '340px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ width: '220px', height: '20px', background: 'hsl(var(--border))', borderRadius: '6px', animation: 'pulse 1.5s infinite' }} />
                    <div style={{ width: '160px', height: '28px', background: 'hsl(var(--border))', borderRadius: '999px', animation: 'pulse 1.5s infinite' }} />
                </div>
                <div
                    style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: '0.85rem',
                        paddingTop: '1.5rem',
                        paddingBottom: '0.5rem',
                    }}
                >
                    {[35, 55, 42, 75, 60, 85, 50, 65, 90, 70, 80, 95].map((height, i) => (
                        <div
                            key={i}
                            style={{
                                flex: 1,
                                height: `${height}%`,
                                background: 'hsl(var(--border))',
                                borderRadius: '6px 6px 0 0',
                                animation: 'pulse 1.5s infinite',
                                opacity: 0.55,
                            }}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}
