'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[MyAdsIndia Page Error Boundary]:', error)
  }, [error])

  return (
    <section
      role="alert"
      aria-live="assertive"
      aria-labelledby="error-page-heading"
      style={{
        minHeight: '75vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
        background: 'hsl(var(--bg))',
      }}
    >
      <div
        style={{
          maxWidth: '540px',
          width: '100%',
          background: 'hsl(var(--bg-card))',
          border: '1.5px solid hsl(var(--border))',
          borderRadius: '16px',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.1)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            fontSize: '3.5rem',
            marginBottom: '1rem',
            lineHeight: 1,
          }}
        >
          ⚠️
        </div>

        <h1
          id="error-page-heading"
          style={{
            fontSize: '1.6rem',
            fontWeight: 800,
            color: 'hsl(var(--text-primary))',
            marginBottom: '0.75rem',
            letterSpacing: '-0.02em',
          }}
        >
          Something Went Wrong
        </h1>

        <p
          style={{
            fontSize: '0.95rem',
            color: 'hsl(var(--text-secondary))',
            lineHeight: 1.6,
            marginBottom: '1.75rem',
          }}
        >
          We encountered a temporary service interruption or network issue while loading this page. Your account and data are safe — please try again in a moment.
        </p>

        {error?.digest && (
          <div
            style={{
              fontSize: '0.75rem',
              color: 'hsl(var(--text-secondary))',
              background: 'hsl(var(--bg-surface))',
              padding: '0.45rem 0.75rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              fontFamily: 'monospace',
              display: 'inline-block',
            }}
          >
            Reference ID: {error.digest}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-primary"
            style={{
              padding: '0.65rem 1.4rem',
              fontWeight: 700,
              fontSize: '0.92rem',
            }}
          >
            🔄 Try Again
          </button>

          <Link
            href="/"
            className="btn btn-secondary"
            style={{
              padding: '0.65rem 1.4rem',
              fontWeight: 700,
              fontSize: '0.92rem',
            }}
          >
            🏠 Return Home
          </Link>
        </div>
      </div>
    </section>
  )
}
