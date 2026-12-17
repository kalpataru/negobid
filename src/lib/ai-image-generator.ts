import { getAiModerationConfig } from '@/lib/ai-moderation'
import { cleanDescriptionWithoutSpecs } from '@/lib/ad-spec-helper'
import { getCloudinaryClient } from '@/lib/cloudinary'
import { AI_IMAGE_MODEL_OPTIONS, type AiImageModelId } from '@/lib/category-image-shared'

export { AI_IMAGE_MODEL_OPTIONS, type AiImageModelId }

export interface AiAdImageInput {
    adId: string
    title: string
    category: string
    description?: string | null
    city?: string | null
    state?: string | null
    selectedModel?: AiImageModelId
    additionalInstructions?: string | null
    saveAsCategoryLibraryAsset?: boolean
}

export interface AdminCustomAiImageInput {
    category: string
    title?: string | null
    additionalInstructions?: string | null
    selectedModel?: AiImageModelId
    folder?: string
    publicIdPrefix?: string
}

export interface AiAdImageResult {
    url: string
    providerUsed: string
    promptUsed: string
}

interface RawGeneratedBuffer {
    buffer: Buffer
    provider: string
    cropTopTo768?: boolean
}

function sanitizePromptFragment(raw?: string | null, maxLen = 280): string {
    if (!raw) return ''
    return raw
        .replace(/[`"<>]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen)
}

function getCategoryPhotographyHint(category: string): string {
    const lowerCat = (category || 'General').toLowerCase()

    if (lowerCat.includes('real estate')) {
        return 'bright realistic modern Indian residential or commercial property photography, natural daylight, clean architecture and tidy interior or exterior, wide angle lens'
    }
    if (lowerCat.includes('vehicle') || lowerCat.includes('bike') || lowerCat.includes('spare part')) {
        return 'realistic outdoor automotive photograph parked cleanly in natural daylight on a neat Indian street or showroom floor, sharp vehicle body details, clean composition'
    }
    if (
        lowerCat.includes('mobile') ||
        lowerCat.includes('electronic') ||
        lowerCat.includes('appliance') ||
        lowerCat.includes('cctv')
    ) {
        return 'clean realistic studio product photograph placed neatly on a modern wooden desk or bright home interior, soft natural lighting, crisp details'
    }
    if (
        lowerCat.includes('job') ||
        lowerCat.includes('service') ||
        lowerCat.includes('education') ||
        lowerCat.includes('tutorial') ||
        lowerCat.includes('it service')
    ) {
        return 'clean modern Indian professional workplace, learning space, or local service environment, warm natural lighting, editorial realistic photography'
    }
    if (lowerCat.includes('furniture')) {
        return 'well-lit realistic home or office interior showcasing the furniture piece cleanly, warm daylight, tidy contemporary Indian space'
    }
    if (lowerCat.includes('business') || lowerCat.includes('commercial') || lowerCat.includes('industrial')) {
        return 'clean realistic Indian commercial shopfront, modern workspace, or professional equipment setup in bright natural daylight'
    }
    if (lowerCat.includes('agriculture') || lowerCat.includes('solar')) {
        return 'crisp outdoor daylight photography in a clean Indian farm or rooftop renewable energy installation, vibrant natural colors'
    }
    if (lowerCat.includes('fashion') || lowerCat.includes('jewelry') || lowerCat.includes('beauty')) {
        return 'editorial boutique studio photography with soft diffused lighting, refined neutral background, sharp texture detail'
    }
    if (lowerCat.includes('food') || lowerCat.includes('catering')) {
        return 'appetizing clean culinary photography on a tidy table setting, warm natural lighting, shallow depth of field'
    }

    return 'clean realistic product or lifestyle photography on a tidy neutral surface, natural daylight, sharp focus, authentic high-grade classified showcase photo'
}

function buildFallbackScenePrompt(input: {
    title?: string | null
    category: string
    additionalInstructions?: string | null
}): string {
    const cat = (input.category || 'General').trim()
    const cleanTitle = sanitizePromptFragment(input.title, 120) || `Professional ${cat} showcase`
    const extra = sanitizePromptFragment(input.additionalInstructions, 280)
    const styleHint = getCategoryPhotographyHint(cat)

    const extraClause = extra ? `, ${extra}` : ''
    return `Photorealistic professional marketplace photo of ${cleanTitle} (${cat})${extraClause}, ${styleHint}, strictly no text, no words, no letters, no numbers, no watermarks, no brand logos, high resolution 4k`
}

function isGeminiOrVertexKey(key: string): boolean {
    const clean = (key || '').trim()
    return clean.startsWith('AIza') || clean.startsWith('AQ.')
}

function buildGeminiRestEndpoints(
    apiKey: string,
    modelName: string,
    method: 'generateContent' | 'predict'
): Array<{ url: string; headers: Record<string, string> }> {
    const cleanKey = apiKey.trim()
    const isVertexExpress = cleanKey.startsWith('AQ.')

    const vertexEp = {
        url: `https://aiplatform.googleapis.com/v1/publishers/google/models/${modelName}:${method}`,
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cleanKey,
        } as Record<string, string>,
    }

    const studioEp = {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:${method}?key=${encodeURIComponent(
            cleanKey
        )}`,
        headers: {
            'Content-Type': 'application/json',
        } as Record<string, string>,
    }

    return isVertexExpress ? [vertexEp, studioEp] : [studioEp]
}

/**
 * Uses the Admin's configured LLM key pool (Gemini AIza/AQ., Groq, or OpenAI) if available
 * to distill the subject + category + optional instructions into a crisp camera prompt with zero text.
 */
async function craftScenePromptWithLlm(input: {
    title?: string | null
    category: string
    description?: string | null
    additionalInstructions?: string | null
}): Promise<string> {
    const fallback = buildFallbackScenePrompt(input)
    const extra = sanitizePromptFragment(input.additionalInstructions, 280)

    try {
        const aiConfig = await getAiModerationConfig()
        const activeSlot = aiConfig.slots.find(s => s.enabled && s.apiKey?.trim())
        if (!activeSlot) return fallback

        const cleanTitle =
            sanitizePromptFragment(input.title, 120) || `${input.category} professional showcase`
        const cleanDesc = cleanDescriptionWithoutSpecs(input.description || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 320)

        const systemMsg =
            'You write concise photorealistic studio/editorial photography prompts for an Indian classifieds marketplace. Output ONLY 1 single sentence (max 48 words) describing the physical product, property, vehicle, or scene to photograph in clean lighting. Honor any custom instructions from the admin. NEVER include prices, phone numbers, brand logos, or any text/words/letters/watermarks in the image.'
        const userMsg = [
            `Category: ${input.category}`,
            `Subject / Title: ${cleanTitle}`,
            cleanDesc ? `Context: ${cleanDesc}` : '',
            extra ? `Additional Admin Instructions (MUST follow): ${extra}` : '',
            'Write 1 photorealistic camera prompt (strictly no text or watermarks in image):',
        ]
            .filter(Boolean)
            .join('\n')

        if (activeSlot.provider === 'groq' || activeSlot.provider === 'openai') {
            const endpoint =
                activeSlot.provider === 'groq'
                    ? 'https://api.groq.com/openai/v1/chat/completions'
                    : 'https://api.openai.com/v1/chat/completions'
            const preferredSlotModel =
                activeSlot.model && activeSlot.model !== 'auto' ? activeSlot.model : ''
            const candidateChatModels =
                activeSlot.provider === 'groq'
                    ? Array.from(
                          new Set(
                              [
                                  preferredSlotModel,
                                  'openai/gpt-oss-20b',
                                  'qwen/qwen3-32b',
                                  'llama-3.3-70b-versatile',
                              ].filter(Boolean)
                          )
                      )
                    : Array.from(
                          new Set([preferredSlotModel, 'gpt-4o-mini', 'gpt-4.1-mini'].filter(Boolean))
                      )

            for (const chatModel of candidateChatModels) {
                const res = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${activeSlot.apiKey.trim()}`,
                    },
                    body: JSON.stringify({
                        model: chatModel,
                        messages: [
                            { role: 'system', content: systemMsg },
                            { role: 'user', content: userMsg },
                        ],
                        max_completion_tokens: 140,
                        temperature: 0.45,
                    }),
                    signal: AbortSignal.timeout(4500),
                })

                if (res.ok) {
                    const data = await res.json()
                    const raw = String(data?.choices?.[0]?.message?.content || '')
                        .replace(/<think>[\s\S]*?<\/think>/gi, '')
                        .replace(/["`]/g, '')
                        .replace(/\s+/g, ' ')
                        .trim()
                    if (raw.length >= 20) {
                        return `${raw}${extra ? `, ${extra}` : ''}, photorealistic natural lighting, strictly no text, no letters, no watermarks`
                    }
                }
            }
        } else if (activeSlot.provider === 'gemini' && isGeminiOrVertexKey(activeSlot.apiKey)) {
            const textModels = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash']
            for (const textModel of textModels) {
                const endpoints = buildGeminiRestEndpoints(
                    activeSlot.apiKey,
                    textModel,
                    'generateContent'
                )
                for (const ep of endpoints) {
                    const res = await fetch(ep.url, {
                        method: 'POST',
                        headers: ep.headers,
                        body: JSON.stringify({
                            contents: [
                                { role: 'user', parts: [{ text: `${systemMsg}\n\n${userMsg}` }] },
                            ],
                            generationConfig: { maxOutputTokens: 140, temperature: 0.45 },
                        }),
                        signal: AbortSignal.timeout(4500),
                    })
                    if (res.ok) {
                        const data = await res.json()
                        const parts = data?.candidates?.[0]?.content?.parts || []
                        const textPart = parts.find(
                            (p: any) => typeof p?.text === 'string' && !p?.thought
                        )
                        const raw = String(textPart?.text || '')
                            .replace(/["`]/g, '')
                            .replace(/\s+/g, ' ')
                            .trim()
                        if (raw.length >= 20) {
                            return `${raw}${extra ? `, ${extra}` : ''}, photorealistic natural lighting, strictly no text, no letters, no watermarks`
                        }
                    }
                }
            }
        }
    } catch {
        // Fall back to deterministic category prompt silently
    }
    return fallback
}

// Cache discovered Google image models per API key for 30 minutes
const discoveredGoogleImgCache = new Map<
    string,
    { generateModels: string[]; predictModels: string[]; expiresAt: number }
>()

async function discoverGoogleImageModels(
    apiKey: string
): Promise<{ generateModels: string[]; predictModels: string[] }> {
    const cleanKey = apiKey.trim()
    if (!cleanKey.startsWith('AIza')) {
        return { generateModels: [], predictModels: [] }
    }
    const cacheKey = cleanKey.slice(-12)
    const cached = discoveredGoogleImgCache.get(cacheKey)
    if (cached && Date.now() < cached.expiresAt) {
        return cached
    }

    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
                cleanKey
            )}`,
            { signal: AbortSignal.timeout(5000) }
        )
        if (!res.ok) return { generateModels: [], predictModels: [] }
        const data = await res.json()
        const generateModels: string[] = []
        const predictModels: string[] = []

        for (const m of data?.models || []) {
            const name = String(m?.name || '').replace(/^models\//, '')
            const lower = name.toLowerCase()
            const methods: string[] = m?.supportedGenerationMethods || []
            if (!name) continue

            if (
                (lower.includes('image') || lower.includes('banana')) &&
                methods.includes('generateContent')
            ) {
                generateModels.push(name)
            }
            if (
                (lower.startsWith('imagen-') || lower.includes('imagegeneration')) &&
                methods.includes('predict')
            ) {
                predictModels.push(name)
            }
        }

        const entry = {
            generateModels,
            predictModels,
            expiresAt: Date.now() + 30 * 60 * 1000,
        }
        discoveredGoogleImgCache.set(cacheKey, entry)
        return entry
    } catch {
        return { generateModels: [], predictModels: [] }
    }
}

async function tryGeminiFlashImageOnly(
    apiKey: string,
    prompt: string
): Promise<{ result: RawGeneratedBuffer | null; lastError?: string }> {
    const cleanKey = apiKey.trim()
    if (!isGeminiOrVertexKey(cleanKey)) {
        return { result: null, lastError: 'Invalid Google Gemini / Vertex API key format.' }
    }

    const discovered = await discoverGoogleImageModels(cleanKey)
    const candidateModels = Array.from(
        new Set([
            ...discovered.generateModels,
            'gemini-3.1-flash-image-preview',
            'gemini-3.1-flash-image',
            'gemini-nano-banana-3',
            'gemini-3-pro-image-preview',
            'gemini-2.5-flash-image',
            'gemini-2.5-flash-image-preview',
            'gemini-2.0-flash-preview-image-generation',
            'gemini-2.0-flash-exp-image-generation',
        ])
    )

    let lastError: string | undefined

    for (const modelName of candidateModels) {
        const endpoints = buildGeminiRestEndpoints(cleanKey, modelName, 'generateContent')
        for (const ep of endpoints) {
            try {
                const res = await fetch(ep.url, {
                    method: 'POST',
                    headers: ep.headers,
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts: [{ text: `Generate a photorealistic 4:3 image: ${prompt}` }] }],
                        generationConfig: {
                            responseModalities: ['TEXT', 'IMAGE'],
                        },
                    }),
                    signal: AbortSignal.timeout(20000),
                })

                if (res.ok) {
                    const data = await res.json()
                    const parts = data?.candidates?.[0]?.content?.parts || []
                    const imgPart = parts.find((p: any) => p?.inlineData?.data)
                    if (imgPart?.inlineData?.data) {
                        const buf = Buffer.from(imgPart.inlineData.data, 'base64')
                        if (buf.length > 4096) {
                            return {
                                result: {
                                    buffer: buf,
                                    provider: `Google Gemini (${modelName})`,
                                },
                            }
                        }
                    }
                } else {
                    const errBody = await res.json().catch(() => ({}))
                    const msg = errBody?.error?.message
                    if (msg && !String(msg).toLowerCase().includes('not found')) {
                        lastError = String(msg)
                    }
                }
            } catch {
                // Try next model or endpoint
            }
        }
    }
    return { result: null, lastError }
}

async function tryImagenOnly(
    apiKey: string,
    prompt: string
): Promise<{ result: RawGeneratedBuffer | null; lastError?: string }> {
    const cleanKey = apiKey.trim()
    if (!isGeminiOrVertexKey(cleanKey)) {
        return { result: null, lastError: 'Invalid Google API key format.' }
    }

    const discovered = await discoverGoogleImageModels(cleanKey)
    const candidateModels = Array.from(
        new Set([
            ...discovered.predictModels,
            'imagen-4.0-fast-generate-001',
            'imagen-4.0-generate-001',
            'imagen-3.0-generate-002',
            'imagen-3.0-fast-generate-001',
            'imagegeneration@006',
        ])
    )

    let lastError: string | undefined

    for (const modelName of candidateModels) {
        const endpoints = buildGeminiRestEndpoints(cleanKey, modelName, 'predict')
        for (const ep of endpoints) {
            try {
                const res = await fetch(ep.url, {
                    method: 'POST',
                    headers: ep.headers,
                    body: JSON.stringify({
                        instances: [{ prompt }],
                        parameters: { sampleCount: 1, aspectRatio: '4:3' },
                    }),
                    signal: AbortSignal.timeout(20000),
                })
                if (res.ok) {
                    const data = await res.json()
                    const b64 =
                        data?.predictions?.[0]?.bytesBase64Encoded ||
                        data?.predictions?.[0]?.image?.bytesBase64Encoded
                    if (b64) {
                        const buf = Buffer.from(b64, 'base64')
                        if (buf.length > 4096) {
                            return {
                                result: {
                                    buffer: buf,
                                    provider: `Google Imagen (${modelName})`,
                                },
                            }
                        }
                    }
                } else {
                    const errBody = await res.json().catch(() => ({}))
                    const msg = errBody?.error?.message
                    if (msg && !String(msg).toLowerCase().includes('not found')) {
                        lastError = String(msg)
                    }
                }
            } catch {
                // Try next model
            }
        }
    }
    return { result: null, lastError }
}

async function tryGeminiOrImagenAuto(apiKey: string, prompt: string): Promise<RawGeneratedBuffer | null> {
    const flash = await tryGeminiFlashImageOnly(apiKey, prompt)
    if (flash.result) return flash.result
    const imagen = await tryImagenOnly(apiKey, prompt)
    return imagen.result
}

async function tryOpenAiImageGeneration(
    apiKey: string,
    prompt: string
): Promise<{ result: RawGeneratedBuffer | null; lastError?: string }> {
    const cleanKey = apiKey.trim()
    if (!cleanKey.startsWith('sk-')) {
        return { result: null, lastError: 'Invalid OpenAI API key format.' }
    }

    let lastError: string | undefined

    // 1. Try DALL-E 3 (returns b64_json reliably across all standard OpenAI orgs)
    for (const modelName of ['dall-e-3', 'gpt-image-1']) {
        try {
            const payload =
                modelName === 'gpt-image-1'
                    ? {
                          model: 'gpt-image-1',
                          prompt: prompt.slice(0, 950),
                          n: 1,
                          size: '1024x1024',
                      }
                    : {
                          model: 'dall-e-3',
                          prompt: prompt.slice(0, 950),
                          n: 1,
                          size: '1024x1024',
                          response_format: 'b64_json',
                      }

            const res = await fetch('https://api.openai.com/v1/images/generations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${cleanKey}`,
                },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(25000),
            })

            if (res.ok) {
                const data = await res.json()
                const b64 = data?.data?.[0]?.b64_json
                const remoteUrl = data?.data?.[0]?.url
                if (b64) {
                    const buf = Buffer.from(b64, 'base64')
                    if (buf.length > 4096) {
                        return {
                            result: {
                                buffer: buf,
                                provider: modelName === 'gpt-image-1' ? 'OpenAI GPT-Image-1' : 'OpenAI DALL-E 3',
                            },
                        }
                    }
                } else if (remoteUrl) {
                    const dl = await fetch(remoteUrl, { signal: AbortSignal.timeout(12000) })
                    if (dl.ok) {
                        const buf = Buffer.from(await dl.arrayBuffer())
                        if (buf.length > 4096) {
                            return {
                                result: {
                                    buffer: buf,
                                    provider: modelName === 'gpt-image-1' ? 'OpenAI GPT-Image-1' : 'OpenAI DALL-E 3',
                                },
                            }
                        }
                    }
                }
            } else {
                const errBody = await res.json().catch(() => ({}))
                if (errBody?.error?.message) {
                    lastError = String(errBody.error.message)
                }
            }
        } catch {
            // Try next OpenAI model
        }
    }

    return { result: null, lastError }
}

interface GradioImageSpaceSpec {
    id: 'flux' | 'flux-realism' | 'turbo'
    baseUrl: string
    label: string
    buildData: (prompt: string) => unknown[]
}

const ZERO_WATERMARK_GRADIO_SPACES: GradioImageSpaceSpec[] = [
    {
        id: 'flux',
        baseUrl: 'https://black-forest-labs-flux-1-schnell.hf.space',
        label: 'FLUX.1 Schnell (Zero Watermark)',
        buildData: (prompt: string) => [prompt.slice(0, 650), 0, true, 1024, 768, 4],
    },
    {
        id: 'flux-realism',
        baseUrl: 'https://multimodalart-flux-1-merged.hf.space',
        label: 'FLUX.1 Studio Merged (Zero Watermark)',
        buildData: (prompt: string) => [prompt.slice(0, 650), 0, true, 1024, 768, 3.5, 8],
    },
    {
        id: 'turbo',
        baseUrl: 'https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space',
        label: 'SD 3.5 Large Turbo (Zero Watermark)',
        buildData: (prompt: string) => [
            prompt.slice(0, 650),
            'watermark, logo, text, words, letters, signature, stamp, low quality, blurry',
            0,
            true,
            1024,
            768,
            0,
            4,
        ],
    },
]

async function callSingleGradioSpace(
    space: GradioImageSpaceSpec,
    prompt: string
): Promise<RawGeneratedBuffer | null> {
    try {
        const callRes = await fetch(`${space.baseUrl}/gradio_api/call/infer`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ data: space.buildData(prompt) }),
            signal: AbortSignal.timeout(10000),
        })
        if (!callRes.ok) return null
        const callJson = await callRes.json().catch(() => null)
        const eventId = callJson?.event_id
        if (!eventId || typeof eventId !== 'string') return null

        const sseRes = await fetch(`${space.baseUrl}/gradio_api/call/infer/${eventId}`, {
            headers: { Accept: 'text/event-stream' },
            signal: AbortSignal.timeout(28000),
        })
        if (!sseRes.ok) return null
        const sseText = await sseRes.text()

        // Parse Gradio SSE stream lines cleanly for `event: complete` followed by `data: [...]`
        const lines = sseText.split(/\r?\n/)
        let sawComplete = false
        let dataJsonLine = ''
        for (const line of lines) {
            const trimmed = line.trim()
            if (trimmed.startsWith('event:') && trimmed.includes('complete')) {
                sawComplete = true
                continue
            }
            if (sawComplete && trimmed.startsWith('data:')) {
                dataJsonLine = trimmed.slice(5).trim()
                break
            }
        }

        if (!dataJsonLine) return null
        const parsedArr = JSON.parse(dataJsonLine)
        const fileObj = Array.isArray(parsedArr) ? parsedArr[0] : null
        if (!fileObj) return null

        const imgUrl: string | null =
            typeof fileObj.url === 'string' && fileObj.url.startsWith('http')
                ? fileObj.url
                : typeof fileObj.path === 'string' && fileObj.path
                  ? `${space.baseUrl}/gradio_api/file=${fileObj.path}`
                  : null

        if (!imgUrl) return null

        const imgRes = await fetch(imgUrl, {
            headers: { Accept: 'image/webp,image/png,image/jpeg,image/*' },
            signal: AbortSignal.timeout(14000),
        })
        if (!imgRes.ok) return null

        const arr = await imgRes.arrayBuffer()
        const buf = Buffer.from(arr)
        if (buf.length > 4096) {
            return {
                buffer: buf,
                provider: space.label,
            }
        }
    } catch {
        // Try next space in pool
    }
    return null
}

/**
 * Generates a 1024x768 (4:3) photorealistic image with ZERO watermarks
 * using official FLUX.1 Schnell, FLUX.1 Merged Studio, or SD 3.5 Large Turbo spaces,
 * failing over automatically across engines if one GPU queue is busy.
 */
async function tryZeroWatermarkKeylessGeneration(
    prompt: string,
    preferredVariant: 'flux' | 'flux-realism' | 'turbo' = 'flux'
): Promise<RawGeneratedBuffer | null> {
    const primary = ZERO_WATERMARK_GRADIO_SPACES.find(s => s.id === preferredVariant)
    const fallbacks = ZERO_WATERMARK_GRADIO_SPACES.filter(s => s.id !== preferredVariant)
    const orderedSpaces = primary ? [primary, ...fallbacks] : ZERO_WATERMARK_GRADIO_SPACES

    for (const space of orderedSpaces) {
        const res = await callSingleGradioSpace(space, prompt)
        if (res) return res
    }

    // Last-resort emergency fallback: request taller 1024x848 frame and instruct Cloudinary
    // to crop only the top 1024x768 region (`gravity: 'north'`), physically slicing off
    // the bottom 80px strip so no external watermark can EVER remain in the stored image.
    try {
        const seed = Math.floor(100000 + Math.random() * 899999)
        const encoded = encodeURIComponent(prompt.slice(0, 520))
        const emergencyUrl = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=848&seed=${seed}&nologo=true&model=flux`
        const res = await fetch(emergencyUrl, {
            headers: {
                Accept: 'image/jpeg,image/png,image/webp,image/*',
                'User-Agent': 'MyAdsIndia-Studio/2.1',
            },
            signal: AbortSignal.timeout(22000),
        })
        if (res.ok && (res.headers.get('content-type') || '').toLowerCase().startsWith('image/')) {
            const buf = Buffer.from(await res.arrayBuffer())
            if (buf.length > 4096) {
                return {
                    buffer: buf,
                    provider: 'Flux AI Vision (Cropped Clean)',
                    cropTopTo768: true,
                }
            }
        }
    } catch {
        // Ignore
    }

    return null
}

async function uploadBufferToCloudinaryOrDataUri(
    buffer: Buffer,
    folder: string,
    publicId: string,
    cropTopTo768 = false
): Promise<string> {
    const { client, error } = getCloudinaryClient()
    if (!client || error) {
        return `data:image/webp;base64,${buffer.toString('base64')}`
    }

    const uploadOpts: Record<string, unknown> = {
        resource_type: 'image',
        folder,
        public_id: publicId,
    }
    if (cropTopTo768) {
        // Physically trims any bottom banner/watermark before storing on Cloudinary CDN
        uploadOpts.transformation = [
            { width: 1024, height: 768, crop: 'crop', gravity: 'north' },
        ]
    }

    return await new Promise<string>((resolve, reject) => {
        const stream = client.uploader.upload_stream(uploadOpts, (err, result) => {
            if (err || !result?.secure_url) {
                return reject(
                    new Error(err?.message || 'Failed to upload generated AI image to Cloudinary')
                )
            }
            resolve(result.secure_url)
        })
        stream.on('error', streamErr => reject(streamErr))
        stream.end(buffer)
    })
}

async function runModelSelection(
    prompt: string,
    selectedModel?: AiImageModelId
): Promise<RawGeneratedBuffer> {
    const model = (selectedModel || 'auto').trim()
    const aiConfig = await getAiModerationConfig()

    const geminiKeys = Array.from(
        new Set([
            ...aiConfig.slots
                .filter(s => s.enabled && s.provider === 'gemini' && isGeminiOrVertexKey(s.apiKey))
                .map(s => s.apiKey.trim()),
            ...(process.env.GEMINI_API_KEY && isGeminiOrVertexKey(process.env.GEMINI_API_KEY)
                ? [process.env.GEMINI_API_KEY.trim()]
                : []),
        ])
    )

    const openAiKeys = Array.from(
        new Set([
            ...aiConfig.slots
                .filter(s => s.enabled && s.provider === 'openai' && s.apiKey?.trim().startsWith('sk-'))
                .map(s => s.apiKey.trim()),
            ...(process.env.OPENAI_API_KEY?.trim().startsWith('sk-')
                ? [process.env.OPENAI_API_KEY.trim()]
                : []),
        ])
    )

    // 1. Explicit Zero-Watermark Keyless Models (FLUX.1 Schnell / FLUX.1 Studio Merged / SD 3.5 Large Turbo)
    if (model === 'flux' || model === 'flux-realism' || model === 'turbo') {
        const res = await tryZeroWatermarkKeylessGeneration(prompt, model)
        if (!res) {
            throw new Error(
                `The ${model} GPU queue is currently busy. Please click Generate again in a few seconds.`
            )
        }
        return res
    }

    // 2. Explicit Google Gemini Native Image (supports AIza & Vertex AQ. keys + dynamic model discovery)
    if (model === 'gemini-2.0-flash-exp-image-generation' || model === 'gemini-image') {
        if (geminiKeys.length === 0) {
            throw new Error(
                'No active Google Gemini API key (AIza... or AQ....) is configured in AI Settings. Add/enable a Gemini key, or select FLUX.1 Schnell / Auto.'
            )
        }
        let detail = ''
        for (const key of geminiKeys) {
            const { result, lastError } = await tryGeminiFlashImageOnly(key, prompt)
            if (result) return result
            if (lastError) detail = lastError
        }
        throw new Error(
            detail
                ? `Google Gemini Image API reported: ${detail}. (Tip: Select "FLUX.1 Schnell" or "Auto" for free zero-watermark generation.)`
                : 'Image generation is not enabled on the current Gemini key tier/region. Select "FLUX.1 Schnell" or "Auto" for zero-watermark generation.'
        )
    }

    // 3. Explicit Google Imagen (Imagen 4 / Imagen 3)
    if (model === 'imagen-3.0-generate-002' || model === 'imagen') {
        if (geminiKeys.length === 0) {
            throw new Error(
                'No active Google Gemini/Vertex API key is configured for Imagen. Add/enable a Gemini key, or select FLUX.1 Schnell / Auto.'
            )
        }
        let detail = ''
        for (const key of geminiKeys) {
            const { result, lastError } = await tryImagenOnly(key, prompt)
            if (result) return result
            if (lastError) detail = lastError
        }
        throw new Error(
            detail
                ? `Google Imagen API reported: ${detail}. (Tip: Select "FLUX.1 Schnell" or "Auto" for free zero-watermark generation.)`
                : 'Google Imagen requires a billed Google Cloud / AI Studio tier. Select "FLUX.1 Schnell" or "Auto" for zero-watermark generation.'
        )
    }

    // 4. Explicit OpenAI DALL-E 3 / GPT-Image-1
    if (model === 'dall-e-3') {
        if (openAiKeys.length === 0) {
            throw new Error(
                'No active OpenAI API key (sk-...) is configured in AI Settings. Add/enable an OpenAI key, or select FLUX.1 Schnell / Auto.'
            )
        }
        let detail = ''
        for (const key of openAiKeys) {
            const { result, lastError } = await tryOpenAiImageGeneration(key, prompt)
            if (result) return result
            if (lastError) detail = lastError
        }
        throw new Error(
            detail
                ? `OpenAI Image API reported: ${detail}`
                : 'OpenAI DALL-E 3 / GPT-Image-1 failed or exceeded quota. Try FLUX.1 Schnell or Auto.'
        )
    }

    // 5. Default 'auto' smart failover: Gemini/Vertex -> OpenAI -> Zero-Watermark FLUX.1 Schnell / SD 3.5 Pool
    for (const key of geminiKeys) {
        const res = await tryGeminiOrImagenAuto(key, prompt)
        if (res) return res
    }
    for (const key of openAiKeys) {
        const { result } = await tryOpenAiImageGeneration(key, prompt)
        if (result) return result
    }
    const zeroWatermarkRes = await tryZeroWatermarkKeylessGeneration(prompt, 'flux')
    if (zeroWatermarkRes) return zeroWatermarkRes

    throw new Error(
        'AI image generation timed out across providers. Please try clicking Generate again in a moment.'
    )
}

/**
 * Generates a category-specific professional image in the Admin Image Studio
 * using the Admin's chosen AI model and optional custom instructions,
 * storing it in the Category Image Library folder (`cat_lib_ai_*`) with zero watermarks.
 */
export async function generateAdminCustomAiImage(
    input: AdminCustomAiImageInput
): Promise<AiAdImageResult> {
    const prompt = await craftScenePromptWithLlm({
        category: input.category,
        title: input.title,
        additionalInstructions: input.additionalInstructions,
    })

    const generated = await runModelSelection(prompt, input.selectedModel)
    const rand = Math.random().toString(36).slice(2, 7)
    const folder = input.folder || 'myadsindia_category_library'
    const prefix = input.publicIdPrefix || 'cat_lib_ai'
    const publicId = `${prefix}_${Date.now()}_${rand}`

    const uploadedUrl = await uploadBufferToCloudinaryOrDataUri(
        generated.buffer,
        folder,
        publicId,
        Boolean(generated.cropTopTo768)
    )

    return {
        url: uploadedUrl,
        providerUsed: generated.provider,
        promptUsed: prompt,
    }
}

/**
 * Generates a realistic, category-appropriate listing image for a specific user Ad
 * (supports optional Admin-selected AI model and optional custom instructions) with zero watermarks.
 */
export async function generateAndUploadAiAdImage(input: AiAdImageInput): Promise<AiAdImageResult> {
    const prompt = await craftScenePromptWithLlm({
        title: input.title,
        category: input.category,
        description: input.description,
        additionalInstructions: input.additionalInstructions,
    })

    const generated = await runModelSelection(prompt, input.selectedModel)
    const rand = Math.random().toString(36).slice(2, 6)
    const folder = input.saveAsCategoryLibraryAsset
        ? 'myadsindia_category_library'
        : 'myadsindia_uploads'
    const publicId = input.saveAsCategoryLibraryAsset
        ? `cat_lib_ad_${input.adId}_${Date.now()}_${rand}`
        : `ai_ad_${input.adId}_${Date.now()}_${rand}`

    const uploadedUrl = await uploadBufferToCloudinaryOrDataUri(
        generated.buffer,
        folder,
        publicId,
        Boolean(generated.cropTopTo768)
    )

    return {
        url: uploadedUrl,
        providerUsed: generated.provider,
        promptUsed: prompt,
    }
}
