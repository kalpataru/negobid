'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { generateAiImageForAd } from '@/app/actions/admin'
import { AI_IMAGE_MODEL_OPTIONS } from '@/lib/category-image-shared'

interface AdminAiImageButtonProps {
    adId: string
    adTitle: string
    compact?: boolean
    onGenerated?: (imageUrl: string) => void
}

/**
 * Admin-only button rendered exclusively inside Admin/Moderation management views
 * when an advertisement has no real uploaded photo. Supports 1-click AI generation
 * or custom AI model + optional instructions + 1-click publish.
 */
export default function AdminAiImageButton({
    adId,
    adTitle,
    compact = false,
    onGenerated,
}: AdminAiImageButtonProps) {
    const router = useRouter()
    const [isPending, startTransition] = useTransition()
    const [generatedUrl, setGeneratedUrl] = useState<string | null>(null)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)
    const [showOptions, setShowOptions] = useState<boolean>(false)
    const [selectedModel, setSelectedModel] = useState<string>('auto')
    const [customInstructions, setCustomInstructions] = useState<string>('')
    const [publishNow, setPublishNow] = useState<boolean>(false)

    const handleGenerate = () => {
        if (isPending || generatedUrl) return
        setErrorMsg(null)

        startTransition(async () => {
            try {
                const res = await generateAiImageForAd(adId, {
                    selectedModel,
                    additionalInstructions: customInstructions.trim() || undefined,
                    publishNow,
                })
                if (!res?.ok || !res.imageUrl) {
                    setErrorMsg(res?.error || 'Could not generate AI image. Please retry.')
                    return
                }
                setGeneratedUrl(res.imageUrl)
                setShowOptions(false)
                if (onGenerated) {
                    onGenerated(res.imageUrl)
                }
                router.refresh()
            } catch {
                setErrorMsg('Network error while generating AI image. Please retry.')
            }
        })
    }

    if (generatedUrl) {
        return (
            <span
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.38rem',
                    padding: compact ? '0.28rem 0.62rem' : '0.35rem 0.72rem',
                    borderRadius: '9px',
                    background: 'hsl(142 70% 45% / 0.14)',
                    border: '1px solid hsl(142 70% 45% / 0.35)',
                    color: 'hsl(142 75% 28%)',
                    fontSize: compact ? '0.72rem' : '0.76rem',
                    fontWeight: 800,
                }}
                title={`AI photo generated and saved for "${adTitle}"`}
            >
                <img
                    src={generatedUrl}
                    alt=""
                    style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '4px',
                        objectFit: 'cover',
                    }}
                />
                <span>✅ {publishNow ? 'AI Image Saved & Published' : 'AI Image Saved'}</span>
            </span>
        )
    }

    return (
        <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isPending}
                    className="btn btn-sm"
                    style={{
                        padding: compact ? '0.32rem 0.68rem' : '0.38rem 0.82rem',
                        fontSize: compact ? '0.73rem' : '0.77rem',
                        fontWeight: 850,
                        borderRadius: '9px',
                        background: isPending
                            ? 'hsl(265 75% 52% / 0.16)'
                            : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                        color: isPending ? '#6d28d9' : '#ffffff',
                        border: isPending ? '1px solid rgba(124, 58, 237, 0.35)' : 'none',
                        boxShadow: isPending ? 'none' : '0 3px 10px rgba(109, 40, 217, 0.28)',
                        cursor: isPending ? 'wait' : 'pointer',
                        whiteSpace: 'nowrap',
                    }}
                    title="Admin Only: Auto-generate a realistic AI listing photo and attach it to this post"
                >
                    {isPending ? '⏳ Generating AI Image...' : '✨ AI Generate Image'}
                </button>
                <button
                    type="button"
                    onClick={() => setShowOptions(prev => !prev)}
                    disabled={isPending}
                    className="btn btn-outline btn-sm"
                    style={{
                        padding: compact ? '0.28rem 0.5rem' : '0.34rem 0.58rem',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        borderRadius: '8px',
                    }}
                    title="Choose AI Model, add optional instructions, or pick a Category Image"
                >
                    ⚙️
                </button>
                {errorMsg && (
                    <span
                        style={{
                            fontSize: '0.71rem',
                            fontWeight: 750,
                            color: 'hsl(var(--danger))',
                        }}
                    >
                        ⚠️ {errorMsg}
                    </span>
                )}
            </span>

            {showOptions && (
                <div
                    style={{
                        padding: '0.6rem',
                        borderRadius: '10px',
                        border: '1px solid hsl(var(--border))',
                        background: 'hsl(var(--bg-card, var(--surface)))',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                        minWidth: '250px',
                        maxWidth: '340px',
                    }}
                >
                    <select
                        className="input"
                        value={selectedModel}
                        onChange={e => setSelectedModel(e.target.value)}
                        style={{ fontSize: '0.75rem', padding: '0.32rem 0.5rem' }}
                    >
                        {AI_IMAGE_MODEL_OPTIONS.map(opt => (
                            <option key={opt.id} value={opt.id}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        className="input"
                        placeholder="Optional extra instructions..."
                        value={customInstructions}
                        onChange={e => setCustomInstructions(e.target.value)}
                        style={{ fontSize: '0.75rem', padding: '0.32rem 0.5rem' }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', fontWeight: 750 }}>
                            <input
                                type="checkbox"
                                checked={publishNow}
                                onChange={e => setPublishNow(e.target.checked)}
                            />
                            <span>Publish live immediately</span>
                        </label>
                        <Link
                            href="/dashboard/admin/images?tab=unpublished"
                            style={{ fontSize: '0.72rem', fontWeight: 800, color: 'hsl(var(--primary))' }}
                        >
                            🖼️ Pick Category Image →
                        </Link>
                    </div>
                </div>
            )}
        </span>
    )
}
