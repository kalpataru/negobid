'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { getOptimizedImageUrl } from '@/lib/image-helper'

interface ImageGalleryProps {
  images: string[]
  title: string
}

export default function ImageGallery({ images, title }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const scrollRafRef = useRef<number | null>(null)
  const lightboxTouchStartX = useRef<number | null>(null)
  const lightboxTouchStartY = useRef<number | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const scrollToSlide = useCallback(
    (index: number, smooth = true) => {
      const clamped = Math.max(0, Math.min(images.length - 1, index))
      setActiveIndex(clamped)
      const el = trackRef.current
      if (el && el.clientWidth > 0) {
        el.scrollTo({
          left: clamped * el.clientWidth,
          behavior: smooth ? 'smooth' : 'instant',
        })
      }
    },
    [images.length]
  )

  const handleTrackScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null
      const el = trackRef.current
      if (!el || el.clientWidth <= 0) return
      const idx = Math.round(el.scrollLeft / el.clientWidth)
      if (idx >= 0 && idx < images.length) {
        setActiveIndex((prev) => (prev === idx ? prev : idx))
      }
    })
  }, [images.length])

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current)
      }
    }
  }, [])

  // Keep lightbox index synced onto inline track when navigating inside lightbox
  useEffect(() => {
    if (!lightboxOpen) return
    const el = trackRef.current
    if (el && el.clientWidth > 0) {
      el.scrollTo({ left: activeIndex * el.clientWidth, behavior: 'instant' })
    }
  }, [activeIndex, lightboxOpen])

  const goPrev = useCallback(() => {
    if (images.length <= 1) return
    const nextIdx = activeIndex > 0 ? activeIndex - 1 : images.length - 1
    scrollToSlide(nextIdx)
  }, [activeIndex, images.length, scrollToSlide])

  const goNext = useCallback(() => {
    if (images.length <= 1) return
    const nextIdx = activeIndex < images.length - 1 ? activeIndex + 1 : 0
    scrollToSlide(nextIdx)
  }, [activeIndex, images.length, scrollToSlide])

  // Keyboard navigation & scroll lock for lightbox
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!lightboxOpen) return
      if (e.key === 'Escape') {
        setLightboxOpen(false)
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))
      }
    },
    [lightboxOpen, images.length]
  )

  useEffect(() => {
    if (lightboxOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxOpen, handleKeyDown])

  if (images.length === 0) {
    return (
      <div
        style={{
          height: '280px',
          background: 'hsl(var(--bg-surface))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'hsl(var(--text-muted))',
          fontSize: '1rem',
          borderBottom: '1px solid hsl(var(--border))',
        }}
      >
        <span style={{ fontSize: '2.25rem', marginBottom: '0.4rem' }}>📷</span>
        <span>No Images Uploaded</span>
      </div>
    )
  }

  const lightboxModal =
    lightboxOpen && mounted && typeof document !== 'undefined'
      ? createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(7, 11, 22, 0.94)',
              zIndex: 999999,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              animation: 'fadeIn 0.2s ease-out',
            }}
            onClick={() => setLightboxOpen(false)}
            onTouchStart={(e) => {
              lightboxTouchStartX.current = e.touches[0]?.clientX ?? null
              lightboxTouchStartY.current = e.touches[0]?.clientY ?? null
            }}
            onTouchEnd={(e) => {
              if (lightboxTouchStartX.current === null || images.length <= 1) return
              const endX = e.changedTouches[0]?.clientX ?? lightboxTouchStartX.current
              const endY = e.changedTouches[0]?.clientY ?? (lightboxTouchStartY.current ?? 0)
              const deltaX = endX - lightboxTouchStartX.current
              const deltaY = endY - (lightboxTouchStartY.current ?? 0)
              lightboxTouchStartX.current = null
              lightboxTouchStartY.current = null
              if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY)) {
                if (deltaX < 0) {
                  setActiveIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))
                } else {
                  setActiveIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))
                }
              }
            }}
          >
            {/* Top Bar (Title & Counter & Close button) */}
            <div
              style={{
                width: '100%',
                maxWidth: '1200px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.4rem 0',
                color: 'white',
                zIndex: 10,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', maxWidth: '80%' }}>
                <span
                  style={{
                    fontSize: '0.95rem',
                    fontWeight: 650,
                    color: '#ffffff',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.68)', fontWeight: 500 }}>
                  Image {activeIndex + 1} of {images.length} {images.length > 1 ? '· Swipe left/right' : ''}
                </span>
              </div>

              <button
                type="button"
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  color: 'white',
                  backdropFilter: 'blur(8px)',
                }}
                onClick={() => setLightboxOpen(false)}
                aria-label="Close image viewer"
              >
                ✕
              </button>
            </div>

            {/* Center Main Stage (Image + Prev/Next Buttons) */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '1200px',
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 0,
                padding: '0.5rem 0',
              }}
              onClick={() => setLightboxOpen(false)}
            >
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))
                  }}
                  style={{
                    position: 'absolute',
                    left: 'clamp(0.2rem, 2vw, 1rem)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(15, 23, 42, 0.78)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    width: 'clamp(38px, 9vw, 46px)',
                    height: 'clamp(38px, 9vw, 46px)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1.35rem',
                    cursor: 'pointer',
                    zIndex: 20,
                  }}
                  aria-label="Previous image"
                >
                  ‹
                </button>
              )}

              <div
                style={{
                  position: 'relative',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={images[activeIndex]}
                  alt={`${title} - ${activeIndex + 1}`}
                  onError={(e) => {
                    e.currentTarget.src = '/images/placeholder.svg'
                  }}
                  style={{
                    maxWidth: '94vw',
                    maxHeight: '72vh',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    borderRadius: '12px',
                    boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.7)',
                    userSelect: 'none',
                  }}
                />
              </div>

              {images.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))
                  }}
                  style={{
                    position: 'absolute',
                    right: 'clamp(0.2rem, 2vw, 1rem)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(15, 23, 42, 0.78)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    width: 'clamp(38px, 9vw, 46px)',
                    height: 'clamp(38px, 9vw, 46px)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1.35rem',
                    cursor: 'pointer',
                    zIndex: 20,
                  }}
                  aria-label="Next image"
                >
                  ›
                </button>
              )}
            </div>

            {/* Bottom Thumbnails Strip in Lightbox */}
            {images.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  gap: '0.45rem',
                  padding: '0.4rem 0.7rem',
                  background: 'rgba(15, 23, 42, 0.78)',
                  borderRadius: '9999px',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  maxWidth: '94vw',
                  overflowX: 'auto',
                  scrollbarWidth: 'none',
                  zIndex: 10,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    style={{
                      width: 'clamp(36px, 8vw, 44px)',
                      height: 'clamp(36px, 8vw, 44px)',
                      padding: 0,
                      border:
                        idx === activeIndex
                          ? '2px solid hsl(var(--primary))'
                          : '1px solid rgba(255, 255, 255, 0.25)',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      background: '#0f172a',
                      cursor: 'pointer',
                      opacity: idx === activeIndex ? 1 : 0.55,
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )
      : null

  return (
    <div
      className="ad-gallery-root"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
      }}
    >
      {/* Main Touch-Swipeable Carousel Stage */}
      <div
        style={{
          width: '100%',
          maxWidth: '100%',
          height: 'clamp(235px, 64vw, 430px)',
          background: 'hsl(var(--bg-surface))',
          position: 'relative',
          overflow: 'hidden',
          borderBottom: '1px solid hsl(var(--border))',
          userSelect: 'none',
          minWidth: 0,
        }}
      >
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="ad-gallery-swipe-track"
          style={{
            display: 'flex',
            width: '100%',
            height: '100%',
            overflowX: images.length > 1 ? 'auto' : 'hidden',
            overflowY: 'hidden',
            scrollSnapType: 'x mandatory',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            touchAction: 'pan-x pan-y',
          }}
        >
          {images.map((imgUrl, idx) => (
            <div
              key={`${idx}-${imgUrl}`}
              onClick={() => setLightboxOpen(true)}
              style={{
                flex: '0 0 100%',
                width: '100%',
                height: '100%',
                scrollSnapAlign: 'center',
                scrollSnapStop: 'always',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'zoom-in',
              }}
            >
              <img
                src={getOptimizedImageUrl(imgUrl, { width: 1000, quality: 'auto' })}
                alt={`${title} - Image ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                draggable={false}
                onError={(e) => {
                  e.currentTarget.src = '/images/placeholder.svg'
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          ))}
        </div>

        {/* Inline Prev / Next Arrows for quick tap navigation */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                goPrev()
              }}
              aria-label="Previous photo"
              style={{
                position: 'absolute',
                left: '0.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.3)',
                background: 'rgba(15, 23, 42, 0.62)',
                color: '#fff',
                fontSize: '1.2rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                backdropFilter: 'blur(4px)',
                zIndex: 4,
              }}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                goNext()
              }}
              aria-label="Next photo"
              style={{
                position: 'absolute',
                right: '0.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.3)',
                background: 'rgba(15, 23, 42, 0.62)',
                color: '#fff',
                fontSize: '1.2rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                backdropFilter: 'blur(4px)',
                zIndex: 4,
              }}
            >
              ›
            </button>
          </>
        )}

        {/* Expand Hint Overlay */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          style={{
            position: 'absolute',
            top: '0.55rem',
            left: '0.55rem',
            padding: '0.24rem 0.55rem',
            background: 'rgba(15, 23, 42, 0.72)',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: '999px',
            fontSize: '0.68rem',
            fontWeight: 700,
            backdropFilter: 'blur(4px)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.28rem',
            cursor: 'pointer',
            zIndex: 4,
          }}
        >
          <span>🔍</span>
          <span>Tap to Zoom</span>
        </button>

        {/* Dot Indicators + Counter Pill */}
        {images.length > 1 && (
          <div
            style={{
              position: 'absolute',
              bottom: '0.55rem',
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.32rem',
              padding: '0.25rem 0.55rem',
              borderRadius: '999px',
              background: 'rgba(15, 23, 42, 0.68)',
              backdropFilter: 'blur(4px)',
              zIndex: 4,
            }}
          >
            {images.slice(0, 8).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`View photo ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation()
                  scrollToSlide(i)
                }}
                style={{
                  width: i === activeIndex ? '16px' : '6px',
                  height: '6px',
                  borderRadius: '999px',
                  border: 'none',
                  padding: 0,
                  background: i === activeIndex ? '#ff6b00' : 'rgba(255,255,255,0.55)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            bottom: '0.55rem',
            right: '0.55rem',
            padding: '0.22rem 0.58rem',
            background: 'rgba(15, 23, 42, 0.75)',
            color: 'white',
            borderRadius: '9999px',
            fontSize: '0.68rem',
            fontWeight: 750,
            backdropFilter: 'blur(4px)',
            pointerEvents: 'none',
            zIndex: 4,
          }}
        >
          {activeIndex + 1} / {images.length}
        </div>
      </div>

      {/* Thumbnails list */}
      {images.length > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: images.length <= 5 ? 'center' : 'flex-start',
            gap: '0.42rem',
            padding: '0.1rem 0.65rem 0.25rem',
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            scrollSnapType: 'x mandatory',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
          }}
        >
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => scrollToSlide(idx)}
              style={{
                width: 'clamp(46px, 12.5vw, 60px)',
                height: 'clamp(46px, 12.5vw, 60px)',
                padding: 0,
                border:
                  idx === activeIndex
                    ? '2px solid hsl(var(--primary))'
                    : '1.5px solid hsl(var(--border))',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
                background: 'hsl(var(--bg-surface))',
                cursor: 'pointer',
                opacity: idx === activeIndex ? 1 : 0.65,
                transition: 'all var(--ease-fast)',
                flexShrink: 0,
                scrollSnapAlign: 'start',
              }}
            >
              <img
                src={getOptimizedImageUrl(img, { width: 150, height: 150, quality: 'auto', crop: 'fill' })}
                alt={`Thumbnail ${idx + 1}`}
                onError={(e) => {
                  e.currentTarget.src = '/images/placeholder.svg'
                }}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </button>
          ))}
        </div>
      )}

      {lightboxModal}
    </div>
  )
}
