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
      setMessage('Please enter a valid email address.')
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
        setMessage('🎉 Thank you! You have subscribed successfully.')
        setEmail('')
      }
    } catch (err) {
      setStatus('error')
      setMessage('Failed to subscribe. Please try again later.')
    }
  }

  return (
    <div style={{ width: '100%' }}>
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          gap: '0.5rem',
          width: '100%',
        }}
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          disabled={status === 'loading'}
          aria-label="Email for newsletter"
          style={{
            flex: 1,
            padding: '0.65rem 1rem',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.9rem',
            background: 'white',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          style={{
            padding: '0.65rem 1.25rem',
            background: 'hsl(var(--primary))',
            color: 'white',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'background var(--ease-fast)',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'hsl(var(--primary-dark))'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'hsl(var(--primary))'
          }}
        >
          {status === 'loading' ? 'Subscribing...' : 'Subscribe →'}
        </button>
      </form>

      {status !== 'idle' && (
        <p
          style={{
            fontSize: '0.8rem',
            marginTop: '0.5rem',
            fontWeight: 650,
            color: status === 'success' ? 'hsl(var(--success))' : status === 'error' ? 'hsl(var(--danger))' : 'var(--text-muted)',
            lineHeight: 1.4,
          }}
        >
          {message}
        </p>
      )}
    </div>
  )
}
