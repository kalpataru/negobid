'use client'

import { useFormStatus } from 'react-dom'
import type { CSSProperties, ReactNode } from 'react'

export default function ConfirmSubmitButton({
    confirmMessage,
    className = 'btn btn-sm',
    style,
    title,
    pendingLabel = 'Working...',
    children,
}: {
    confirmMessage: string
    className?: string
    style?: CSSProperties
    title?: string
    pendingLabel?: string
    children: ReactNode
}) {
    const { pending } = useFormStatus()

    return (
        <button
            type="submit"
            disabled={pending}
            className={className}
            style={{
                ...style,
                opacity: pending ? 0.65 : 1,
                cursor: pending ? 'wait' : 'pointer',
            }}
            title={title}
            onClick={e => {
                if (pending) {
                    e.preventDefault()
                    return
                }
                if (typeof window !== 'undefined' && !window.confirm(confirmMessage)) {
                    e.preventDefault()
                }
            }}
        >
            {pending ? pendingLabel : children}
        </button>
    )
}
