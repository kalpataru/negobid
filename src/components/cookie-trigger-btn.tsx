'use client'

interface CookieTriggerBtnProps {
  className?: string
  style?: React.CSSProperties
  label?: string
}

export default function CookieTriggerBtn({ className, style, label = 'Cookie Preferences' }: CookieTriggerBtnProps) {
  const handleClick = () => {
    try {
      localStorage.removeItem('cookie_consent')
      window.dispatchEvent(new CustomEvent('open_cookie_consent'))
    } catch (e) {
      window.dispatchEvent(new CustomEvent('open_cookie_consent'))
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        color: 'inherit',
        font: 'inherit',
        cursor: 'pointer',
        textAlign: 'left',
        ...style,
      }}
    >
      {label}
    </button>
  )
}
