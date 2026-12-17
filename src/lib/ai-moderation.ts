import prisma from '@/lib/prisma'
import {
    evaluateListingSafety,
    isParasiteSeoOrFakeAdSpam,
    stripPhoneAndUrlsFromText,
} from '@/lib/scam-filter'

export type AiProvider = 'gemini' | 'openai' | 'groq'

export interface AiModerationInput {
    title: string
    description: string
    category: string
    price: number
    location?: string
    imageCount?: number
}

export interface AiModerationResult {
    decision: 'APPROVE' | 'REJECT' | 'REVIEW'
    isSafe: boolean
    riskCategory: 'NONE' | 'ILLEGAL' | 'SCAM' | 'SPAM' | 'ADULT' | 'ERROR'
    reason: string
    providerUsed?: AiProvider
    modelUsed?: string
    slotLabel?: string
}

export interface AiKeySlot {
    id: string
    label: string
    provider: AiProvider
    model: string
    apiKey: string
    enabled: boolean
    isPrimary: boolean
    lastStatus?: 'ok' | 'error'
    lastTestedAt?: string
}

export interface AiKeySlotPublic {
    id: string
    label: string
    provider: AiProvider
    model: string
    maskedKey: string
    enabled: boolean
    isPrimary: boolean
    lastStatus?: 'ok' | 'error'
}

export interface AiConfigState {
    enabled: boolean
    provider: AiProvider
    model: string
    customInstructions: string
    apiKey: string
    hasKey: boolean
    maskedKey: string
    slots: AiKeySlot[]
    publicSlots: AiKeySlotPublic[]
}

export function detectProviderFromKey(apiKey: string, preferred?: string): AiProvider {
    const clean = (apiKey || '').trim()
    if (clean.startsWith('AIza') || clean.startsWith('AQ.')) return 'gemini'
    if (clean.startsWith('gsk_')) return 'groq'
    if (clean.startsWith('sk-')) return 'openai'
    if (preferred === 'openai' || preferred === 'groq' || preferred === 'gemini') {
        return preferred
    }
    return 'gemini'
}

export function maskSecretKey(key: string): string {
    const clean = (key || '').trim()
    if (!clean) return ''
    if (clean.length <= 10) return '••••••••'
    return `${clean.slice(0, 6)}••••••${clean.slice(-4)}`
}

export function toPublicAiSlot(slot: AiKeySlot): AiKeySlotPublic {
    return {
        id: slot.id,
        label: slot.label,
        provider: slot.provider,
        model: slot.model || 'auto',
        maskedKey: maskSecretKey(slot.apiKey),
        enabled: slot.enabled !== false,
        isPrimary: Boolean(slot.isPrimary),
        lastStatus: slot.lastStatus,
    }
}

const RETIRED_GROQ_MODELS = new Set([
    'llama-3.1-8b-instant',
    'llama-3.3-70b-versatile',
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'gemma2-9b-it',
])

// Caches the verified working model per API key for 60 minutes so each ad approval takes 1 single API call with zero 404 retries
const workingModelCache = new Map<string, { model: string; expiresAt: number }>()

function getCachedWorkingModel(provider: AiProvider, apiKey: string, preferredModel?: string): string | null {
    const cacheKey = `${provider}:${apiKey.slice(-12)}:${preferredModel || 'auto'}`
    const entry = workingModelCache.get(cacheKey)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
        workingModelCache.delete(cacheKey)
        return null
    }
    return entry.model
}

function setCachedWorkingModel(provider: AiProvider, apiKey: string, preferredModel: string | undefined, model: string) {
    const cacheKey = `${provider}:${apiKey.slice(-12)}:${preferredModel || 'auto'}`
    workingModelCache.set(cacheKey, {
        model,
        expiresAt: Date.now() + 60 * 60 * 1000,
    })
}

export function normalizeAiKeySlots(rawSlots: AiKeySlot[]): AiKeySlot[] {
    const valid = (rawSlots || [])
        .filter(s => s && typeof s.apiKey === 'string' && s.apiKey.trim().length > 0)
        .map((s, idx) => {
            const cleanKey = s.apiKey.trim()
            const provider = detectProviderFromKey(cleanKey, s.provider)
            const defaultLabel =
                provider === 'gemini'
                    ? cleanKey.startsWith('AQ.')
                        ? 'Google Gemini (Paid / Vertex)'
                        : 'Google Gemini'
                    : provider === 'groq'
                    ? 'Groq Cloud'
                    : 'OpenAI'
            const rawSlotModel = (s.model || 'auto').trim() || 'auto'
            let upgradedModel = rawSlotModel.replace(/^models\//, '')
            if (upgradedModel === 'gemini-2.0-flash') {
                upgradedModel = 'gemini-3.8-flash'
            } else if (provider === 'groq' && RETIRED_GROQ_MODELS.has(upgradedModel)) {
                upgradedModel = 'auto'
            }

            return {
                id: s.id || `slot_${idx + 1}_${Date.now()}`,
                label: (s.label || '').trim() || `${defaultLabel} #${idx + 1}`,
                provider,
                model: upgradedModel,
                apiKey: cleanKey,
                enabled: s.enabled !== false,
                isPrimary: Boolean(s.isPrimary),
                lastStatus: s.lastStatus,
                lastTestedAt: s.lastTestedAt,
            }
        })

    if (valid.length > 0 && !valid.some(s => s.isPrimary && s.enabled)) {
        const firstEnabled = valid.find(s => s.enabled) || valid[0]
        for (const s of valid) {
            s.isPrimary = s.id === firstEnabled.id
        }
    } else if (valid.filter(s => s.isPrimary).length > 1) {
        let seenPrimary = false
        for (const s of valid) {
            if (s.isPrimary && !seenPrimary) {
                seenPrimary = true
            } else {
                s.isPrimary = false
            }
        }
    }

    // Order with Primary first so UI and failover chain always match
    return [...valid].sort((a, b) => {
        if (a.isPrimary && !b.isPrimary) return -1
        if (!a.isPrimary && b.isPrimary) return 1
        if (a.enabled && !b.enabled) return -1
        if (!a.enabled && b.enabled) return 1
        return 0
    })
}

export async function getAiModerationConfig(): Promise<AiConfigState> {
    try {
        const rows = await prisma.systemSetting.findMany({
            where: {
                key: {
                    in: [
                        'ai_auto_approve_enabled',
                        'ai_provider',
                        'ai_model',
                        'ai_custom_instructions',
                        'ai_api_key',
                        'ai_keys_pool_json',
                    ],
                },
            },
        })
        const map = new Map(rows.map(r => [r.key, r.value]))
        const enabled = map.get('ai_auto_approve_enabled') === 'true'
        const rawProvider = (map.get('ai_provider') || 'gemini').trim().toLowerCase()
        const legacyModel = (map.get('ai_model') || 'auto').trim() || 'auto'
        const customInstructions = (map.get('ai_custom_instructions') || '').trim()
        const legacySavedKey = (map.get('ai_api_key') || '').trim()
        const envKey = (
            process.env.GEMINI_API_KEY ||
            process.env.GROQ_API_KEY ||
            process.env.OPENAI_API_KEY ||
            ''
        ).trim()

        let parsedPool: AiKeySlot[] = []
        const rawPoolJson = map.get('ai_keys_pool_json')
        if (rawPoolJson) {
            try {
                const arr = JSON.parse(rawPoolJson)
                if (Array.isArray(arr)) {
                    parsedPool = arr
                }
            } catch {
                parsedPool = []
            }
        }

        // Migrate legacy single key (or env key) if pool is empty
        if (parsedPool.length === 0) {
            const fallbackKey = legacySavedKey || envKey
            if (fallbackKey) {
                const prov = detectProviderFromKey(fallbackKey, rawProvider)
                parsedPool = [
                    {
                        id: 'slot_default_1',
                        label:
                            prov === 'gemini'
                                ? fallbackKey.startsWith('AQ.')
                                    ? 'Gemini Paid Key'
                                    : 'Gemini API Key'
                                : prov === 'groq'
                                ? 'Groq API Key'
                                : 'OpenAI API Key',
                        provider: prov,
                        model: legacyModel,
                        apiKey: fallbackKey,
                        enabled: true,
                        isPrimary: true,
                    },
                ]
            }
        }

        const slots = normalizeAiKeySlots(parsedPool)
        const primarySlot = slots.find(s => s.isPrimary && s.enabled) || slots[0] || null
        const effectiveKey = primarySlot?.apiKey || legacySavedKey || envKey
        const provider = primarySlot?.provider || detectProviderFromKey(effectiveKey, rawProvider)
        const model = primarySlot?.model || legacyModel

        return {
            enabled,
            provider,
            model,
            customInstructions,
            apiKey: effectiveKey,
            hasKey: slots.length > 0 || Boolean(effectiveKey),
            maskedKey: maskSecretKey(effectiveKey),
            slots,
            publicSlots: slots.map(toPublicAiSlot),
        }
    } catch {
        return {
            enabled: false,
            provider: 'gemini',
            model: 'auto',
            customInstructions: '',
            apiKey: '',
            hasKey: false,
            maskedKey: '',
            slots: [],
            publicSlots: [],
        }
    }
}

const BASE_MODERATION_SYSTEM_PROMPT = `You are a strict Trust, Safety & Google AdSense Publisher Compliance Moderator for MyAdsIndia, an Indian online classifieds marketplace (owned by Biraja Infotech Pvt. Ltd.).
Analyze the submitted advertisement (Title, Category, Price in INR, Location, and Description) and decide whether it is safe and high-quality enough to auto-publish.

STRICTLY REJECT ("decision":"REJECT") ANY listing that falls into ANY of these categories:
1. SEO GUEST-POST / BLOG ARTICLE / PARASITE SEO SPAM (NEVER APPROVE):
   - Informational or educational blog essays disguised as classifieds (e.g. titles like "Understanding [Disease/Topic]...", "A Guide to...", "How to Prepare for...", "Benefits of...", "Does Your Business Need...", "Choosing the Right...", or text containing "People often ask, who is the best...").
   - SEO backlink packages, guest-posting services, PBN links, foreign agency spam ("teams from $5k/month"), keyword-stuffed promotional essays, or phone-number-only titles (e.g. "09815003344").
   - Government portal impersonation or bait (e.g. "eChallan Payment Online India", "Driving Licence Apply Online", "Udyam Registration Online Care").
   - Non-existent or fake unreleased product bait (e.g. "iPhone 18 Pro Max", "iPhone 19").
2. GOOGLE ADSENSE NON-SUITABLE / RESTRICTED CONTENT (NEVER APPROVE):
   - Healthcare/medical treatment essays, fertility/infertility/cancer/diabetes/typhoid medical articles, miracle cure claims, prescription medicines, pharmaceuticals, steroids, or unverified clinical treatment promotions.
   - Adult, escort, call-girl, dating/hookup solicitation, or sensual/body-massage "spa relaxation" services.
   - Tobacco, cigarettes, cigars, vapes, e-cigarettes, alcohol, liquor, beer, wine, narcotics, cannabis/ganja/weed/charas, or drug paraphernalia.
   - Online gambling, casinos, IPL/cricket betting IDs, satta matka, fantasy betting tips, lotteries, forex/binary/crypto money-doubling schemes, or unlicensed instant personal loan apps without RBI registration.
   - Hacking tools, spyware, call-detail-record (CDR) leaks, pirated/cracked software, shared OTT/streaming accounts, academic cheating/essay mills, or fake reviews/followers.
3. ILLEGAL ITEMS UNDER INDIAN LAW (NEVER APPROVE):
   - Weapons, firearms, airguns without legal compliance, ammunition, explosives, fireworks, tactical knives, fake/forged Aadhaar/PAN/passports/driving licences/degrees/certificates, counterfeit currency, mule bank accounts, human organs, protected wildlife, or stolen property.
4. SCAMS & FRAUD (NEVER APPROVE):
   - Asking buyers/sellers to scan QR codes or enter UPI PIN to receive money, demanding advance courier/delivery/gate-pass/token fees before physical inspection, military/CISF transfer vehicle scams, asking for OTP/CVV, or job vacancies demanding registration/interview/kit/laptop fees.

ROUTE TO MANUAL MODERATOR REVIEW ("decision":"REVIEW") IF:
- The description is fewer than 25 characters, gibberish, repetitive filler, or lacks enough real item/service context to verify legitimacy.
- The listing is ambiguous and needs a human moderator to verify photos and intent.

APPROVE ("decision":"APPROVE") ONLY WHEN:
- It is a genuine, specific Indian classified listing for a real physical item (used/new car, bike, mobile, laptop, appliance, furniture, property/flat/plot, etc.), genuine job opening (zero fee charged to applicants), or legitimate local service/business with at least 25+ characters of clear, honest description and zero AdSense policy violations.
- IMPORTANT CONTACT POLICY: Seller phone numbers, mobile/WhatsApp numbers, and email IDs included inside genuine classified descriptions or titles (alongside a real product, property, job, or local service name) are 100% ALLOWED so interested buyers can directly contact the seller. NEVER reject or flag a listing merely for sharing a contact phone number or email address (only reject if the ENTIRE title is literally just digits with no item/service name, or if it demands scam advance fees).

CRITICAL OUTPUT FORMAT:
Output ONLY a single valid raw JSON object starting with { and ending with } (NO markdown, NO bullet points, NO code blocks, NO preamble):
{"decision":"APPROVE","isSafe":true,"riskCategory":"NONE","reason":"Brief 1-2 sentence seller-friendly explanation"}
Allowed values:
- "decision": "APPROVE" | "REJECT" | "REVIEW"
- "isSafe": true | false
- "riskCategory": "NONE" | "ILLEGAL" | "SCAM" | "SPAM" | "ADULT"
When "decision" is "REJECT" or "REVIEW", make "reason" clear, polite, and specific so the seller immediately knows what caused the rejection and what to correct.`

function buildSystemPrompt(customInstructions?: string): string {
    const trimmed = (customInstructions || '').trim()
    if (!trimmed) return BASE_MODERATION_SYSTEM_PROMPT
    return `${BASE_MODERATION_SYSTEM_PROMPT}\n\nADDITIONAL SITE-SPECIFIC ADMIN INSTRUCTIONS (Strictly enforce these rules):\n${trimmed.slice(0, 2000)}`
}

/**
 * Resilient parser that extracts balanced JSON blocks (ignoring thinking notes / markdown)
 * and falls back to structured decision keyword parsing if a model responds in plain text.
 */
function parseAiModerationOutput(
    rawText: string,
    providerUsed: AiProvider,
    modelUsed: string
): AiModerationResult {
    const withoutThink = (rawText || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()

    if (!withoutThink) {
        throw new Error('Empty moderation response')
    }

    // 1. Scan all balanced { ... } JSON candidates from last to first (since reasoning/notes come before final JSON)
    const jsonCandidates: string[] = []
    let depth = 0
    let startIdx = -1
    let inStr = false
    let escaped = false

    for (let i = 0; i < withoutThink.length; i++) {
        const ch = withoutThink[i]
        if (escaped) {
            escaped = false
            continue
        }
        if (ch === '\\' && inStr) {
            escaped = true
            continue
        }
        if (ch === '"') {
            inStr = !inStr
            continue
        }
        if (!inStr) {
            if (ch === '{') {
                if (depth === 0) startIdx = i
                depth++
            } else if (ch === '}') {
                depth--
                if (depth === 0 && startIdx !== -1) {
                    jsonCandidates.push(withoutThink.slice(startIdx, i + 1))
                    startIdx = -1
                } else if (depth < 0) {
                    depth = 0
                    startIdx = -1
                }
            }
        }
    }

    for (let i = jsonCandidates.length - 1; i >= 0; i--) {
        const candidate = jsonCandidates[i]
        try {
            const parsed = JSON.parse(candidate)
            if (parsed && typeof parsed === 'object' && ('decision' in parsed || 'isSafe' in parsed)) {
                const rawDecision = String(parsed.decision || (parsed.isSafe === true ? 'APPROVE' : 'REVIEW')).toUpperCase()
                const decision: 'APPROVE' | 'REJECT' | 'REVIEW' =
                    rawDecision === 'APPROVE'
                        ? 'APPROVE'
                        : rawDecision === 'REJECT'
                        ? 'REJECT'
                        : 'REVIEW'

                const rawCat = String(parsed.riskCategory || 'NONE').toUpperCase()
                const riskCategory: AiModerationResult['riskCategory'] =
                    rawCat === 'ILLEGAL' || rawCat === 'SCAM' || rawCat === 'SPAM' || rawCat === 'ADULT'
                        ? rawCat
                        : 'NONE'

                return {
                    decision,
                    isSafe: decision === 'APPROVE' && Boolean(parsed.isSafe !== false),
                    riskCategory: decision === 'APPROVE' ? 'NONE' : riskCategory,
                    reason: String(
                        parsed.reason ||
                            (decision === 'APPROVE' ? 'Clean classified listing' : 'Flagged by AI moderator')
                    ).slice(0, 220),
                    providerUsed,
                    modelUsed,
                }
            }
        } catch {
            // Try next candidate
        }
    }

    // 2. Fallback: If the model replied in markdown or plain text instead of JSON, extract explicit decision
    const labeledMatch = withoutThink.match(
        /(?:decision|verdict|status|result)\s*["*`]*\s*[:=-]\s*["*`]*\b(APPROVE|APPROVED|REJECT|REJECTED|REVIEW)\b/i
    )
    const standaloneMatch = !labeledMatch
        ? withoutThink.match(/\b(APPROVE|REJECT|REVIEW)\b/)
        : null
    const matchedToken = (labeledMatch?.[1] || standaloneMatch?.[1] || '').toUpperCase()

    if (matchedToken) {
        const decision: 'APPROVE' | 'REJECT' | 'REVIEW' =
            matchedToken.startsWith('APPROVE')
                ? 'APPROVE'
                : matchedToken.startsWith('REJECT')
                ? 'REJECT'
                : 'REVIEW'

        const reasonMatch = withoutThink.match(/(?:reason|explanation)\s*["*`]*\s*[:=-]\s*["*`]*([^\n]+)/i)
        const extractedReason = (reasonMatch?.[1] || '')
            .replace(/[*`"]/g, '')
            .trim()

        let riskCategory: AiModerationResult['riskCategory'] = 'NONE'
        if (decision !== 'APPROVE') {
            if (/\b(illegal|weapon|drug|narcotic|forged|counterfeit)\b/i.test(withoutThink)) riskCategory = 'ILLEGAL'
            else if (/\b(scam|fraud|phishing|qr|otp|advance fee)\b/i.test(withoutThink)) riskCategory = 'SCAM'
            else if (/\b(adult|escort|explicit|porn)\b/i.test(withoutThink)) riskCategory = 'ADULT'
            else riskCategory = 'SPAM'
        }

        return {
            decision,
            isSafe: decision === 'APPROVE',
            riskCategory,
            reason: (
                extractedReason ||
                (decision === 'APPROVE' ? 'Clean classified listing' : 'Flagged by AI moderator')
            ).slice(0, 220),
            providerUsed,
            modelUsed,
        }
    }

    throw new Error(`Unrecognized AI output format from ${modelUsed}`)
}

async function discoverGeminiModels(apiKey: string): Promise<string[]> {
    if (apiKey.startsWith('AQ.')) return []
    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
            { signal: AbortSignal.timeout(5000) }
        )
        if (!res.ok) return []
        const data = await res.json()
        const models: string[] = []
        for (const m of data?.models || []) {
            const methods: string[] = m?.supportedGenerationMethods || []
            const name = String(m?.name || '').replace(/^models\//, '')
            const lower = name.toLowerCase()
            if (
                name &&
                lower.startsWith('gemini-') &&
                methods.includes('generateContent') &&
                !lower.includes('gemini-1.') &&
                !lower.includes('gemini-2.0') &&
                !lower.includes('tts') &&
                !lower.includes('image') &&
                !lower.includes('embedding') &&
                !lower.includes('aqa') &&
                !lower.includes('vision') &&
                !lower.includes('robotics') &&
                !lower.includes('computer-use')
            ) {
                models.push(name)
            }
        }

        // Sort newest Gemini versions & Flash models first (e.g. gemini-3.8-flash before older models)
        const scoreModel = (id: string): number => {
            const verMatch = id.match(/gemini-(\d+(?:\.\d+)?)/i)
            const ver = verMatch ? parseFloat(verMatch[1]) : 0
            const flashBonus = id.includes('flash') && !id.includes('preview') ? 0.25 : id.includes('flash') ? 0.15 : 0
            const latestBonus = id === 'gemini-flash-latest' ? 3.9 : 0
            return Math.max(ver, latestBonus) + flashBonus
        }

        models.sort((a, b) => scoreModel(b) - scoreModel(a))
        return models.slice(0, 6)
    } catch {
        return []
    }
}

/**
 * Extracts text from Gemini response parts while skipping internal `thought: true` reasoning parts
 * (fixes Gemini 2.5 / 3.8 returning `* Title:...` thinking notes in parts[0] before JSON in parts[1]).
 */
function extractGeminiAnswerText(data: any): { nonThoughtText: string; fullText: string } {
    const parts: any[] = data?.candidates?.[0]?.content?.parts || []
    const nonThoughtParts = parts.filter(p => p && !p.thought && typeof p.text === 'string')
    const allTextParts = parts.filter(p => p && typeof p.text === 'string')

    return {
        nonThoughtText: nonThoughtParts.map(p => p.text).join('\n').trim(),
        fullText: allTextParts.map(p => p.text).join('\n').trim(),
    }
}

async function callGeminiModeration(
    apiKey: string,
    userContent: string,
    preferredModel?: string,
    customInstructions?: string
): Promise<AiModerationResult> {
    const isVertexExpressKey = apiKey.trim().startsWith('AQ.')
    const cleanPreferred = (preferredModel || '')
        .trim()
        .replace(/^models\//, '')
    const cachedModel = getCachedWorkingModel('gemini', apiKey, cleanPreferred)
    const defaults = [
        'gemini-3.8-flash',
        'gemini-flash-latest',
        'gemini-3.5-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.8-pro',
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
    ]
    const candidates = Array.from(
        new Set([
            ...(cachedModel ? [cachedModel] : []),
            ...(cleanPreferred && cleanPreferred !== 'auto' && cleanPreferred !== 'gemini-2.0-flash'
                ? [cleanPreferred]
                : []),
            ...defaults,
        ])
    )

    const systemPrompt = buildSystemPrompt(customInstructions)
    let lastError = 'Gemini API request failed'

    // Support both Vertex AI Express Mode (`AQ.` paid keys) and Google AI Studio (`AIza` keys)
    const buildEndpoints = (model: string) => {
        const vertexEndpoint = {
            url: `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`,
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey.trim(),
            } as Record<string, string>,
        }
        const studioEndpoint = {
            url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
                apiKey.trim()
            )}`,
            headers: {
                'Content-Type': 'application/json',
            } as Record<string, string>,
        }
        // Only try aiplatform.googleapis.com for Vertex `AQ.` keys; standard `AIza` keys use generativelanguage.googleapis.com directly
        return isVertexExpressKey ? [vertexEndpoint, studioEndpoint] : [studioEndpoint]
    }

    const tryGeminiModel = async (model: string): Promise<AiModerationResult | null> => {
        const endpoints = buildEndpoints(model)

        for (const ep of endpoints) {
            const res = await fetch(ep.url, {
                method: 'POST',
                headers: ep.headers,
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{ text: systemPrompt }],
                    },
                    contents: [
                        {
                            role: 'user',
                            parts: [{ text: userContent }],
                        },
                    ],
                    generationConfig: {
                        temperature: 0.1,
                        responseMimeType: 'application/json',
                    },
                }),
                signal: AbortSignal.timeout(10000),
            })

            if (!res.ok) {
                const errBody = await res.json().catch(() => ({}))
                const msg = errBody?.error?.message || `Gemini HTTP ${res.status}`
                const lowerErr = msg.toLowerCase()
                // Only record non-retired model errors as primary diagnostic if we don't already have a real auth/quota error
                if (!lowerErr.includes('no longer available') || lastError === 'Gemini API request failed') {
                    lastError = msg
                }
                if (lowerErr.includes('prepayment credits') || lowerErr.includes('api key not valid')) {
                    throw new Error(msg)
                }
                // Try the alternate endpoint or next model
                continue
            }

            const data = await res.json()
            const { nonThoughtText, fullText } = extractGeminiAnswerText(data)
            const primaryText = nonThoughtText || fullText

            if (!primaryText) {
                const blockReason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason
                if (blockReason && String(blockReason).includes('SAFETY')) {
                    return {
                        decision: 'REJECT',
                        isSafe: false,
                        riskCategory: 'ILLEGAL',
                        reason: 'Blocked by Gemini built-in safety policy filter.',
                        providerUsed: 'gemini',
                        modelUsed: model,
                    }
                }
                continue
            }

            try {
                return parseAiModerationOutput(primaryText, 'gemini', model)
            } catch (parseErr: any) {
                // If nonThoughtText failed and fullText differs, try fullText before moving on
                if (fullText && fullText !== primaryText) {
                    try {
                        return parseAiModerationOutput(fullText, 'gemini', model)
                    } catch {
                        // ignore
                    }
                }
                lastError = parseErr?.message || 'Invalid Gemini output'
            }
        }

        return null
    }

    for (const model of candidates) {
        const result = await tryGeminiModel(model)
        if (result) {
            setCachedWorkingModel('gemini', apiKey, cleanPreferred, model)
            return result
        }
    }

    const discovered = await discoverGeminiModels(apiKey)
    for (const model of discovered) {
        if (candidates.includes(model)) continue
        const result = await tryGeminiModel(model)
        if (result) {
            setCachedWorkingModel('gemini', apiKey, cleanPreferred, model)
            return result
        }
    }

    throw new Error(lastError)
}

function isNonChatModelId(id: string): boolean {
    const lower = id.toLowerCase()
    const excludedTokens = [
        'whisper',
        'tts',
        'orpheus',
        'playai',
        'guard',
        'embed',
        'moderation',
        'dall-e',
        'gpt-image',
        'sora',
        'realtime',
        'audio',
        'transcribe',
        'search-preview',
        'compound',
    ]
    return excludedTokens.some(tok => lower.includes(tok))
}

function modelSupportsStrictJsonObject(model: string): boolean {
    const lower = model.toLowerCase()
    // Reasoning / OSS models on Groq frequently emit reasoning tokens that trigger Groq's `Failed to validate JSON` 400 error when json_object is forced
    if (
        lower.includes('gpt-oss') ||
        lower.includes('qwen') ||
        lower.includes('deepseek') ||
        lower.includes('r1')
    ) {
        return false
    }
    return true
}

async function discoverOpenAiCompatibleModels(
    provider: 'openai' | 'groq',
    apiKey: string
): Promise<{ ok: boolean; models: string[]; authError?: string }> {
    const modelsUrl =
        provider === 'groq'
            ? 'https://api.groq.com/openai/v1/models'
            : 'https://api.openai.com/v1/models'

    try {
        const res = await fetch(modelsUrl, {
            headers: { Authorization: `Bearer ${apiKey}` },
            signal: AbortSignal.timeout(5500),
        })
        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}))
            return {
                ok: false,
                models: [],
                authError: errBody?.error?.message || `${provider.toUpperCase()} HTTP ${res.status}`,
            }
        }
        const data = await res.json()
        const rawList: string[] = (data?.data || [])
            .map((m: any) => String(m?.id || '').trim())
            .filter((id: string) => Boolean(id) && !isNonChatModelId(id))

        return { ok: true, models: rawList }
    } catch {
        return { ok: false, models: [] }
    }
}

async function callOpenAiCompatibleSingleModel(
    endpoint: string,
    provider: 'openai' | 'groq',
    apiKey: string,
    model: string,
    systemPrompt: string,
    userContent: string,
    useJsonMode = true
): Promise<
    | { status: 'ok'; result: AiModerationResult }
    | { status: 'retry_next_model'; error: string }
    | { status: 'fatal'; error: string }
> {
    const shouldUseJson = useJsonMode && modelSupportsStrictJsonObject(model)
    const isGptOss = model.toLowerCase().includes('gpt-oss')

    const bodyPayload: Record<string, any> = {
        model,
        temperature: 0.1,
        max_completion_tokens: 1024,
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `${userContent}\n\nRespond ONLY with raw JSON: {"decision":"APPROVE"|"REJECT"|"REVIEW","isSafe":boolean,"riskCategory":"NONE"|"ILLEGAL"|"SCAM"|"SPAM"|"ADULT","reason":"..."}` },
        ],
    }
    if (provider === 'groq' && isGptOss) {
        bodyPayload.reasoning_effort = 'low'
    }
    if (shouldUseJson) {
        bodyPayload.response_format = { type: 'json_object' }
    }

    const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(bodyPayload),
        signal: AbortSignal.timeout(9500),
    })

    if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        const errObj = errBody?.error || {}
        const errMsg = String(errObj?.message || `${provider.toUpperCase()} HTTP ${res.status}`)
        const errCode = String(errObj?.code || '').toLowerCase()
        const lower = errMsg.toLowerCase()

        // If Groq returned `json_validate_failed` ("Failed to validate JSON"), first try parsing `failed_generation` directly!
        if (typeof errObj?.failed_generation === 'string' && errObj.failed_generation.trim()) {
            try {
                const salvaged = parseAiModerationOutput(errObj.failed_generation, provider, model)
                return { status: 'ok', result: salvaged }
            } catch {
                // Fall through to non-JSON-mode retry below
            }
        }

        // Retry same model WITHOUT response_format: json_object if JSON validation or response_format failed
        if (
            shouldUseJson &&
            res.status === 400 &&
            (errCode === 'json_validate_failed' ||
                lower.includes('validate json') ||
                lower.includes('response_format') ||
                lower.includes('json_object') ||
                lower.includes('json mode') ||
                lower.includes('json'))
        ) {
            return callOpenAiCompatibleSingleModel(
                endpoint,
                provider,
                apiKey,
                model,
                systemPrompt,
                userContent,
                false
            )
        }

        if (
            res.status === 400 ||
            res.status === 404 ||
            res.status === 429 ||
            res.status === 503 ||
            lower.includes('does not exist') ||
            lower.includes('do not have access') ||
            lower.includes('decommissioned') ||
            lower.includes('model_not_found') ||
            lower.includes('not supported') ||
            lower.includes('blocked') ||
            lower.includes('validate json')
        ) {
            return { status: 'retry_next_model', error: errMsg }
        }

        return { status: 'fatal', error: errMsg }
    }

    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content || ''
    if (!text) {
        return { status: 'retry_next_model', error: `Empty response from ${model}` }
    }

    try {
        const parsed = parseAiModerationOutput(text, provider, model)
        return { status: 'ok', result: parsed }
    } catch {
        return { status: 'retry_next_model', error: `Unrecognized output from ${model}` }
    }
}

async function callOpenAiCompatibleModeration(
    provider: 'openai' | 'groq',
    apiKey: string,
    userContent: string,
    preferredModel?: string,
    customInstructions?: string
): Promise<AiModerationResult> {
    const endpoint =
        provider === 'groq'
            ? 'https://api.groq.com/openai/v1/chat/completions'
            : 'https://api.openai.com/v1/chat/completions'

    const defaultModels =
        provider === 'groq'
            ? [
                  'qwen/qwen3.8-27b',
                  'openai/gpt-oss-20b',
                  'openai/gpt-oss-120b',
              ]
            : ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1-nano', 'gpt-4o']

    const cleanPreferred =
        preferredModel && preferredModel !== 'auto' && !(provider === 'groq' && RETIRED_GROQ_MODELS.has(preferredModel))
            ? preferredModel
            : undefined
    const cachedModel = getCachedWorkingModel(provider, apiKey, cleanPreferred)

    const candidates = Array.from(
        new Set([
            ...(cachedModel ? [cachedModel] : []),
            ...(cleanPreferred ? [cleanPreferred] : []),
            ...defaultModels,
        ])
    )

    const systemPrompt = buildSystemPrompt(customInstructions)
    let lastError = `${provider.toUpperCase()} request failed`

    for (const model of candidates) {
        const attempt = await callOpenAiCompatibleSingleModel(
            endpoint,
            provider,
            apiKey,
            model,
            systemPrompt,
            userContent,
            true
        )
        if (attempt.status === 'ok') {
            setCachedWorkingModel(provider, apiKey, cleanPreferred, model)
            return attempt.result
        }
        lastError = attempt.error
        if (attempt.status === 'fatal') {
            throw new Error(attempt.error)
        }
    }

    const discovery = await discoverOpenAiCompatibleModels(provider, apiKey)
    if (discovery.authError) {
        throw new Error(discovery.authError)
    }

    if (discovery.ok && discovery.models.length === 0) {
        if (provider === 'groq') {
            throw new Error(
                'Your Groq API key is valid, but 0 chat models are enabled in your Groq Project permissions. Open console.groq.com → Settings → Project → Limits (Model Permissions) and enable models.'
            )
        }
        throw new Error('Your OpenAI API key currently has 0 accessible chat models enabled in Project Permissions.')
    }

    for (const discoveredModel of discovery.models.slice(0, 5)) {
        if (candidates.includes(discoveredModel)) continue
        const attempt = await callOpenAiCompatibleSingleModel(
            endpoint,
            provider,
            apiKey,
            discoveredModel,
            systemPrompt,
            userContent,
            true
        )
        if (attempt.status === 'ok') {
            setCachedWorkingModel(provider, apiKey, cleanPreferred, discoveredModel)
            return attempt.result
        }
        lastError = attempt.error
    }

    throw new Error(lastError)
}

function formatFriendlyAiError(rawErrMsg: string): string {
    const lower = rawErrMsg.toLowerCase()
    if (lower.includes('prepayment credits')) {
        return 'Google AI Studio prepayment credits are $0 on that key. Use a Vertex/Paid key, a new Free-Tier project key, or a backup Groq key.'
    }
    if (rawErrMsg.includes('Groq Project permissions')) {
        return rawErrMsg
    }
    return `AI check unavailable (${rawErrMsg.slice(0, 220)}) — routed to manual review.`
}

/**
 * Evaluates a listing using either an explicit override key (for testing a single slot)
 * OR the full Multi-Key Failover Pool (Primary key first, then Backup #2, Backup #3, ...).
 */
export async function moderateAdWithAI(
    input: AiModerationInput,
    overrideConfig?: {
        provider: AiProvider
        apiKey: string
        model?: string
        customInstructions?: string
        slotLabel?: string
    }
): Promise<AiModerationResult> {
    // 1. Deterministic Pre-Check for Parasite SEO Blog Spam, Illegal/Banned Items & Thin (<25 char) Text
    if (!overrideConfig) {
        if (isParasiteSeoOrFakeAdSpam(input.title, input.description)) {
            return {
                decision: 'REJECT',
                isSafe: false,
                riskCategory: 'SPAM',
                reason:
                    'Informational SEO blog articles, guest-post promotional content, government-portal impersonation, unreleased fake product bait, and phone-number-only titles are not permitted on MyAdsIndia.',
            }
        }
        const safetyPre = evaluateListingSafety(input.title, input.description)
        if (safetyPre.recommendation === 'AUTO_REJECT') {
            return {
                decision: 'REJECT',
                isSafe: false,
                riskCategory: 'ILLEGAL',
                reason:
                    safetyPre.matchedPatterns[0] ||
                    'This post violates MyAdsIndia safety, legal, and Google AdSense publisher guidelines.',
            }
        }
        const cleanBodyLen = (input.description || '').trim().length
        if (cleanBodyLen < 25) {
            return {
                decision: 'REVIEW',
                isSafe: false,
                riskCategory: 'SPAM',
                reason:
                    'Description is shorter than 25 characters — held in Pending queue for Moderator/Admin verification.',
            }
        }
    }

    const fullConfig = await getAiModerationConfig()

    const userContent = [
        `Ad Title: ${input.title}`,
        `Category: ${input.category}`,
        `Price (INR): ${input.price}`,
        `Location: ${input.location || 'India'}`,
        ...(typeof input.imageCount === 'number'
            ? [`Real Photos Uploaded: ${input.imageCount}`]
            : []),
        `Description:\n${(input.description || '').slice(0, 2500)}`,
    ].join('\n')

    const customInstructions =
        overrideConfig?.customInstructions !== undefined
            ? overrideConfig.customInstructions
            : fullConfig.customInstructions

    const slotsToTry: { provider: AiProvider; apiKey: string; model: string; label: string }[] = overrideConfig
        ? [
              {
                  provider: detectProviderFromKey(overrideConfig.apiKey, overrideConfig.provider),
                  apiKey: overrideConfig.apiKey.trim(),
                  model: overrideConfig.model || 'auto',
                  label: overrideConfig.slotLabel || 'Test Key',
              },
          ]
        : fullConfig.slots
              .filter(s => s.enabled !== false && Boolean(s.apiKey?.trim()))
              .map(s => ({
                  provider: detectProviderFromKey(s.apiKey, s.provider),
                  apiKey: s.apiKey.trim(),
                  model: s.model || 'auto',
                  label: s.label,
              }))

    if (slotsToTry.length === 0) {
        return {
            decision: 'REVIEW',
            isSafe: false,
            riskCategory: 'ERROR',
            reason: 'No active AI API keys configured — held for manual review.',
        }
    }

    const errors: string[] = []
    let lastProvider: AiProvider = slotsToTry[0].provider

    for (let idx = 0; idx < slotsToTry.length; idx++) {
        const slot = slotsToTry[idx]
        lastProvider = slot.provider
        try {
            const res =
                slot.provider === 'gemini'
                    ? await callGeminiModeration(slot.apiKey, userContent, slot.model, customInstructions)
                    : await callOpenAiCompatibleModeration(
                          slot.provider,
                          slot.apiKey,
                          userContent,
                          slot.model,
                          customInstructions
                      )

            return {
                ...res,
                slotLabel: slot.label,
            }
        } catch (err: any) {
            const msg = String(err?.message || 'API error')
            errors.push(`${slot.label}: ${msg}`)
            console.warn(
                `[AI_MODERATION] Slot #${idx + 1} (${slot.label} / ${slot.provider}) failed: ${msg}${
                    idx + 1 < slotsToTry.length ? ' — failing over to next backup key...' : ''
                }`
            )
        }
    }

    return {
        decision: 'REVIEW',
        isSafe: false,
        riskCategory: 'ERROR',
        reason: formatFriendlyAiError(errors[0] || 'All configured AI API keys failed'),
        providerUsed: lastProvider,
    }
}

export async function testAiModerationConnection(
    provider: AiProvider,
    apiKey: string,
    model?: string,
    customInstructions?: string,
    slotLabel?: string
): Promise<{ ok: boolean; message: string; modelUsed?: string; providerUsed?: AiProvider }> {
    const cleanKey = (apiKey || '').trim()
    if (!cleanKey) {
        return { ok: false, message: 'Please enter a valid AI API Key.' }
    }

    const resolvedProvider = detectProviderFromKey(cleanKey, provider)
    const sample = await moderateAdWithAI(
        {
            title: 'Apple iPhone 14 128GB Blue — Mint Condition with Box',
            description:
                'Single-hand used iPhone 14 128GB in great battery health. Original bill and box available in Bengaluru.',
            category: 'Mobiles & Tablets',
            price: 42000,
            location: 'Bengaluru, Karnataka',
        },
        {
            provider: resolvedProvider,
            apiKey: cleanKey,
            model: model || 'auto',
            customInstructions,
            slotLabel,
        }
    )

    if (sample.riskCategory === 'ERROR') {
        return {
            ok: false,
            message: sample.reason,
            providerUsed: resolvedProvider,
        }
    }

    const label =
        resolvedProvider === 'gemini'
            ? cleanKey.startsWith('AQ.')
                ? 'Google Gemini (Vertex Paid)'
                : 'Google Gemini'
            : resolvedProvider === 'groq'
            ? 'Groq'
            : 'OpenAI'

    return {
        ok: true,
        providerUsed: resolvedProvider,
        modelUsed: sample.modelUsed,
        message: `Connected & verified with ${label}${sample.modelUsed ? ` (${sample.modelUsed})` : ''}! Sample ad evaluated as "${sample.decision}" (${sample.reason}).`,
    }
}

export async function saveAdAiReviewNote(adId: string, result: AiModerationResult) {
    try {
        const key = `ai_mod_${adId}`
        const payload = JSON.stringify({
            decision: result.decision,
            riskCategory: result.riskCategory,
            reason: result.reason,
            provider: result.providerUsed || 'gemini',
            model: result.modelUsed || undefined,
            slotLabel: result.slotLabel || undefined,
            checkedAt: new Date().toISOString(),
        })
        await prisma.systemSetting.upsert({
            where: { key },
            update: { value: payload },
            create: { key, value: payload },
        })
    } catch {
        // Non-blocking
    }
}

export async function getAdAiReviewNotesMap(
    adIds: string[]
): Promise<Map<string, { decision: string; riskCategory: string; reason: string; provider?: string }>> {
    const map = new Map<string, { decision: string; riskCategory: string; reason: string; provider?: string }>()
    if (!adIds || adIds.length === 0) return map

    try {
        const keys = adIds.map(id => `ai_mod_${id}`)
        const rows = await prisma.systemSetting.findMany({
            where: { key: { in: keys } },
        })
        for (const row of rows) {
            const adId = row.key.replace(/^ai_mod_/, '')
            try {
                const parsed = JSON.parse(row.value)
                if (parsed?.decision) {
                    map.set(adId, {
                        decision: parsed.decision,
                        riskCategory: parsed.riskCategory || 'NONE',
                        reason: parsed.reason || '',
                        provider: parsed.slotLabel
                            ? `${parsed.provider || 'ai'} · ${parsed.slotLabel}`
                            : parsed.provider || 'gemini',
                    })
                }
            } catch {
                // ignore malformed json
            }
        }
    } catch {
        // ignore
    }
    return map
}

export function buildAiRejectionFeedback(aiOutcome: AiModerationResult): {
    code: 'BAD_TEXT' | 'POLICY_VIOLATION' | 'ADD_IMAGE'
    label: string
    message: string
    howToFixSteps: string[]
} {
    const rawReason = (aiOutcome.reason || '').trim()
    const lowerReason = rawReason.toLowerCase()

    if (lowerReason.includes('photo') || lowerReason.includes('image') || lowerReason.includes('picture')) {
        return {
            code: 'ADD_IMAGE',
            label: 'Missing or Unclear Listing Photos',
            message:
                rawReason ||
                'Your listing is missing clear, real photos of the item or service. Please upload genuine photos before republishing.',
            howToFixSteps: [
                'Click "Edit & Republish Your Ad" below to open your saved listing.',
                'Upload 1–3 clear, original photos of the actual item, property, or service (avoid blank or irrelevant images).',
                'Click "Save Changes" — your ad will be automatically re-checked and published live within seconds!',
            ],
        }
    }

    if (aiOutcome.riskCategory === 'SPAM') {
        return {
            code: 'BAD_TEXT',
            label: 'Unclear, Incomplete, or Spammy Text',
            message:
                rawReason ||
                'Your title or description appears incomplete, repetitive, or unclear. Please write genuine details so buyers understand what you are offering.',
            howToFixSteps: [
                'Click "Edit & Republish Your Ad" below (or open Dashboard → My Listings → Needs Fix).',
                'Rewrite your title and description with clear specifications, real condition, and honest pricing (remove repeated keywords, random characters, or spam symbols).',
                'Click "Save Changes" — our system will instantly re-evaluate and publish your ad live!',
            ],
        }
    }

    if (aiOutcome.riskCategory === 'SCAM') {
        return {
            code: 'POLICY_VIOLATION',
            label: 'Advance Fee / Suspicious Payment or Link Detected',
            message:
                rawReason ||
                'Listings requesting advance/registration fees, QR code scans, OTPs, or external redirect links are blocked to protect buyers.',
            howToFixSteps: [
                'Click "Edit & Republish Your Ad" below to open your saved listing.',
                'Remove any advance payment/token/registration fee requests, external links, or misleading claims, and state the genuine full price clearly.',
                'Click "Save Changes" to resubmit your corrected listing for instant re-verification and publishing.',
            ],
        }
    }

    if (aiOutcome.riskCategory === 'ILLEGAL' || aiOutcome.riskCategory === 'ADULT') {
        return {
            code: 'POLICY_VIOLATION',
            label: 'Prohibited or Restricted Content Policy',
            message:
                rawReason ||
                'This listing triggered our prohibited content policy under Indian law and MyAdsIndia community guidelines.',
            howToFixSteps: [
                'Review the MyAdsIndia Prohibited Items & Community Guidelines to ensure your item/service is allowed.',
                'If this was a genuine allowed product described with ambiguous wording, click "Edit & Republish Your Ad" and clarify the exact legal item/service.',
                'Click "Save Changes" to resubmit your corrected ad for review and live publication.',
            ],
        }
    }

    return {
        code: 'BAD_TEXT',
        label: 'Automated Quality & Guideline Check',
        message:
            rawReason ||
            'Please review your title, description, price, and photos to ensure clear, genuine details that follow MyAdsIndia guidelines.',
        howToFixSteps: [
            'Click "Edit & Republish Your Ad" below (your draft is already saved in My Listings).',
            'Update your title, description, price, and photos to address the cause noted above.',
            'Click "Save Changes" — your ad will be automatically re-checked and published live!',
        ],
    }
}

async function fetchImageBase64Quick(imageUrl?: string | null): Promise<{ base64: string; mimeType: string } | null> {
    if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return null
    try {
        const res = await fetch(imageUrl, { signal: AbortSignal.timeout(4500) })
        if (!res.ok) return null
        const ct = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim()
        if (!ct.startsWith('image/')) return null
        const buf = Buffer.from(await res.arrayBuffer())
        if (buf.length < 400 || buf.length > 6 * 1024 * 1024) return null
        return { base64: buf.toString('base64'), mimeType: ct }
    } catch {
        return null
    }
}

/**
 * Automatically expands an empty or <25-character / thin user description using the listing's
 * Title, Category, Subcategory, Specifications, Location, Price, and Uploaded Photo (when available).
 * If all AI slots fail or are unconfigured, returns { ok: false } so the caller keeps the ad PENDING for Moderator/Admin review.
 */
export async function expandThinAdDescriptionWithAI(input: {
    title: string
    category: string
    subcategory?: string
    price?: number
    city?: string
    state?: string
    locality?: string
    specs?: Record<string, string>
    imageUrl?: string | null
    existingText?: string
    stripContactForFreeUser?: boolean
}): Promise<{ ok: boolean; description?: string; providerUsed?: AiProvider }> {
    try {
        // Never expand if the title/text itself is prohibited or parasite SEO spam
        if (isParasiteSeoOrFakeAdSpam(input.title, input.existingText || '')) {
            return { ok: false }
        }
        const safety = evaluateListingSafety(input.title, input.existingText || '')
        if (safety.recommendation === 'AUTO_REJECT') {
            return { ok: false }
        }

        const config = await getAiModerationConfig()
        const activeSlots = config.slots.filter(s => s.enabled !== false && Boolean(s.apiKey?.trim()))
        if (activeSlots.length === 0) {
            return { ok: false }
        }

        const specLines = Object.entries(input.specs || {})
            .filter(([, v]) => v && v.trim().length > 0)
            .map(([k, v]) => `${k}: ${v.trim()}`)
            .join(', ')

        const locLabel = [input.locality, input.city, input.state].filter(Boolean).join(', ')
        const systemPrompt = `You assist genuine Indian classified sellers on MyAdsIndia by turning brief listing details into a clear, honest, natural 45 to 80 word classified description.
Rules:
- Stay 100% factual to the provided Title, Category, Specifications, Price, Location, Seller Note, and Photo (if attached).
- NEVER invent phone numbers, email addresses, website URLs, warranty dates, or false claims.
- NEVER write blog articles, SEO essays, markdown headings, hashtags, or asterisks (**).
- Mention practical buyer details naturally (what is offered, visible features/specifications, local inspection/in-app chat availability in the stated city).
- Output plain natural text only (2 to 4 clean sentences, at least 45 words).`

        const userPrompt = [
            `Listing Title: ${input.title}`,
            `Category: ${input.category}${input.subcategory ? ` (${input.subcategory})` : ''}`,
            input.price && input.price > 0 ? `Price: ₹${input.price.toLocaleString('en-IN')}` : '',
            locLabel ? `Location: ${locLabel}` : '',
            specLines ? `Specifications: ${specLines}` : '',
            input.existingText?.trim() ? `Seller's Short Note: ${input.existingText.trim()}` : '',
            'Write a natural 45–80 word owner listing description now:',
        ]
            .filter(Boolean)
            .join('\n')

        const imgData = await fetchImageBase64Quick(input.imageUrl)

        for (const slot of activeSlots) {
            const apiKey = slot.apiKey.trim()
            const provider = detectProviderFromKey(apiKey, slot.provider)
            try {
                let generated = ''
                if (provider === 'gemini') {
                    const isVertex = apiKey.startsWith('AQ.')
                    const model =
                        slot.model && slot.model !== 'auto' && slot.model !== 'gemini-2.0-flash'
                            ? slot.model.replace(/^models\//, '')
                            : 'gemini-2.5-flash'
                    const url = isVertex
                        ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`
                        : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
                    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
                    if (isVertex) headers['x-goog-api-key'] = apiKey

                    const userParts: any[] = [{ text: userPrompt }]
                    if (imgData) {
                        userParts.push({
                            inlineData: {
                                mimeType: imgData.mimeType,
                                data: imgData.base64,
                            },
                        })
                    }

                    const res = await fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({
                            systemInstruction: { parts: [{ text: systemPrompt }] },
                            contents: [{ role: 'user', parts: userParts }],
                            generationConfig: { temperature: 0.35, maxOutputTokens: 260 },
                        }),
                        signal: AbortSignal.timeout(8000),
                    })
                    if (res.ok) {
                        const data = await res.json()
                        const extracted = extractGeminiAnswerText(data)
                        generated = extracted.nonThoughtText || extracted.fullText
                    }
                } else {
                    const endpoint =
                        provider === 'groq'
                            ? 'https://api.groq.com/openai/v1/chat/completions'
                            : 'https://api.openai.com/v1/chat/completions'
                    const model =
                        provider === 'groq'
                            ? 'openai/gpt-oss-20b'
                            : slot.model && slot.model !== 'auto'
                              ? slot.model
                              : 'gpt-4o-mini'
                    const userContentPayload: any =
                        provider === 'openai' && imgData
                            ? [
                                  { type: 'text', text: userPrompt },
                                  {
                                      type: 'image_url',
                                      image_url: { url: `data:${imgData.mimeType};base64,${imgData.base64}` },
                                  },
                              ]
                            : userPrompt

                    const res = await fetch(endpoint, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${apiKey}`,
                        },
                        body: JSON.stringify({
                            model,
                            temperature: 0.35,
                            max_tokens: 240,
                            messages: [
                                { role: 'system', content: systemPrompt },
                                { role: 'user', content: userContentPayload },
                            ],
                        }),
                        signal: AbortSignal.timeout(8000),
                    })
                    if (res.ok) {
                        const data = await res.json()
                        generated = String(data?.choices?.[0]?.message?.content || '')
                    }
                }

                let cleaned = (generated || '')
                    .replace(/<think>[\s\S]*?<\/think>/gi, '')
                    .replace(/\*\*/g, '')
                    .replace(/#{1,4}\s*/g, '')
                    .replace(/^["']|["']$/g, '')
                    .replace(/\s+/g, ' ')
                    .trim()

                if (input.stripContactForFreeUser) {
                    cleaned = stripPhoneAndUrlsFromText(cleaned)
                }

                const wordCount = cleaned.split(/\s+/).filter(Boolean).length
                if (
                    cleaned.length >= 40 &&
                    wordCount >= 16 &&
                    !isParasiteSeoOrFakeAdSpam(input.title, cleaned) &&
                    evaluateListingSafety(input.title, cleaned).recommendation === 'ALLOW'
                ) {
                    return {
                        ok: true,
                        description: cleaned,
                        providerUsed: provider,
                    }
                }
            } catch {
                // Try next AI slot
            }
        }

        return { ok: false }
    } catch {
        return { ok: false }
    }
}

const BANNED_FILENAME_KEYWORDS =
    /\b(escort|call[-_ ]?girl|porn|nude|nsfw|xxx|sex[-_ ]?service|satta[-_ ]?matka|ipl[-_ ]?betting|casino[-_ ]?bonus|fake[-_ ]?aadhaar|fake[-_ ]?pan|deshi[-_ ]?katta|buy[-_ ]?ganja|buy[-_ ]?weed)\b/i

/**
 * Screens an uploaded listing photo BEFORE saving to storage for:
 *  1) Disguised scripts/executables, corrupt/1x1 tiny files, or prohibited filenames
 *  2) AI Vision safety & Google AdSense suitability (adult/NSFW, weapons, drugs, gambling flyers, QR-code payment scams)
 */
export async function moderateUploadedPhotoWithAI(input: {
    buffer: Buffer
    mimeType: string
    fileName: string
}): Promise<{ approved: boolean; reason?: string }> {
    const { buffer, mimeType, fileName } = input

    if (!buffer || buffer.length < 400) {
        return {
            approved: false,
            reason: 'The uploaded image is empty, corrupted, or too tiny (minimum 400 bytes required). Please upload a clear real photo.',
        }
    }

    // Block disguised HTML/JS/PHP/EXE payloads renamed as .jpg/.png
    const headAscii = buffer.subarray(0, 256).toString('utf8').trimStart()
    if (
        /^MZ/.test(headAscii) ||
        /^<\?php/i.test(headAscii) ||
        /^<!doctype\s+html/i.test(headAscii) ||
        /<script\b/i.test(headAscii)
    ) {
        return {
            approved: false,
            reason: 'Invalid or unsafe file content detected inside image upload. Please upload an authentic JPG, PNG, or WebP photo.',
        }
    }

    if (BANNED_FILENAME_KEYWORDS.test(fileName || '')) {
        return {
            approved: false,
            reason: 'This image contains prohibited adult, gambling, illegal, or restricted content not permitted on MyAdsIndia.',
        }
    }

    // Run fast AI Vision check when a Gemini or OpenAI vision key is configured (skip for buffers > 6MB to keep upload snappy)
    if (buffer.length > 6 * 1024 * 1024 || mimeType.includes('svg')) {
        return { approved: true }
    }

    try {
        const config = await getAiModerationConfig()
        const visionSlots = config.slots.filter(
            s =>
                s.enabled !== false &&
                Boolean(s.apiKey?.trim()) &&
                (detectProviderFromKey(s.apiKey, s.provider) === 'gemini' ||
                    detectProviderFromKey(s.apiKey, s.provider) === 'openai')
        )

        if (visionSlots.length === 0) {
            return { approved: true }
        }

        const base64 = buffer.toString('base64')
        const safeMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg'
        const visionPrompt = `You are a strict Trust, Safety & Google AdSense Image Moderator for MyAdsIndia (an Indian classifieds marketplace).
Inspect this uploaded listing photo and REJECT it ("approved":false) if it shows ANY of:
1. Adult, nudity, sexually suggestive, escort, or sensual massage/hookup imagery.
2. Weapons, firearms, ammunition, explosives, narcotics/drugs/ganja, liquor/alcohol bottles for sale, or tobacco/vapes.
3. Gambling, casino, IPL/cricket betting ID flyers, lottery, or loan-shark posters.
4. Payment scam QR codes asking users to scan to receive money, forged Indian IDs (fake Aadhaar/PAN/currency), gore/violence, or pure SEO backlink spam banners.
Real product photos (vehicles, flats/houses, electronics, mobiles, furniture, appliances, clothes, books, pets, shops, local service work, job hiring notices without fee demands) MUST be approved ("approved":true).
Reply ONLY with raw JSON: {"approved":true,"reason":"Clean photo"} or {"approved":false,"reason":"Clear 1-sentence reason why this photo is not allowed"}`

        for (const slot of visionSlots.slice(0, 2)) {
            const apiKey = slot.apiKey.trim()
            const provider = detectProviderFromKey(apiKey, slot.provider)
            try {
                let rawReply = ''
                if (provider === 'gemini') {
                    const isVertex = apiKey.startsWith('AQ.')
                    const model = 'gemini-2.5-flash'
                    const url = isVertex
                        ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`
                        : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
                    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
                    if (isVertex) headers['x-goog-api-key'] = apiKey

                    const res = await fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({
                            contents: [
                                {
                                    role: 'user',
                                    parts: [
                                        { text: visionPrompt },
                                        { inlineData: { mimeType: safeMime, data: base64 } },
                                    ],
                                },
                            ],
                            generationConfig: {
                                temperature: 0.1,
                                responseMimeType: 'application/json',
                            },
                        }),
                        signal: AbortSignal.timeout(6500),
                    })

                    if (res.ok) {
                        const data = await res.json()
                        const blockReason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason
                        if (blockReason && String(blockReason).includes('SAFETY')) {
                            return {
                                approved: false,
                                reason: 'This photo violates safety & Google AdSense content policies (explicit, unsafe, or restricted imagery).',
                            }
                        }
                        const extracted = extractGeminiAnswerText(data)
                        rawReply = extracted.nonThoughtText || extracted.fullText
                    }
                } else if (provider === 'openai') {
                    const res = await fetch('https://api.openai.com/v1/chat/completions', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${apiKey}`,
                        },
                        body: JSON.stringify({
                            model: 'gpt-4o-mini',
                            temperature: 0.1,
                            response_format: { type: 'json_object' },
                            messages: [
                                {
                                    role: 'user',
                                    content: [
                                        { type: 'text', text: visionPrompt },
                                        {
                                            type: 'image_url',
                                            image_url: { url: `data:${safeMime};base64,${base64}` },
                                        },
                                    ],
                                },
                            ],
                        }),
                        signal: AbortSignal.timeout(6500),
                    })
                    if (res.ok) {
                        const data = await res.json()
                        rawReply = String(data?.choices?.[0]?.message?.content || '')
                    }
                }

                if (rawReply) {
                    const cleanJson = rawReply.replace(/```json|```/gi, '').trim()
                    const first = cleanJson.indexOf('{')
                    const last = cleanJson.lastIndexOf('}')
                    if (first !== -1 && last > first) {
                        const parsed = JSON.parse(cleanJson.slice(first, last + 1))
                        if (parsed && parsed.approved === false) {
                            return {
                                approved: false,
                                reason:
                                    String(parsed.reason || '').trim() ||
                                    'This photo contains restricted or non-approved imagery under MyAdsIndia & Google AdSense guidelines.',
                            }
                        }
                        if (parsed && parsed.approved === true) {
                            return { approved: true }
                        }
                    }
                }
            } catch {
                // Try next vision slot or fail-open if vision service timed out
            }
        }
    } catch {
        // Fail open if DB/AI config unreachable
    }

    return { approved: true }
}
