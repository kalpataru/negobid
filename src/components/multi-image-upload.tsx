'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { uploadImage } from '@/app/actions/upload'
import { compressImage } from '@/lib/image-compressor'

interface MultiImageUploadProps {
    name?: string
    initialImages?: string[]
    injectedUrls?: string[]
    externalToggle?: { url: string; seq: number } | null
    maxImages?: number
    onUploadingChange?: (isUploading: boolean) => void
    onPreviewUrlsChange?: (urls: string[]) => void
    onUploadError?: (message: string) => void
    onFailedCountChange?: (failedCount: number) => void
}

interface UploadItem {
    id: string
    file?: File
    previewUrl: string
    remoteUrl?: string
    status: 'uploading' | 'success' | 'error'
    progress?: string
    error?: string
}

const EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp|jfif)$/i

export default function MultiImageUpload({
    name = 'images',
    initialImages = [],
    injectedUrls = [],
    externalToggle = null,
    maxImages = 6,
    onUploadingChange,
    onPreviewUrlsChange,
    onUploadError,
    onFailedCountChange,
}: MultiImageUploadProps) {
    const [items, setItems] = useState<UploadItem[]>(() => {
        if (!initialImages || initialImages.length === 0) return []
        return initialImages.filter(Boolean).map((url, idx) => ({
            id: `init-${idx}-${url}`,
            previewUrl: url,
            remoteUrl: url,
            status: 'success' as const
        }))
    })

    const [isDragging, setIsDragging] = useState(false)
    const [notice, setNotice] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const blobUrlsRef = useRef<Set<string>>(new Set())

    // Track latest parent callbacks in refs so inline arrow props never re-trigger useEffects in an infinite loop
    const callbacksRef = useRef({
        onUploadingChange,
        onPreviewUrlsChange,
        onUploadError,
        onFailedCountChange,
    })
    callbacksRef.current = {
        onUploadingChange,
        onPreviewUrlsChange,
        onUploadError,
        onFailedCountChange,
    }

    // Track uploading and failed status
    const isUploadingAny = items.some(it => it.status === 'uploading')
    const failedCount = items.filter(it => it.status === 'error').length
    const prevPreviewKeyRef = useRef<string | null>(null)

    useEffect(() => {
        callbacksRef.current.onUploadingChange?.(isUploadingAny)
    }, [isUploadingAny])

    useEffect(() => {
        callbacksRef.current.onFailedCountChange?.(failedCount)
    }, [failedCount])

    useEffect(() => {
        const nextUrls = items
            .filter(it => it.status !== 'error')
            .map(it => it.remoteUrl || it.previewUrl)
            .filter(Boolean)
        const nextKey = nextUrls.join('\n')
        if (prevPreviewKeyRef.current === nextKey) return
        prevPreviewKeyRef.current = nextKey
        callbacksRef.current.onPreviewUrlsChange?.(nextUrls)
    }, [items])

    // Clean up created object URLs on unmount
    useEffect(() => {
        const urlsToClean = blobUrlsRef.current
        return () => {
            urlsToClean.forEach(url => {
                if (url.startsWith('blob:')) {
                    try {
                        URL.revokeObjectURL(url)
                    } catch {
                        // ignore
                    }
                }
            })
        }
    }, [])

    // Synchronize initial images when editing
    useEffect(() => {
        if (initialImages && initialImages.length > 0) {
            setItems(prev => {
                if (prev.length > 0) return prev
                return initialImages.filter(Boolean).map((url, idx) => ({
                    id: `init-${idx}-${url}`,
                    previewUrl: url,
                    remoteUrl: url,
                    status: 'success' as const,
                }))
            })
        }
    }, [initialImages])

    const lastHandledToggleSeqRef = useRef<number>(0)

    // Toggle category stock image URLs in/out cleanly when clicked in CategoryImagePicker
    useEffect(() => {
        if (!externalToggle || !externalToggle.url) return
        if (externalToggle.seq === lastHandledToggleSeqRef.current) return
        lastHandledToggleSeqRef.current = externalToggle.seq

        const targetUrl = externalToggle.url.trim()
        if (!targetUrl) return

        setItems(prev => {
            const exists = prev.some(it => (it.remoteUrl || it.previewUrl) === targetUrl)
            if (exists) {
                setNotice(null)
                return prev.filter(it => (it.remoteUrl || it.previewUrl) !== targetUrl)
            }
            if (prev.length >= maxImages) {
                const msg = `Photo limit reached: Your plan allows up to ${maxImages} photos per listing. Remove a photo to select another.`
                setNotice(msg)
                return prev
            }
            setNotice(null)
            return [
                ...prev,
                {
                    id: `stock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    previewUrl: targetUrl,
                    remoteUrl: targetUrl,
                    status: 'success' as const,
                },
            ]
        })
    }, [externalToggle, maxImages])

    // Append any AI-generated or externally injected image URLs smoothly without losing existing photos
    useEffect(() => {
        if (!injectedUrls || injectedUrls.length === 0) return
        setItems(prev => {
            const existingSet = new Set(prev.map(it => it.remoteUrl || it.previewUrl))
            const toAdd = injectedUrls.filter(u => u && !existingSet.has(u))
            if (toAdd.length === 0) return prev
            const allowedSlots = Math.max(0, maxImages - prev.length)
            const sliced = toAdd.slice(0, allowedSlots > 0 ? allowedSlots : 1)
            const appended: UploadItem[] = sliced.map((url, idx) => ({
                id: `ai-${Date.now()}-${idx}`,
                previewUrl: url,
                remoteUrl: url,
                status: 'success' as const,
            }))
            return [...prev.slice(0, maxImages - appended.length), ...appended]
        })
    }, [injectedUrls, maxImages])

    // Upload an individual item
    const uploadSingleItem = useCallback(async (item: UploadItem) => {
        if (!item.file) return

        setItems(prev => prev.map(it => it.id === item.id ? { ...it, status: 'uploading', progress: 'Compressing...', error: undefined } : it))

        try {
            const compressed = await compressImage(item.file, 1280, 1280, 0.82)

            setItems(prev => prev.map(it => it.id === item.id ? { ...it, progress: 'Uploading to Cloud...' } : it))

            const formData = new FormData()
            formData.append('file', compressed)

            let remoteUrl: string | null = null
            let uploadErr: string | null = null

            // 1. Try dedicated fast Route Handler
            try {
                const res = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData
                })
                const data = await res.json()
                if (res.ok && data.success && data.url) {
                    remoteUrl = data.url
                } else {
                    uploadErr = data.error || 'Upload failed'
                }
            } catch (fetchErr: any) {
                // 2. Fallback to Server Action if route handler fails
                try {
                    const actionResult = await uploadImage(formData)
                    if (actionResult.url) {
                        remoteUrl = actionResult.url
                    } else {
                        uploadErr = actionResult.error || fetchErr?.message || 'Upload failed'
                    }
                } catch (actionErr: any) {
                    uploadErr = actionErr?.message || fetchErr?.message || 'Network error during upload'
                }
            }

            if (remoteUrl) {
                setItems(prev => prev.map(it => it.id === item.id ? {
                    ...it,
                    status: 'success',
                    remoteUrl,
                    progress: undefined,
                    error: undefined
                } : it))
            } else {
                const failText = uploadErr || 'Failed to upload photo. Please check your internet connection or try a smaller image.'
                const isPolicyBlockedPhoto = /Non-Approved Photo|Unsupported file format|Invalid or unsafe file/i.test(
                    failText
                )
                if (isPolicyBlockedPhoto) {
                    setNotice(failText)
                    setItems(prev => {
                        const target = prev.find(it => it.id === item.id)
                        if (target?.previewUrl?.startsWith('blob:')) {
                            try {
                                URL.revokeObjectURL(target.previewUrl)
                            } catch {
                                // ignore
                            }
                        }
                        return prev.filter(it => it.id !== item.id)
                    })
                } else {
                    setItems(prev => prev.map(it => it.id === item.id ? {
                        ...it,
                        status: 'error',
                        progress: undefined,
                        error: failText
                    } : it))
                }
                callbacksRef.current.onUploadError?.(failText)
            }
        } catch (err: any) {
            console.error('[Upload Single Item Exception]', err)
            const errText = err?.message || 'Error processing photo. Please try a standard JPG, PNG, or WebP image.'
            setItems(prev => prev.map(it => it.id === item.id ? {
                ...it,
                status: 'error',
                progress: undefined,
                error: errText
            } : it))
            if (onUploadError) onUploadError(errText)
        }
    }, [onUploadError])

    const handleFiles = useCallback((fileList: FileList | File[]) => {
        const rawFiles = Array.from(fileList)

        // Filter images using MIME type or file extension (handles Windows .jfif, .webp, camera exports)
        const selectedFiles = rawFiles.filter(f => {
            if (f.type && f.type.startsWith('image/')) return true
            return EXT_REGEX.test(f.name)
        })

        if (selectedFiles.length === 0) {
            if (rawFiles.length > 0) {
                const msg = 'Unsupported file format: Please select valid image files (JPG, PNG, WebP, AVIF, or HEIC).'
                setNotice(msg)
                if (onUploadError) onUploadError(msg)
            }
            return
        }

        const remainingSlots = maxImages - items.length
        if (remainingSlots <= 0) {
            const msg = `Photo limit reached: Your plan allows up to ${maxImages} photos per listing.`
            setNotice(msg)
            if (onUploadError) onUploadError(msg)
            return
        }

        const filesToUpload = selectedFiles.slice(0, remainingSlots)
        let pendingNotice: string | null = null
        if (selectedFiles.length > remainingSlots) {
            pendingNotice = `Added the first ${remainingSlots} photo(s) (maximum ${maxImages} photos allowed per post).`
            if (onUploadError) onUploadError(pendingNotice)
        }

        const validFiles = filesToUpload.filter(file => {
            if (file.size > 15 * 1024 * 1024) {
                pendingNotice = `"${file.name}" exceeds the 15MB size limit and could not be loaded.`
                if (onUploadError) onUploadError(pendingNotice)
                return false
            }
            return true
        })

        setNotice(pendingNotice)

        if (validFiles.length === 0) return

        // Create new item entries with INSTANT local object URLs for immediate preview
        const newItems: UploadItem[] = validFiles.map((file, idx) => {
            let preview = ''
            try {
                preview = URL.createObjectURL(file)
                blobUrlsRef.current.add(preview)
            } catch {
                preview = ''
            }
            return {
                id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
                file,
                previewUrl: preview,
                status: 'uploading' as const,
                progress: 'Preparing...'
            }
        })

        setItems(prev => [...prev, ...newItems])

        // Trigger asynchronous uploads
        newItems.forEach(item => {
            uploadSingleItem(item)
        })

        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }, [items.length, maxImages, uploadSingleItem])

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            handleFiles(e.target.files)
        }
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
        if (e.dataTransfer.files) {
            handleFiles(e.dataTransfer.files)
        }
    }

    const removeItem = (idToRemove: string) => {
        setItems(prev => {
            const itemToRemove = prev.find(it => it.id === idToRemove)
            if (itemToRemove && itemToRemove.previewUrl.startsWith('blob:')) {
                try {
                    URL.revokeObjectURL(itemToRemove.previewUrl)
                    blobUrlsRef.current.delete(itemToRemove.previewUrl)
                } catch {
                    // ignore
                }
            }
            return prev.filter(it => it.id !== idToRemove)
        })
    }

    const makeCover = (indexToCover: number) => {
        if (indexToCover === 0) return
        setItems(prev => {
            const next = [...prev]
            const [selected] = next.splice(indexToCover, 1)
            next.unshift(selected)
            return next
        })
    }

    const moveItem = (index: number, direction: 'left' | 'right') => {
        const targetIndex = direction === 'left' ? index - 1 : index + 1
        if (targetIndex < 0 || targetIndex >= items.length) return
        setItems(prev => {
            const next = [...prev]
            const temp = next[index]
            next[index] = next[targetIndex]
            next[targetIndex] = temp
            return next
        })
    }

    // Only successfully uploaded remote URLs are passed to the form action
    const successfulRemoteUrls = items
        .filter(it => it.status === 'success' && it.remoteUrl)
        .map(it => it.remoteUrl as string)

    const uploadingCount = items.filter(it => it.status === 'uploading').length
    const errorCount = items.filter(it => it.status === 'error').length

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {/* Hidden Inputs for Ad Form Submissions */}
            <input type="hidden" name={name} value={JSON.stringify(successfulRemoteUrls)} />
            <input type="hidden" name="imageUrl" value={successfulRemoteUrls[0] || ''} />

            {/* Drag & Drop Upload Zone */}
            <div
                role="button"
                tabIndex={items.length >= maxImages ? -1 : 0}
                aria-label="Upload listing photos (click or press Enter to browse files, or drag and drop)"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => items.length < maxImages && fileInputRef.current?.click()}
                onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && items.length < maxImages) {
                        e.preventDefault()
                        fileInputRef.current?.click()
                    }
                }}
                style={{
                    border: `1.5px dashed ${isDragging ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                    background: isDragging ? 'hsl(var(--primary) / 0.08)' : 'hsl(var(--bg-surface) / 0.55)',
                    borderRadius: '14px',
                    padding: '0.9rem 1.15rem',
                    cursor: items.length >= maxImages ? 'default' : 'pointer',
                    transition: 'all 0.2s ease',
                    position: 'relative',
                }}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.jfif,.heic,.heif,.webp"
                    onChange={handleFileInputChange}
                    style={{ display: 'none' }}
                    disabled={items.length >= maxImages}
                />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '220px', flex: 1 }}>
                        <span
                            style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '10px',
                                background: 'hsl(var(--primary) / 0.12)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.35rem',
                                flexShrink: 0,
                            }}
                        >
                            📸
                        </span>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'hsl(var(--text-primary))' }}>
                                {items.length >= maxImages
                                    ? `Maximum ${maxImages} photos reached`
                                    : 'Click to upload photos or drag & drop here'}
                            </div>
                            <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', margin: '0.1rem 0 0 0' }}>
                                Up to <strong>{maxImages} photos</strong> (JPG, PNG, WebP). 1st photo is your cover image.
                            </p>
                        </div>
                    </div>

                    {items.length < maxImages && (
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ pointerEvents: 'none', fontWeight: 800, fontSize: '0.78rem', padding: '0.45rem 0.9rem', borderRadius: '999px' }}
                        >
                            ➕ Add Photos ({items.length}/{maxImages})
                        </button>
                    )}
                </div>

                {uploadingCount > 0 && (
                    <div style={{
                        marginTop: '0.85rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.35rem 0.95rem',
                        borderRadius: 'var(--radius-full)',
                        background: 'hsl(var(--primary) / 0.15)',
                        color: 'hsl(var(--primary))',
                        fontWeight: 750,
                        fontSize: '0.82rem'
                    }}>
                        <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
                        <span>Optimizing &amp; uploading {uploadingCount} photo(s)... Please wait.</span>
                    </div>
                )}
            </div>

            {/* Inline Upload Notice Banner (non-blocking alternative to alert) */}
            {notice && (
                <div
                    role="status"
                    style={{
                        padding: '0.65rem 0.9rem',
                        background: 'hsl(38 92% 50% / 0.12)',
                        border: '1px solid hsl(38 92% 45% / 0.35)',
                        borderRadius: 'var(--radius-md)',
                        color: 'hsl(28 90% 32%)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.65rem',
                    }}
                >
                    <span>ℹ️ {notice}</span>
                    <button
                        type="button"
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss notice"
                        style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 900, fontSize: '0.85rem' }}
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Error Notification Banner */}
            {errorCount > 0 && (
                <div
                    role="alert"
                    aria-live="assertive"
                    style={{
                    padding: '0.75rem 1rem',
                    background: 'hsl(var(--danger) / 0.12)',
                    border: '1.5px solid hsl(var(--danger) / 0.3)',
                    borderRadius: 'var(--radius-md)',
                    color: 'hsl(var(--danger))',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>⚠️</span>
                        <span>{errorCount} photo(s) failed to upload. You can click retry on the photo card.</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            // Retry all failed items
                            items.filter(it => it.status === 'error').forEach(it => uploadSingleItem(it))
                        }}
                        className="btn btn-sm"
                        style={{
                            background: 'hsl(var(--danger))',
                            color: 'white',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '6px'
                        }}
                    >
                        🔄 Retry All
                    </button>
                </div>
            )}

            {/* Instant Photo Grid & Management */}
            {items.length > 0 && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 750, color: 'hsl(var(--text-primary))' }}>
                            Listing Photos ({successfulRemoteUrls.length}/{maxImages} ready)
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'hsl(var(--text-secondary))' }}>
                            ⭐ 1st photo is your listing cover
                        </span>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 95px), 1fr))',
                        gap: '0.65rem'
                    }}>
                        {items.map((item, idx) => (
                            <div
                                key={item.id}
                                style={{
                                    position: 'relative',
                                    height: 'clamp(95px, 24vw, 125px)',
                                    borderRadius: 'var(--radius-md)',
                                    overflow: 'hidden',
                                    border: idx === 0 ? '2.5px solid hsl(var(--primary))' : item.status === 'error' ? '2px solid hsl(var(--danger))' : '1px solid hsl(var(--border))',
                                    background: 'hsl(var(--bg-surface))',
                                    boxShadow: 'var(--shadow-xs)'
                                }}
                            >
                                {/* Thumbnail Image */}
                                <img
                                    src={item.previewUrl}
                                    alt={`Listing photo ${idx + 1}`}
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        filter: item.status === 'uploading' ? 'brightness(0.65)' : item.status === 'error' ? 'grayscale(0.8) brightness(0.6)' : 'none',
                                        transition: 'filter 0.2s ease'
                                    }}
                                    onError={(e) => {
                                        // If local preview or remote url fails, fallback gracefully
                                        e.currentTarget.src = '/images/placeholder.svg'
                                    }}
                                />

                                {/* Cover Photo Badge */}
                                {idx === 0 && item.status === 'success' && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '4px',
                                        left: '4px',
                                        background: 'hsl(var(--primary))',
                                        color: 'white',
                                        fontSize: '0.6rem',
                                        fontWeight: 800,
                                        padding: '0.12rem 0.4rem',
                                        borderRadius: 'var(--radius-xs)',
                                        boxShadow: '0 2px 5px rgba(0,0,0,0.3)',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.04em',
                                        zIndex: 2
                                    }}>
                                        ⭐ Cover
                                    </div>
                                )}

                                {/* Top Right Delete Button */}
                                <button
                                    type="button"
                                    onClick={() => removeItem(item.id)}
                                    title="Delete photo"
                                    aria-label={`Remove photo ${idx + 1}`}
                                    style={{
                                        position: 'absolute',
                                        top: '4px',
                                        right: '4px',
                                        background: 'rgba(0, 0, 0, 0.75)',
                                        color: '#ff4d4f',
                                        border: 'none',
                                        borderRadius: '50%',
                                        width: '24px',
                                        height: '24px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        fontSize: '0.85rem',
                                        fontWeight: 800,
                                        lineHeight: 1,
                                        zIndex: 3,
                                        transition: 'transform 0.15s ease'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.15)'}
                                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                                >
                                    ✕
                                </button>

                                {/* In-Flight Uploading Overlay */}
                                {item.status === 'uploading' && (
                                    <div style={{
                                        position: 'absolute',
                                        inset: 0,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.25rem',
                                        padding: '0.35rem',
                                        color: 'white',
                                        textAlign: 'center',
                                        zIndex: 2,
                                        background: 'rgba(0,0,0,0.45)'
                                    }}>
                                        <span style={{ animation: 'spin 1s linear infinite', fontSize: '1.25rem' }}>⏳</span>
                                        <span style={{ fontSize: '0.64rem', fontWeight: 750, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                                            {item.progress || 'Uploading...'}
                                        </span>
                                    </div>
                                )}

                                {/* Upload Error Overlay with Retry */}
                                {item.status === 'error' && (
                                    <div style={{
                                        position: 'absolute',
                                        inset: 0,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.3rem',
                                        padding: '0.35rem',
                                        color: 'white',
                                        textAlign: 'center',
                                        zIndex: 2,
                                        background: 'rgba(239, 68, 68, 0.65)'
                                    }}>
                                        <span style={{ fontSize: '1.1rem' }}>⚠️</span>
                                        <span style={{ fontSize: '0.62rem', fontWeight: 800, lineHeight: 1.1 }}>
                                            Upload Failed
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => uploadSingleItem(item)}
                                            style={{
                                                background: 'white',
                                                color: '#b91c1c',
                                                border: 'none',
                                                borderRadius: '4px',
                                                fontSize: '0.62rem',
                                                fontWeight: 800,
                                                padding: '0.15rem 0.4rem',
                                                cursor: 'pointer',
                                                boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                                            }}
                                        >
                                            🔄 Retry
                                        </button>
                                    </div>
                                )}

                                {/* Bottom Reorder & Cover Toolbar */}
                                {item.status === 'success' && (
                                    <div style={{
                                        position: 'absolute',
                                        bottom: 0,
                                        left: 0,
                                        right: 0,
                                        background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-around',
                                        padding: '0.35rem 0.2rem 0.2rem',
                                        zIndex: 2
                                    }}>
                                        {idx > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => moveItem(idx, 'left')}
                                                title="Move Left"
                                                style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', fontSize: '0.75rem', padding: '0.1rem' }}
                                            >
                                                ◀
                                            </button>
                                        )}

                                        {idx !== 0 && (
                                            <button
                                                type="button"
                                                onClick={() => makeCover(idx)}
                                                title="Set as Listing Cover"
                                                style={{
                                                    background: 'rgba(255,255,255,0.25)',
                                                    border: 'none',
                                                    color: 'white',
                                                    cursor: 'pointer',
                                                    fontSize: '0.6rem',
                                                    fontWeight: 750,
                                                    padding: '0.12rem 0.35rem',
                                                    borderRadius: '3px'
                                                }}
                                            >
                                                Cover
                                            </button>
                                        )}

                                        {idx < items.length - 1 && (
                                            <button
                                                type="button"
                                                onClick={() => moveItem(idx, 'right')}
                                                title="Move Right"
                                                style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', fontSize: '0.75rem', padding: '0.1rem' }}
                                            >
                                                ▶
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
