'use client'

import { useEffect, useState, useRef } from 'react'

declare global {
    interface Window {
        turnstile?: {
            render: (container: HTMLElement, options: Record<string, any>) => string
            remove?: (widgetId: string) => void
        }
    }
}

export default function BotShieldFields({
    honeypotValue,
    onHoneypotChange,
    onMountedAtReady,
}: {
    honeypotValue?: string
    onHoneypotChange?: (val: string) => void
    onMountedAtReady?: (ts: number) => void
}) {
    const [mountedAt, setMountedAt] = useState<string>('')
    const turnstileRef = useRef<HTMLDivElement | null>(null)
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || ''

    useEffect(() => {
        const now = Date.now()
        setMountedAt(String(now))
        onMountedAtReady?.(now)
    }, [onMountedAtReady])

    useEffect(() => {
        if (!siteKey || !turnstileRef.current) return

        let widgetId: string | null = null
        const mountWidget = () => {
            if (window.turnstile && turnstileRef.current && !widgetId) {
                try {
                    widgetId = window.turnstile.render(turnstileRef.current, {
                        sitekey: siteKey,
                        appearance: 'interaction-only',
                        theme: 'auto',
                    })
                } catch {
                    // Ignore duplicate render
                }
            }
        }

        if (window.turnstile) {
            mountWidget()
        } else {
            const existingScript = document.querySelector('script[data-turnstile-script="1"]')
            if (!existingScript) {
                const script = document.createElement('script')
                script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
                script.async = true
                script.defer = true
                script.setAttribute('data-turnstile-script', '1')
                script.onload = mountWidget
                document.head.appendChild(script)
            } else {
                existingScript.addEventListener('load', mountWidget)
            }
        }

        return () => {
            if (widgetId && window.turnstile?.remove) {
                try {
                    window.turnstile.remove(widgetId)
                } catch {
                    // ignore
                }
            }
        }
    }, [siteKey])

    return (
        <>
            {/* Off-screen honeypot trap — invisible to humans & assistive tech, filled by scraping/spam bots */}
            <div
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    left: '-9999px',
                    top: 'auto',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                    opacity: 0,
                    pointerEvents: 'none',
                }}
            >
                <label htmlFor="mai_website_url_confirm">Leave this field blank</label>
                <input
                    id="mai_website_url_confirm"
                    name="website_url_confirm"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypotValue !== undefined ? honeypotValue : undefined}
                    defaultValue={honeypotValue === undefined ? '' : undefined}
                    onChange={onHoneypotChange ? e => onHoneypotChange(e.target.value) : undefined}
                />
            </div>

            <input type="hidden" name="_mai_ft" value={mountedAt} />

            {siteKey && (
                <div ref={turnstileRef} style={{ marginTop: '0.35rem' }} />
            )}
        </>
    )
}
