'use client'

import { useState } from 'react'

export default function SeoControlCard() {
    const [submitting, setSubmitting] = useState(false)
    const [result, setResult] = useState<{
        success?: boolean
        message?: string
        count?: number
        results?: any[]
    } | null>(null)

    async function handleTriggerSubmit() {
        setSubmitting(true)
        setResult(null)
        try {
            const res = await fetch('/api/seo/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            })
            const data = await res.json()
            if (!res.ok) {
                setResult({
                    success: false,
                    message: data.error || 'Failed to submit to search engines.'
                })
            } else {
                setResult({
                    success: true,
                    count: data.submittedUrlsCount,
                    message: data.message,
                    results: data.pingResults
                })
            }
        } catch (err: any) {
            setResult({
                success: false,
                message: err?.message || 'Network error occurred while submitting.'
            })
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="admin-panel" style={{
            background: 'linear-gradient(135deg, hsl(var(--bg-card)) 0%, hsl(var(--bg-surface) / 0.65) 100%)',
            borderColor: 'hsl(var(--primary) / 0.25)',
            marginBottom: '1.25rem'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span style={{ fontSize: '1.4rem' }}>🔍</span>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 900, margin: 0, letterSpacing: '-0.02em', color: 'hsl(var(--text-primary))' }}>
                            Search Engine Optimization &amp; Auto-Submission Hub
                        </h2>
                        <span className="badge badge-primary" style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                            Live Protocol
                        </span>
                    </div>
                    <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.82rem', margin: '0.35rem 0 0' }}>
                        Automated XML Sitemap, RSS 2.0 Feed, Google Search Logo/Favicon compliance, and instant IndexNow submission to Bing, Yandex &amp; Naver.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <a
                        href="/sitemap.xml"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.8rem', fontWeight: 700 }}
                    >
                        🗺️ Sitemap.xml
                    </a>
                    <a
                        href="/rss.xml"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.8rem', fontWeight: 700 }}
                    >
                        📡 RSS Feed
                    </a>
                    <a
                        href="/robots.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.8rem', fontWeight: 700 }}
                    >
                        🤖 Robots.txt
                    </a>
                    <a
                        href="/764c679a835b448f8a15993dfde32ba3.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.8rem', fontWeight: 700 }}
                    >
                        🔑 IndexNow Key
                    </a>
                    <a
                        href="/ads.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.8rem', fontWeight: 700 }}
                    >
                        📄 Ads.txt
                    </a>
                </div>
            </div>

            {/* Status Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.85rem',
                marginBottom: '1.4rem'
            }}>
                <div style={{
                    padding: '0.85rem 1rem',
                    background: 'hsl(var(--bg-card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius-md)'
                }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', fontWeight: 800 }}>
                        Auto Sitemap Generation
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.3rem' }}>
                        <span style={{ color: 'hsl(var(--success))', fontSize: '1rem' }}>●</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'hsl(var(--text-primary))' }}>Dynamic &amp; Auto-Cached</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>
                        All Ads, 36 States, Categories &amp; Combos
                    </span>
                </div>

                <div style={{
                    padding: '0.85rem 1rem',
                    background: 'hsl(var(--bg-card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius-md)'
                }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', fontWeight: 800 }}>
                        Search Engine Icon &amp; Logo
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.3rem' }}>
                        <span style={{ color: 'hsl(var(--success))', fontSize: '1rem' }}>●</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'hsl(var(--text-primary))' }}>48px PNG + Schema LD</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>
                        Google Search Favicon standard compliant
                    </span>
                </div>

                <div style={{
                    padding: '0.85rem 1rem',
                    background: 'hsl(var(--bg-card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius-md)'
                }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', fontWeight: 800 }}>
                        Auto-Ping &amp; Periodic Cron
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.3rem' }}>
                        <span style={{ color: 'hsl(var(--success))', fontSize: '1rem' }}>●</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'hsl(var(--text-primary))' }}>Every 3h + On Ad Post</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>
                        Pings Google WebSub, Bing, Yandex, Seznam &amp; Naver
                    </span>
                </div>

                <div style={{
                    padding: '0.85rem 1rem',
                    background: 'hsl(var(--bg-card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius-md)'
                }}>
                    <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', fontWeight: 800 }}>
                        Google Fast Crawl Feed
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.3rem' }}>
                        <span style={{ color: 'hsl(var(--success))', fontSize: '1rem' }}>●</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'hsl(var(--text-primary))' }}>RSS 2.0 Live Channel</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>
                        Googlebot instant indexation queue
                    </span>
                </div>
            </div>

            {/* Action Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))' }}>
                    Trigger full re-indexation of active ads and landing pages across Microsoft Bing, Yandex, Seznam &amp; Naver IndexNow networks.
                </div>

                <button
                    onClick={handleTriggerSubmit}
                    disabled={submitting}
                    className="btn btn-primary btn-sm"
                    style={{
                        padding: '0.6rem 1.3rem',
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        boxShadow: '0 3px 12px hsl(var(--primary) / 0.35)'
                    }}
                >
                    <span>{submitting ? '⏳' : '🚀'}</span>
                    <span>{submitting ? 'Submitting to Search Engines...' : 'Submit All URLs to Search Engines Now'}</span>
                </button>
            </div>

            {result && (
                <div style={{
                    marginTop: '1rem',
                    padding: '0.85rem 1.1rem',
                    borderRadius: 'var(--radius-md)',
                    background: result.success ? 'hsl(142 65% 40% / 0.1)' : 'hsl(0 80% 50% / 0.1)',
                    border: `1.5px solid ${result.success ? 'hsl(142 65% 40% / 0.3)' : 'hsl(0 80% 50% / 0.3)'}`,
                    color: result.success ? 'hsl(142 65% 35%)' : 'hsl(0 80% 50%)',
                    fontSize: '0.85rem',
                    fontWeight: 700
                }}>
                    <div>{result.success ? '✅ Success: ' : '❌ Error: '}{result.message}</div>
                    {result.results && result.results.length > 0 && (
                        <div style={{ marginTop: '0.4rem', fontSize: '0.78rem', color: 'hsl(var(--text-secondary))', fontWeight: 500 }}>
                            Endpoints: {result.results.map((r: any) => `${new URL(r.endpoint).hostname}: HTTP ${r.status}`).join(' | ')}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
