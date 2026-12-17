'use client'

import { useEffect, useRef } from 'react'

export interface ParsedScriptItem {
    id: string
    src?: string
    code?: string
    type?: string
    async?: boolean
    defer?: boolean
    attrs?: Record<string, string>
}

declare global {
    interface Window {
        __mai_injected_scripts?: Record<string, boolean>
    }
}

export default function CustomCodeClientRunner({
    scripts,
    remainingHtml,
    location
}: {
    scripts: ParsedScriptItem[]
    remainingHtml?: string
    location: 'head' | 'footer'
}) {
    const containerRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        if (typeof window === 'undefined') return

        // 1. Mount any custom HTML container AFTER React hydration
        // inside an unmanaged ref so React never wipes out third-party counter DOM mutations
        if (location === 'footer' && containerRef.current && remainingHtml && remainingHtml.trim()) {
            if (!containerRef.current.hasChildNodes()) {
                containerRef.current.innerHTML = remainingHtml
            }
        }

        if (!scripts || scripts.length === 0) return

        const injectAll = () => {
            window.__mai_injected_scripts = window.__mai_injected_scripts || {}

            for (const item of scripts) {
                if (
                    item.type &&
                    item.type !== 'text/javascript' &&
                    item.type !== 'application/javascript' &&
                    item.type !== 'module'
                ) {
                    continue
                }

                if (window.__mai_injected_scripts[item.id]) {
                    continue
                }

                if (item.src) {
                    const existing = document.querySelector(`script[data-mai-id="${item.id}"]`) as HTMLScriptElement | null
                    if (existing) {
                        window.__mai_injected_scripts[item.id] = true
                        continue
                    }

                    const s = document.createElement('script')
                    s.src = item.src
                    s.async = item.async ?? true
                    if (item.defer) s.defer = true
                    if (item.type) s.type = item.type
                    s.dataset.maiId = item.id
                    if (item.attrs) {
                        for (const [k, v] of Object.entries(item.attrs)) {
                            if (!['src', 'async', 'defer', 'type'].includes(k.toLowerCase())) {
                                s.setAttribute(k, v)
                            }
                        }
                    }
                    const target = location === 'head' ? document.head : document.body
                    ;(target || document.head || document.documentElement).appendChild(s)
                    window.__mai_injected_scripts[item.id] = true
                } else if (item.code && item.code.trim().length > 0) {
                    try {
                        const s = document.createElement('script')
                        s.type = item.type || 'text/javascript'
                        s.dataset.maiId = item.id
                        s.text = item.code
                        const target = location === 'head' ? document.head : document.body
                        ;(target || document.head || document.documentElement).appendChild(s)
                        window.__mai_injected_scripts[item.id] = true
                    } catch (err) {
                        console.warn('[CustomCodeInjector] Failed to execute inline script:', err)
                    }
                }
            }
        }

        if (location === 'footer') {
            if ('requestIdleCallback' in window) {
                const idleId = (window as any).requestIdleCallback(injectAll, { timeout: 2200 })
                return () => (window as any).cancelIdleCallback?.(idleId)
            }
            const timerId = setTimeout(injectAll, 800)
            return () => clearTimeout(timerId)
        }

        injectAll()
    }, [scripts, remainingHtml, location])

    if (location === 'footer' && remainingHtml && remainingHtml.trim()) {
        return (
            <div
                ref={containerRef}
                data-custom-footer-html="true"
                style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '0.5rem 1rem',
                    minHeight: '44px',
                    background: 'hsl(222 47% 7%)',
                }}
            />
        )
    }

    return null
}
