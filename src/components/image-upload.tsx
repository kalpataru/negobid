'use client'

import { useState, useEffect } from 'react'
import { uploadImage } from '@/app/actions/upload'
import { compressImage } from '@/lib/image-compressor'

export default function ImageUpload({ name, initialValue }: { name: string, initialValue?: string }) {
    const [preview, setPreview] = useState<string>(initialValue || '')
    const [value, setValue] = useState<string>(initialValue || '')
    const [isLoading, setIsLoading] = useState(false)
    const [compressionInfo, setCompressionInfo] = useState<string | null>(null)

    useEffect(() => {
        if (initialValue) {
            setPreview(initialValue)
            setValue(initialValue)
        }
    }, [initialValue])

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (file.size > 15 * 1024 * 1024) {
            alert('File is too large. Max 15MB allowed.')
            return
        }

        // Instant local preview
        try {
            const localUrl = URL.createObjectURL(file)
            setPreview(localUrl)
        } catch {
            // ignore
        }

        setIsLoading(true)
        setCompressionInfo('Compressing & optimizing photo...')

        try {
            const originalSizeMb = (file.size / (1024 * 1024)).toFixed(2)
            const compressed = await compressImage(file, 1280, 1280, 0.82)
            const compressedSizeKb = Math.round(compressed.size / 1024)

            setCompressionInfo(`Optimized: ${originalSizeMb}MB → ${compressedSizeKb}KB. Uploading...`)

            const formData = new FormData()
            formData.append('file', compressed)

            let remoteUrl: string | null = null
            let uploadError: string | null = null

            // Try fast Route Handler first
            try {
                const res = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData,
                })
                const data = await res.json()
                if (res.ok && data.success && data.url) {
                    remoteUrl = data.url
                } else {
                    uploadError = data.error
                }
            } catch (fetchErr: any) {
                // Fallback to Server Action
                try {
                    const actionResult = await uploadImage(formData)
                    if (actionResult.url) {
                        remoteUrl = actionResult.url
                    } else {
                        uploadError = actionResult.error || fetchErr?.message
                    }
                } catch (actionErr: any) {
                    uploadError = actionErr?.message || fetchErr?.message || 'Network error'
                }
            }

            if (remoteUrl) {
                setPreview(remoteUrl)
                setValue(remoteUrl)
            } else {
                alert('Upload failed: ' + (uploadError || 'Unknown error'))
                setPreview(initialValue || '')
                setValue(initialValue || '')
            }
        } catch (err: any) {
            console.error(err)
            alert('Something went wrong during image upload: ' + (err?.message || ''))
            setPreview(initialValue || '')
            setValue(initialValue || '')
        } finally {
            setIsLoading(false)
            setCompressionInfo(null)
        }
    }

    return (
        <div>
            <div style={{ marginBottom: '0.5rem' }}>
                <input
                    type="file"
                    accept="image/*,.jfif,.heic,.heif,.webp"
                    onChange={handleFileChange}
                    style={{ fontSize: '0.9rem' }}
                    disabled={isLoading}
                />
            </div>

            <input type="hidden" name={name} value={value} />

            {isLoading && (
                <p style={{ fontSize: '0.85rem', color: 'hsl(var(--primary))', fontWeight: 600 }}>
                    ⏳ {compressionInfo || 'Uploading & Optimizing...'}
                </p>
            )}

            {preview && !isLoading && (
                <div style={{ marginTop: '0.5rem', width: '220px', height: '160px', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', position: 'relative', boxShadow: 'var(--shadow-xs)' }}>
                    <img
                        src={preview}
                        alt="Upload Preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                            e.currentTarget.src = '/images/placeholder.svg'
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => { setPreview(''); setValue(''); setCompressionInfo(null) }}
                        style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            background: 'rgba(0,0,0,0.65)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '26px',
                            height: '26px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1rem',
                            lineHeight: 1
                        }}
                        title="Remove image"
                    >
                        &times;
                    </button>
                </div>
            )}
        </div>
    )
}
