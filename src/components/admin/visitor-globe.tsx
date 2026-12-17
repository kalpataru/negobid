'use client'

import { useState, useEffect, useRef } from 'react'
import { getVisitorLocationData } from '@/app/actions/admin'
import { resolveLocationCoordinates } from '@/lib/india-data'

interface LocationItem {
    location: string
    views: number
    visitors: number
    lat?: number
    lng?: number
}

export default function VisitorGlobe({ initialData = [] }: { initialData?: LocationItem[] }) {
    const [dateFilter, setDateFilter] = useState<'today' | 'yesterday' | '7days' | 'all'>('today')
    const [data, setData] = useState<LocationItem[]>(initialData)
    const [loading, setLoading] = useState(false)
    const [hoveredLoc, setHoveredLoc] = useState<LocationItem | null>(null)
    const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null)
    
    // Zoom & Spin State
    const [zoomScale, setZoomScale] = useState<number>(1.0)
    const [autoRotate, setAutoRotate] = useState<boolean>(false) // Disabled by default per user request

    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const rotationRef = useRef({ rotX: 0.2, rotY: 0 })
    const isDraggingRef = useRef(false)
    const lastMouseRef = useRef({ x: 0, y: 0 })
    const didMountRef = useRef(false)

    // Sync initialData updates from server refreshes when still on 'today'
    useEffect(() => {
        if (dateFilter === 'today' && initialData.length > 0) {
            setData(initialData)
        }
    }, [initialData, dateFilter])

    // Fetch data only when user changes dateFilter (or if initialData was empty)
    useEffect(() => {
        if (!didMountRef.current) {
            didMountRef.current = true
            if (dateFilter === 'today' && initialData.length > 0) {
                return
            }
        }
        let isMounted = true
        async function loadData() {
            setLoading(true)
            try {
                const res = await getVisitorLocationData(dateFilter)
                if (isMounted) {
                    setData(res.length > 0 ? res : initialData)
                }
            } catch (err) {
                console.error(err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }
        loadData()
        return () => { isMounted = false }
    }, [dateFilter])

    // Map items to coordinates
    const locationsWithCoords = data.map(item => {
        const coords = resolveLocationCoordinates(item.location)
        return {
            ...item,
            lat: coords.lat,
            lng: coords.lng
        }
    })

    // Render 3D Canvas Loop
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let animationFrameId: number

        const render = () => {
            const width = canvas.width
            const height = canvas.height
            const centerX = width / 2
            const centerY = height / 2
            const radius = Math.min(width, height) * 0.38 * zoomScale

            ctx.clearRect(0, 0, width, height)

            // Auto rotation only if explicitly enabled by admin
            if (autoRotate && !isDraggingRef.current) {
                rotationRef.current.rotY += 0.004
            }

            const rotX = rotationRef.current.rotX
            const rotY = rotationRef.current.rotY

            // 1. Draw Globe Base Atmosphere Glow
            const atmGlow = ctx.createRadialGradient(centerX, centerY, radius * 0.85, centerX, centerY, radius * 1.25)
            atmGlow.addColorStop(0, 'rgba(59, 130, 246, 0.15)')
            atmGlow.addColorStop(0.7, 'rgba(99, 102, 241, 0.05)')
            atmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
            ctx.fillStyle = atmGlow
            ctx.beginPath()
            ctx.arc(centerX, centerY, radius * 1.25, 0, Math.PI * 2)
            ctx.fill()

            // 2. Draw Globe Sphere Base
            const sphereGrad = ctx.createRadialGradient(
                centerX - radius * 0.3, centerY - radius * 0.3, radius * 0.1,
                centerX, centerY, radius
            )
            sphereGrad.addColorStop(0, '#1e293b')
            sphereGrad.addColorStop(0.7, '#0f172a')
            sphereGrad.addColorStop(1, '#020617')

            ctx.fillStyle = sphereGrad
            ctx.beginPath()
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)'
            ctx.lineWidth = 1.5
            ctx.stroke()

            // Helper for 3D projection
            const project3D = (latDeg: number, lngDeg: number) => {
                const lat = (latDeg * Math.PI) / 180
                const lng = (lngDeg * Math.PI) / 180

                // Cartesian on unit sphere
                let x = Math.cos(lat) * Math.sin(lng)
                let y = Math.sin(lat)
                let z = Math.cos(lat) * Math.cos(lng)

                // Rotate Y
                const x1 = x * Math.cos(rotY) + z * Math.sin(rotY)
                const z1 = -x * Math.sin(rotY) + z * Math.cos(rotY)

                // Rotate X
                const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX)
                const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX)

                return {
                    screenX: centerX + x1 * radius,
                    screenY: centerY - y2 * radius,
                    z: z2,
                    visible: z2 > 0
                }
            }

            // 3. Draw Graticule Grid Lines (Latitudes & Longitudes)
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)'
            ctx.lineWidth = 1

            // Parallel lines (Latitude)
            for (let lat = -60; lat <= 60; lat += 30) {
                ctx.beginPath()
                let first = true
                for (let lng = -180; lng <= 180; lng += 10) {
                    const p = project3D(lat, lng)
                    if (p.visible) {
                        if (first) { ctx.moveTo(p.screenX, p.screenY); first = false }
                        else ctx.lineTo(p.screenX, p.screenY)
                    } else {
                        first = true
                    }
                }
                ctx.stroke()
            }

            // Meridian lines (Longitude)
            for (let lng = -180; lng < 180; lng += 30) {
                ctx.beginPath()
                let first = true
                for (let lat = -80; lat <= 80; lat += 10) {
                    const p = project3D(lat, lng)
                    if (p.visible) {
                        if (first) { ctx.moveTo(p.screenX, p.screenY); first = false }
                        else ctx.lineTo(p.screenX, p.screenY)
                    } else {
                        first = true
                    }
                }
                ctx.stroke()
            }

            // 4. Draw Simplified Continent Landmass Nodes
            const continentPoints = [
                // India & South Asia
                { lat: 20, lng: 78 }, { lat: 28, lng: 77 }, { lat: 13, lng: 80 }, { lat: 19, lng: 72 }, { lat: 22, lng: 88 },
                { lat: 12, lng: 77 }, { lat: 26, lng: 91 }, { lat: 31, lng: 76 }, { lat: 23, lng: 72 },
                // Asia / Middle East
                { lat: 35, lng: 105 }, { lat: 30, lng: 120 }, { lat: 36, lng: 139 }, { lat: 25, lng: 55 },
                // Europe
                { lat: 48, lng: 2 }, { lat: 51, lng: 0 }, { lat: 52, lng: 13 }, { lat: 41, lng: 12 },
                // Africa
                { lat: 0, lng: 25 }, { lat: -25, lng: 28 }, { lat: 30, lng: 31 },
                // Americas
                { lat: 40, lng: -74 }, { lat: 37, lng: -122 }, { lat: -23, lng: -43 }, { lat: -34, lng: -58 },
                // Australia
                { lat: -33, lng: 151 }, { lat: -37, lng: 144 }
            ]

            ctx.fillStyle = 'rgba(99, 102, 241, 0.25)'
            continentPoints.forEach(pt => {
                const p = project3D(pt.lat, pt.lng)
                if (p.visible) {
                    ctx.beginPath()
                    ctx.arc(p.screenX, p.screenY, 2.5 * (0.5 + p.z * 0.5) * Math.sqrt(zoomScale), 0, Math.PI * 2)
                    ctx.fill()
                }
            })

            // 5. Plot Location Visitor Hotspot Pins
            let currentHover: LocationItem | null = null

            locationsWithCoords.forEach(loc => {
                const p = project3D(loc.lat, loc.lng)
                if (p.visible) {
                    const baseRadius = Math.min(22, Math.max(5, Math.sqrt(loc.views) * 4)) * Math.sqrt(zoomScale)
                    const scale = 0.5 + p.z * 0.5
                    const pinRadius = baseRadius * scale

                    // Pulsing Outer Ring
                    const pulse = (Date.now() / 400) % 2
                    ctx.strokeStyle = 'rgba(239, 68, 68, ' + (0.8 - pulse * 0.35) + ')'
                    ctx.lineWidth = 1.5
                    ctx.beginPath()
                    ctx.arc(p.screenX, p.screenY, pinRadius * (1 + pulse * 0.4), 0, Math.PI * 2)
                    ctx.stroke()

                    // Glowing Core
                    const coreGrad = ctx.createRadialGradient(p.screenX, p.screenY, 0, p.screenX, p.screenY, pinRadius)
                    coreGrad.addColorStop(0, '#f87171')
                    coreGrad.addColorStop(0.6, '#ef4444')
                    coreGrad.addColorStop(1, '#b91c1c')

                    ctx.fillStyle = coreGrad
                    ctx.beginPath()
                    ctx.arc(p.screenX, p.screenY, pinRadius, 0, Math.PI * 2)
                    ctx.fill()

                    // Inner White Dot
                    ctx.fillStyle = '#ffffff'
                    ctx.beginPath()
                    ctx.arc(p.screenX, p.screenY, Math.max(2, pinRadius * 0.3), 0, Math.PI * 2)
                    ctx.fill()

                    // Check hover
                    if (tooltipPos) {
                        const dist = Math.hypot(p.screenX - tooltipPos.x, p.screenY - tooltipPos.y)
                        if (dist < pinRadius + 6) {
                            currentHover = loc
                        }
                    }
                }
            })

            if (currentHover !== hoveredLoc) {
                setHoveredLoc(currentHover)
            }

            animationFrameId = requestAnimationFrame(render)
        }

        render()

        return () => {
            cancelAnimationFrame(animationFrameId)
        }
    }, [locationsWithCoords, tooltipPos, hoveredLoc, zoomScale, autoRotate])

    // Mouse Interaction for Drag & Orbiting
    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        isDraggingRef.current = true
        lastMouseRef.current = { x: e.clientX, y: e.clientY }
    }

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const rect = canvasRef.current?.getBoundingClientRect()
        if (rect) {
            setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
        }

        if (!isDraggingRef.current) return
        const dx = e.clientX - lastMouseRef.current.x
        const dy = e.clientY - lastMouseRef.current.y

        rotationRef.current.rotY += dx * 0.008
        rotationRef.current.rotX = Math.max(-1.2, Math.min(1.2, rotationRef.current.rotX + dy * 0.008))

        lastMouseRef.current = { x: e.clientX, y: e.clientY }
    }

    const handleMouseUp = () => {
        isDraggingRef.current = false
    }

    // Wheel Zoom Handling
    const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
        e.preventDefault()
        if (e.deltaY < 0) {
            setZoomScale(z => Math.min(3.0, z + 0.15))
        } else {
            setZoomScale(z => Math.max(0.6, z - 0.15))
        }
    }

    return (
        <div className="admin-panel" style={{ marginBottom: '1.25rem', position: 'relative', overflow: 'hidden' }}>
            {/* Header & Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.12rem', fontWeight: 850, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'hsl(var(--text-primary))' }}>
                        <span>🌍</span>
                        <span>Real-Time Visitor Location 3D Globe</span>
                    </h2>
                    <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.8rem', margin: '0.18rem 0 0 0' }}>
                        Drag to orbit • Use zoom buttons or mouse wheel to inspect live regional visitor pins
                    </p>
                </div>

                {/* Date Selection Filter */}
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.3rem', background: 'hsl(var(--bg-surface))', padding: '0.28rem 0.45rem', borderRadius: '12px', border: '1px solid hsl(var(--border))' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 750, color: 'hsl(var(--text-secondary))', margin: '0 0.25rem' }}>📅 Period:</span>
                    {[
                        { id: 'today', label: 'Today' },
                        { id: 'yesterday', label: 'Yesterday' },
                        { id: '7days', label: '7 Days' },
                        { id: 'all', label: 'All Time' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setDateFilter(tab.id as any)}
                            style={{
                                padding: '0.32rem 0.7rem',
                                fontSize: '0.76rem',
                                fontWeight: 750,
                                borderRadius: '8px',
                                background: dateFilter === tab.id ? 'hsl(var(--primary))' : 'transparent',
                                color: dateFilter === tab.id ? 'white' : 'hsl(var(--text-primary))',
                                border: 'none',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Globe Canvas Container */}
            <div className="visitor-globe-layout-grid">
                {/* 3D Canvas */}
                <div style={{ position: 'relative', width: '100%', height: '360px', background: 'radial-gradient(circle at center, #111827 0%, #060913 100%)', borderRadius: '14px', border: '1px solid #1e293b', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'grab', overflow: 'hidden' }}>
                    {loading && (
                        <div style={{ position: 'absolute', top: '0.85rem', right: '0.85rem', background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', padding: '0.25rem 0.7rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 750, zIndex: 10 }}>
                            Syncing pins...
                        </div>
                    )}

                    {/* Floating Zoom & Controls Overlay */}
                    <div style={{
                        position: 'absolute',
                        top: '0.85rem',
                        left: '0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem',
                        zIndex: 25
                    }}>
                        <button
                            type="button"
                            onClick={() => setZoomScale(z => Math.min(3.0, z + 0.25))}
                            style={{
                                background: 'rgba(15, 23, 42, 0.88)',
                                color: 'white',
                                border: '1px solid rgba(255,255,255,0.2)',
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 800,
                                fontSize: '1.05rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backdropFilter: 'blur(4px)'
                            }}
                            title="Zoom In (+)"
                        >
                            +
                        </button>
                        <button
                            type="button"
                            onClick={() => setZoomScale(z => Math.max(0.6, z - 0.25))}
                            style={{
                                background: 'rgba(15, 23, 42, 0.88)',
                                color: 'white',
                                border: '1px solid rgba(255,255,255,0.2)',
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontWeight: 800,
                                fontSize: '1.05rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backdropFilter: 'blur(4px)'
                            }}
                            title="Zoom Out (-)"
                        >
                            −
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setZoomScale(1.0)
                                rotationRef.current = { rotX: 0.2, rotY: 0 }
                            }}
                            style={{
                                background: 'rgba(15, 23, 42, 0.88)',
                                color: 'white',
                                border: '1px solid rgba(255,255,255,0.2)',
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backdropFilter: 'blur(4px)'
                            }}
                            title="Reset Zoom & Orientation"
                        >
                            🎯
                        </button>
                        <button
                            type="button"
                            onClick={() => setAutoRotate(v => !v)}
                            style={{
                                background: autoRotate ? 'hsl(var(--primary))' : 'rgba(15, 23, 42, 0.88)',
                                color: 'white',
                                border: '1px solid rgba(255,255,255,0.2)',
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backdropFilter: 'blur(4px)'
                            }}
                            title={autoRotate ? 'Auto-spin enabled (Click to stop)' : 'Auto-spin stopped (Click to enable)'}
                        >
                            🔄
                        </button>
                    </div>

                    <canvas
                        ref={canvasRef}
                        width={360}
                        height={360}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                        onWheel={handleWheel}
                        style={{ width: '360px', height: '360px', maxWidth: '100%', objectFit: 'contain', touchAction: 'none' }}
                    />

                    {/* Tooltip Overlay */}
                    {hoveredLoc && (
                        <div style={{
                            position: 'absolute',
                            bottom: '1rem',
                            left: '1rem',
                            background: 'rgba(15, 23, 42, 0.92)',
                            backdropFilter: 'blur(8px)',
                            border: '1.5px solid rgba(99, 102, 241, 0.4)',
                            color: 'white',
                            padding: '0.75rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                            pointerEvents: 'none',
                            zIndex: 20
                        }}>
                            <div style={{ fontSize: '0.9rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                📍 {hoveredLoc.location}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                                Visitors: <strong style={{ color: '#38bdf8' }}>{hoveredLoc.visitors}</strong> | Pageviews: <strong style={{ color: '#4ade80' }}>{hoveredLoc.views}</strong>
                            </div>
                            {hoveredLoc.lat && hoveredLoc.lng && (
                                <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.15rem', fontFamily: 'monospace' }}>
                                    Coords: {hoveredLoc.lat.toFixed(2)}°N, {hoveredLoc.lng.toFixed(2)}°E
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Visitor Location Breakdown Table */}
                <div style={{ height: '360px', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0, color: 'hsl(var(--text-secondary))' }}>
                            Top Locations ({locationsWithCoords.length})
                        </h3>
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', fontWeight: 600 }}>
                            {dateFilter === 'today' ? "Today's Activity" : dateFilter === 'yesterday' ? "Yesterday's Activity" : dateFilter === '7days' ? 'Last 7 Days' : 'All Recorded Views'}
                        </span>
                    </div>

                    {locationsWithCoords.length === 0 ? (
                        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'hsl(var(--text-muted))', fontSize: '0.85rem' }}>
                            No visitor records for selected date range.
                        </div>
                    ) : (
                        <div className="table-wrap" style={{ flex: 1 }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                                <thead>
                                    <tr className="table-header">
                                        <th className="table-cell" style={{ fontWeight: 700 }}>Location</th>
                                        <th className="table-cell" style={{ fontWeight: 700, textAlign: 'center' }}>Unique Visitors</th>
                                        <th className="table-cell" style={{ fontWeight: 700, textAlign: 'right' }}>Hits / Views</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {locationsWithCoords.map((loc, idx) => {
                                        const totalViews = locationsWithCoords.reduce((sum, item) => sum + item.views, 0) || 1
                                        const percent = Math.round((loc.views / totalViews) * 100)
                                        return (
                                            <tr key={idx} className="table-row">
                                                <td className="table-cell" style={{ fontWeight: 600 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: idx === 0 ? '#ef4444' : idx === 1 ? '#f97316' : '#3b82f6' }} />
                                                        {loc.location}
                                                    </div>
                                                </td>
                                                <td className="table-cell" style={{ textAlign: 'center', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                                                    {loc.visitors}
                                                </td>
                                                <td className="table-cell" style={{ textAlign: 'right' }}>
                                                    <span style={{ fontWeight: 700 }}>{loc.views}</span>
                                                    <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', marginLeft: '0.35rem' }}>({percent}%)</span>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
