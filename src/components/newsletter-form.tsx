'use client'

import { useState } from 'react'
import { subscribeEmail } from '@/app/actions/user'

export default function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !email.includes('@')) {
      setStatus('error')
      setMessage('Please enter a valid business email.')
      return
    }

    setStatus('loading')
    try {
      const res = await subscribeEmail(email)
      if (res?.error) {
        setStatus('error')
        setMessage(res.error)
      } else {
        setStatus('success')
        setMessage('Subscribed! You will receive weekly RFQ & supplier digests.')
        setEmail('')
      }
    } catch {
      setStatus('error')
      setMessage('Could not subscribe right now. Please try again.')
    }
  }

  return (
    <div style={{ width: '100%' }}>
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          width: '100%',
        }}
      >
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter your business email"
          required
          disabled={status === 'loading'}
          aria-label="Business email for RFQ alerts"
          style={{
            width: '100%',
            minWidth: 0,
            padding: '0.68rem 0.9rem',
            border: '1px solid rgba(148, 163, 184, 0.26)',
            borderRadius: '10px',
            fontSize: '0.86rem',
            backgroundColor: '#111a2e',
            color: '#f8fafc',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          style={{
            width: '100%',
            padding: '0.66rem 1rem',
            background: 'linear-gradient(135deg, #FF6B00 0%, #EA580C 60%, #E11D48 100%)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 800,
            fontSize: '0.85rem',
            cursor: status === 'loading' ? 'wait' : 'pointer',
            boxShadow: '0 4px 14px rgba(255, 107, 0, 0.25)',
            whiteSpace: 'nowrap',
          }}
        >
          {status === 'loading' ? 'Subscribing...' : 'Subscribe to RFQ Alerts →'}
        </button>
      </form>

      {status !== 'idle' && (
        <p
          style={{
            fontSize: '0.78rem',
            marginTop: '0.5rem',
            marginBottom: 0,
            fontWeight: 700,
            color: status === 'success' ? '#4ade80' : '#f87171',
            lineHeight: 1.4,
          }}
        >
          {message}
        </p>
      )}
    </div>
  )
}
