'use client'

import { useState, useEffect, useCallback } from 'react'
import type { SystemMonitoringSnapshot } from '@/lib/monitoring'

export default function SystemMonitoringCard() {
    const [snapshot, setSnapshot] = useState<SystemMonitoringSnapshot | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchMonitoring = useCallback(async (forceRefresh = false) => {
        setLoading(true)
        setError(null)
        try {
            const url = forceRefresh ? '/api/admin/monitoring?refresh=true' : '/api/admin/monitoring'
            const res = await fetch(url, { cache: 'no-store' })
            if (!res.ok) {
                throw new Error('Could not load system telemetry')
            }
            const data = (await res.json()) as SystemMonitoringSnapshot
            setSnapshot(data)
        } catch (err: any) {
            setError(err?.message || 'Monitoring check failed')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        // Defer non-critical infra telemetry slightly so initial Admin Dashboard hydration & paint finish immediately
        const timer = window.setTimeout(() => {
            fetchMonitoring(false)
        }, 350)
        return () => window.clearTimeout(timer)
    }, [fetchMonitoring])

    const formatUptime = (seconds: number) => {
        const d = Math.floor(seconds / 86400)
        const h = Math.floor((seconds % 86400) / 3600)
        const m = Math.floor((seconds % 3600) / 60)
        if (d > 0) return `${d}d ${h}h ${m}m`
        if (h > 0) return `${h}h ${m}m`
        return `${m}m ${seconds % 60}s`
    }

    return (
        <div className="admin-panel" style={{ marginBottom: '1.15rem' }}>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                    marginBottom: '1rem',
                }}
            >
                <div>
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 850, margin: '0 0 0.15rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span>🖥️</span>
                        <span>Infrastructure, Database &amp; Security Telemetry</span>
                    </h2>
                    <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.79rem', margin: 0 }}>
                        Real-time CPU, RAM, Disk, PostgreSQL latency, API speed, bandwidth &amp; brute-force login guard
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                    {snapshot && (
                        <span className="badge badge-success" style={{ fontSize: '0.71rem', fontWeight: 800 }}>
                            ● Uptime: {formatUptime(snapshot.uptimeSeconds)}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => fetchMonitoring(true)}
                        disabled={loading}
                        className="btn btn-secondary btn-sm"
                        style={{ fontWeight: 750, fontSize: '0.75rem', borderRadius: '999px', padding: '0.35rem 0.8rem' }}
                    >
                        {loading ? 'Refreshing...' : '🔄 Refresh'}
                    </button>
                </div>
            </div>

            {error && (
                <div
                    style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '10px',
                        background: 'hsl(var(--danger) / 0.1)',
                        color: 'hsl(var(--danger))',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        marginBottom: '1rem',
                    }}
                >
                    ⚠️ {error}
                </div>
            )}

            {!snapshot && loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.88rem' }}>
                    Collecting live system, database, and storage telemetry...
                </div>
            ) : snapshot ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
                    {/* 1. Core Infrastructure Gauges: CPU, RAM, Disk, Database */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                            gap: '1rem',
                        }}
                    >
                        {/* CPU Usage */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 750, color: 'var(--muted)' }}>
                                <span>⚙️ CPU Usage ({snapshot.cpu.cores} Cores)</span>
                                <span style={{ color: snapshot.cpu.utilizationPercent > 85 ? 'hsl(var(--danger))' : 'hsl(var(--primary))' }}>
                                    {snapshot.cpu.utilizationPercent}%
                                </span>
                            </div>
                            <div style={{ height: '7px', background: 'hsl(var(--border))', borderRadius: '999px', overflow: 'hidden', margin: '0.5rem 0' }}>
                                <div
                                    style={{
                                        height: '100%',
                                        width: `${Math.min(100, snapshot.cpu.utilizationPercent)}%`,
                                        background: snapshot.cpu.utilizationPercent > 85 ? 'hsl(var(--danger))' : 'hsl(var(--primary))',
                                        borderRadius: '999px',
                                    }}
                                />
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Load Avg: <strong>{snapshot.cpu.loadAvg1m}</strong> (1m) / <strong>{snapshot.cpu.loadAvg5m}</strong> (5m)
                            </div>
                        </div>

                        {/* RAM Usage */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 750, color: 'var(--muted)' }}>
                                <span>🧠 RAM Usage</span>
                                <span style={{ color: snapshot.ram.usagePercent > 90 ? 'hsl(var(--danger))' : '#3b82f6' }}>
                                    {snapshot.ram.usagePercent}%
                                </span>
                            </div>
                            <div style={{ height: '7px', background: 'hsl(var(--border))', borderRadius: '999px', overflow: 'hidden', margin: '0.5rem 0' }}>
                                <div
                                    style={{
                                        height: '100%',
                                        width: `${Math.min(100, snapshot.ram.usagePercent)}%`,
                                        background: snapshot.ram.usagePercent > 90 ? 'hsl(var(--danger))' : '#3b82f6',
                                        borderRadius: '999px',
                                    }}
                                />
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                System: <strong>{snapshot.ram.usedGb} / {snapshot.ram.totalGb} GB</strong> • Node RSS: <strong>{snapshot.ram.processRssMb} MB</strong>
                            </div>
                        </div>

                        {/* Disk Usage */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 750, color: 'var(--muted)' }}>
                                <span>💾 Disk Usage</span>
                                <span style={{ color: snapshot.disk.usagePercent > 85 ? 'hsl(var(--danger))' : '#10b981' }}>
                                    {snapshot.disk.totalGb > 0 ? `${snapshot.disk.usagePercent}%` : 'Managed'}
                                </span>
                            </div>
                            <div style={{ height: '7px', background: 'hsl(var(--border))', borderRadius: '999px', overflow: 'hidden', margin: '0.5rem 0' }}>
                                <div
                                    style={{
                                        height: '100%',
                                        width: `${snapshot.disk.totalGb > 0 ? Math.min(100, snapshot.disk.usagePercent) : 20}%`,
                                        background: snapshot.disk.usagePercent > 85 ? 'hsl(var(--danger))' : '#10b981',
                                        borderRadius: '999px',
                                    }}
                                />
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                {snapshot.disk.totalGb > 0
                                    ? `Used: ${snapshot.disk.usedGb} GB / ${snapshot.disk.totalGb} GB (${snapshot.disk.freeGb} GB free)`
                                    : 'Container filesystem active'}
                            </div>
                        </div>

                        {/* PostgreSQL Database */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 750, color: 'var(--muted)' }}>
                                <span>🗄️ PostgreSQL Database</span>
                                <span style={{ color: snapshot.database.connected ? '#10b981' : 'hsl(var(--danger))' }}>
                                    {snapshot.database.connected ? `Online (${snapshot.database.latencyMs}ms)` : 'Offline'}
                                </span>
                            </div>
                            <div style={{ fontSize: '1.15rem', fontWeight: 850, margin: '0.35rem 0 0.2rem', color: 'hsl(var(--text-primary))' }}>
                                {snapshot.database.sizeMb > 0 ? `${snapshot.database.sizeMb} MB` : 'Healthy'}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                {snapshot.database.tables.users} Users • {snapshot.database.tables.ads} Ads • {snapshot.database.tables.messages} Msgs
                            </div>
                        </div>
                    </div>

                    {/* 2. API Latency, Bandwidth, Server Errors, Ad Posting Volume & Image Storage */}
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                            gap: '1rem',
                        }}
                    >
                        {/* API Response Time & Server Errors */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ fontSize: '0.76rem', fontWeight: 750, color: 'var(--muted)' }}>⚡ API Latency &amp; Errors</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0.25rem 0', color: 'hsl(var(--text-primary))' }}>
                                {snapshot.trafficAndApi.avgApiResponseMs} ms <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--muted)' }}>avg</span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                Server 5xx Errors: <strong style={{ color: snapshot.trafficAndApi.serverErrorsCount > 0 ? 'hsl(var(--danger))' : '#10b981' }}>{snapshot.trafficAndApi.serverErrorsCount}</strong>
                            </div>
                        </div>

                        {/* Estimated Bandwidth */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ fontSize: '0.76rem', fontWeight: 750, color: 'var(--muted)' }}>🌐 Estimated Bandwidth</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0.25rem 0', color: 'hsl(var(--text-primary))' }}>
                                {snapshot.trafficAndApi.estimatedBandwidth24hMb} MB <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--muted)' }}>(24h)</span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                30-Day Transfer: <strong>{snapshot.trafficAndApi.estimatedBandwidth30dMb} MB</strong> ({snapshot.trafficAndApi.requests24h} views/24h)
                            </div>
                        </div>

                        {/* Advertisement Posting Volume */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ fontSize: '0.76rem', fontWeight: 750, color: 'var(--muted)' }}>📢 Ad Posting Volume</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0.25rem 0', color: 'hsl(var(--text-primary))' }}>
                                +{snapshot.adVolume.posted24h} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--muted)' }}>today</span> • +{snapshot.adVolume.posted7d} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--muted)' }}>(7d)</span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                <strong>{snapshot.adVolume.activeCount}</strong> Active • <strong>{snapshot.adVolume.pendingCount}</strong> Pending • <strong>{snapshot.adVolume.expiredCount}</strong> Expired
                            </div>
                        </div>

                        {/* Image Storage Growth */}
                        <div
                            style={{
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'hsl(var(--bg-surface))',
                                border: '1px solid hsl(var(--border))',
                            }}
                        >
                            <div style={{ fontSize: '0.76rem', fontWeight: 750, color: 'var(--muted)' }}>🖼️ Image Storage Growth</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0.25rem 0', color: 'hsl(var(--text-primary))' }}>
                                {snapshot.imageStorage.totalImagesCount.toLocaleString('en-IN')} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--muted)' }}>photos (~{snapshot.imageStorage.estimatedStorageMb} MB)</span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                +{snapshot.imageStorage.imagesAdded30d} in 30d • Avg <strong>{snapshot.imageStorage.avgImagesPerAd}</strong>/ad ({snapshot.imageStorage.cloudinaryImagesCount} CDN)
                            </div>
                        </div>
                    </div>

                    {/* 3. Security & Failed Login Attempts Monitor */}
                    <div
                        style={{
                            padding: '1rem 1.25rem',
                            borderRadius: 'var(--radius-md)',
                            background: 'hsl(var(--bg-surface))',
                            border: '1px solid hsl(var(--border))',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '1rem',
                        }}
                    >
                        <div>
                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'hsl(var(--text-primary))' }}>
                                🛡️ Security &amp; Failed Login Attempts Monitor
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                                Brute-force protection active (10 attempts/min rate limit). Failed logins in last 24h:{' '}
                                <strong style={{ color: snapshot.security.failedLogins24h > 10 ? 'hsl(var(--danger))' : 'hsl(var(--text-primary))' }}>
                                    {snapshot.security.failedLogins24h}
                                </strong>{' '}
                                • All-time logged: <strong>{snapshot.security.failedLoginsTotal}</strong>
                            </div>
                        </div>

                        {snapshot.security.recentFailedLogins.length > 0 && (
                            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                                {snapshot.security.recentFailedLogins.slice(0, 3).map((evt, idx) => (
                                    <span
                                        key={idx}
                                        style={{
                                            fontSize: '0.72rem',
                                            padding: '0.2rem 0.55rem',
                                            borderRadius: '6px',
                                            background: 'hsl(var(--danger) / 0.08)',
                                            border: '1px solid hsl(var(--danger) / 0.2)',
                                            color: 'hsl(var(--danger))',
                                            fontWeight: 600,
                                        }}
                                    >
                                        {evt.maskedEmail} ({evt.reason})
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    )
}
