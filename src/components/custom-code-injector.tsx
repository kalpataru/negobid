import React from 'react'
import CustomCodeClientRunner, { ParsedScriptItem } from './custom-code-client-runner'

function hashId(input: string, index: number): string {
    let h = 2166136261
    for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i)
        h = Math.imul(h, 16777619)
    }
    return `mai_${(h >>> 0).toString(36)}_${index}`
}

function parseAttributes(attrString: string): Record<string, string> {
    const attrs: Record<string, string> = {}
    if (!attrString || !attrString.trim()) return attrs

    const regex = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
    let match: RegExpExecArray | null
    while ((match = regex.exec(attrString)) !== null) {
        const rawName = match[1]
        const val = match[2] ?? match[3] ?? match[4] ?? ''
        attrs[rawName] = val
    }
    return attrs
}

function toReactProps(attrs: Record<string, string>): Record<string, any> {
    const props: Record<string, any> = {}
    const attrMap: Record<string, string> = {
        class: 'className',
        crossorigin: 'crossOrigin',
        referrerpolicy: 'referrerPolicy',
        fetchpriority: 'fetchPriority',
        nomodule: 'noModule',
        charset: 'charSet',
        'http-equiv': 'httpEquiv',
        tabindex: 'tabIndex',
    }

    for (const [key, val] of Object.entries(attrs)) {
        const lower = key.toLowerCase()
        if (lower === 'async' || lower === 'defer' || lower === 'nomodule') {
            props[attrMap[lower] || lower] = val === 'false' ? false : true
        } else if (lower === 'border' || lower === 'style') {
            continue
        } else {
            props[attrMap[lower] || key] = val
        }
    }
    return props
}

export default function CustomCodeInjector({
    html,
    location
}: {
    html?: string | null
    location: 'head' | 'footer'
}) {
    if (!html || !html.trim()) return null

    // Strip HTML comments
    let working = html.replace(/<!--[\s\S]*?-->/g, '').trim()
    if (!working) return null

    const headOrMetaElements: React.ReactNode[] = []
    const ssrScriptElements: React.ReactNode[] = []
    const noscriptElements: React.ReactNode[] = []
    const clientScripts: ParsedScriptItem[] = []
    let idx = 0

    // 1. Extract <script ...>...</script> tags
    working = working.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attrStr: string, innerCode: string) => {
        const rawAttrs = parseAttributes(attrStr)
        const reactProps = toReactProps(rawAttrs)
        const code = (innerCode || '').trim()
        const src = rawAttrs.src || rawAttrs.SRC
        const type = rawAttrs.type || rawAttrs.TYPE
        const id = hashId(`${src || ''}:${code}`, idx++)

        const isExecutableJs =
            !type ||
            type === 'text/javascript' ||
            type === 'application/javascript' ||
            type === 'module'

        clientScripts.push({
            id,
            src,
            code,
            type,
            async: 'async' in rawAttrs || 'ASYNC' in rawAttrs,
            defer: 'defer' in rawAttrs || 'DEFER' in rawAttrs,
            attrs: rawAttrs
        })

        // For <head> or non-executable scripts (e.g. JSON-LD), render in SSR directly.
        // For footer executable scripts that mutate custom containers,
        // CustomCodeClientRunner mounts the container and executes the script right after hydration
        // so React hydration never wipes out the injected counter widget!
        if (location === 'head' || !isExecutableJs) {
            if (src) {
                ssrScriptElements.push(
                    <script
                        key={id}
                        {...reactProps}
                        data-mai-id={id}
                    />
                )
            } else if (code) {
                const wrappedCode = isExecutableJs && type !== 'module'
                    ? `window.__mai_injected_scripts=window.__mai_injected_scripts||{};window.__mai_injected_scripts["${id}"]=true;\n${code}`
                    : code

                ssrScriptElements.push(
                    <script
                        key={id}
                        {...reactProps}
                        data-mai-id={id}
                        dangerouslySetInnerHTML={{ __html: wrappedCode }}
                    />
                )
            }
        }
        return ''
    })

    // 2. Extract <style ...>...</style> tags
    working = working.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_, attrStr: string, cssCode: string) => {
        const rawAttrs = parseAttributes(attrStr)
        const reactProps = toReactProps(rawAttrs)
        const css = (cssCode || '').trim()
        if (css) {
            const id = hashId(css, idx++)
            headOrMetaElements.push(
                <style
                    key={id}
                    {...reactProps}
                    dangerouslySetInnerHTML={{ __html: css }}
                />
            )
        }
        return ''
    })

    // 3. Extract <noscript ...>...</noscript> tags
    working = working.replace(/<noscript\b([^>]*)>([\s\S]*?)<\/noscript>/gi, (_, attrStr: string, innerHtml: string) => {
        const rawAttrs = parseAttributes(attrStr)
        const reactProps = toReactProps(rawAttrs)
        const content = (innerHtml || '').trim()
        if (content) {
            const id = hashId(content, idx++)
            noscriptElements.push(
                <noscript
                    key={id}
                    {...reactProps}
                    dangerouslySetInnerHTML={{ __html: content }}
                />
            )
        }
        return ''
    })

    // 4. Extract <meta ... /> tags
    working = working.replace(/<meta\b([^>]*?)\/?>/gi, (_, attrStr: string) => {
        const rawAttrs = parseAttributes(attrStr)
        const reactProps = toReactProps(rawAttrs)
        if (Object.keys(reactProps).length > 0) {
            const id = hashId(attrStr, idx++)
            headOrMetaElements.push(<meta key={id} {...reactProps} />)
        }
        return ''
    })

    // 5. Extract <link ... /> tags
    working = working.replace(/<link\b([^>]*?)\/?>/gi, (_, attrStr: string) => {
        const rawAttrs = parseAttributes(attrStr)
        const reactProps = toReactProps(rawAttrs)
        if (Object.keys(reactProps).length > 0) {
            const id = hashId(attrStr, idx++)
            headOrMetaElements.push(<link key={id} {...reactProps} />)
        }
        return ''
    })

    const remainingHtml = working.trim()

    return (
        <>
            {headOrMetaElements}
            {ssrScriptElements}
            {noscriptElements}
            {location === 'footer' && (clientScripts.length > 0 || remainingHtml.length > 0) && (
                <CustomCodeClientRunner
                    scripts={clientScripts}
                    remainingHtml={remainingHtml}
                    location={location}
                />
            )}
        </>
    )
}
