'use client'

import { useState, useEffect } from 'react'

export default function ThemeToggle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [mounted, setMounted] = useState(false)

  const applyTheme = (t: 'light' | 'dark') => {
    document.documentElement.setAttribute('data-theme', t)
    document.documentElement.classList.toggle('dark', t === 'dark')
    if (document.body) {
      document.body.setAttribute('data-theme', t)
      document.body.classList.toggle('dark', t === 'dark')
    }
  }

  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem('theme') as 'light' | 'dark' | null
    if (saved) {
      setTheme(saved)
      applyTheme(saved)
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark')
      applyTheme('dark')
    }
  }, [])

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    localStorage.setItem('theme', next)
    applyTheme(next)
  }

  if (!mounted) return null

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={className}
      aria-label="Toggle Dark / Light Theme"
      title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
      style={{
        background: 'hsl(var(--bg-surface))',
        border: '1px solid hsl(var(--border))',
        borderRadius: 'var(--radius-md)',
        padding: '0.4rem 0.65rem',
        cursor: 'pointer',
        fontSize: '0.9rem',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'hsl(var(--text-primary))',
        transition: 'transform 0.15s ease',
        ...style
      }}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  )
}
