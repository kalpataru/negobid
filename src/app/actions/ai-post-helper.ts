'use server'

import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { getAiModerationConfig } from '@/lib/ai-moderation'
import { generateAndUploadAiAdImage } from '@/lib/ai-image-generator'
import { CATEGORIES } from '@/lib/seo'

async function verifyUserAiStudioAccess(userId: string, adId?: string | null): Promise<{
    allowed: boolean
    reason?: string
}> {
    const [user, settingsRows, ad] = await Promise.all([
        prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        }),
        prisma.systemSetting
            .findMany({
                where: {
                    key: {
                        in: [
                            `user_plan_${userId}`,
                            `user_post_boost_credit_${userId}`,
                        ],
                    },
                },
            })
            .catch(() => []),
        adId
            ? prisma.ad
                  .findUnique({
                      where: { id: adId },
                      select: { userId: true, isFeatured: true },
                  })
                  .catch(() => null)
            : Promise.resolve(null),
    ])

    if (!user) {
        return { allowed: false, reason: 'Account not found.' }
    }

    if (user.role === 'ADMIN' || user.role === 'MODERATOR' || user.role === 'PREMIUM') {
        return { allowed: true }
    }

    const sMap = new Map(settingsRows.map(r => [r.key, r.value]))
    const rawPlan = sMap.get(`user_plan_${userId}`)
    if (rawPlan) {
        try {
            const parsed = JSON.parse(rawPlan)
            if (
                parsed?.planType === 'SMART_SELLER' ||
                parsed?.planType === 'PRO_SELLER' ||
                parsed?.planType === 'BUSINESS_HUB'
            ) {
                return { allowed: true }
            }
        } catch {
            // ignore
        }
    }

    const rawBoostCredit = sMap.get(`user_post_boost_credit_${userId}`)
    if (rawBoostCredit) {
        try {
            const parsed = JSON.parse(rawBoostCredit)
            if (parsed?.available) {
                return { allowed: true }
            }
        } catch {
            // ignore
        }
    }

    if (ad && ad.userId === userId && ad.isFeatured) {
        return { allowed: true }
    }

    return {
        allowed: false,
        reason: 'UPGRADE_OR_BOOST_REQUIRED',
    }
}

function cleanHumanOutput(rawText: string): {
    description: string
    suggestedTitle?: string
    suggestedCategory?: string
} {
    const withoutThink = (rawText || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()

    // Try JSON extraction first
    const firstBrace = withoutThink.indexOf('{')
    const lastBrace = withoutThink.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        try {
            const parsed = JSON.parse(withoutThink.slice(firstBrace, lastBrace + 1))
            if (parsed && typeof parsed.description === 'string' && parsed.description.trim().length >= 20) {
                const matchedCat =
                    typeof parsed.suggestedCategory === 'string'
                        ? CATEGORIES.find(
                              c => c.toLowerCase() === parsed.suggestedCategory.trim().toLowerCase()
                          )
                        : undefined
                return {
                    description: parsed.description
                        .replace(/\*\*/g, '')
                        .replace(/#{1,4}\s*/g, '')
                        .trim(),
                    suggestedTitle:
                        typeof parsed.suggestedTitle === 'string'
                            ? parsed.suggestedTitle.replace(/["*#]/g, '').trim().slice(0, 110)
                            : undefined,
                    suggestedCategory: matchedCat,
                }
            }
        } catch {
            // Fall back to plain text cleanup
        }
    }

    const cleanedPlain = withoutThink
        .replace(/\*\*/g, '')
        .replace(/#{1,4}\s*/g, '')
        .replace(/^["']|["']$/g, '')
        .trim()

    return {
        description: cleanedPlain,
    }
}

async function fetchImageAsBase64(imageUrl: string): Promise<{ base64: string; mimeType: string } | null> {
    try {
        if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return null
        const res = await fetch(imageUrl, { signal: AbortSignal.timeout(7000) })
        if (!res.ok) return null
        const mimeType = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim()
        const arr = await res.arrayBuffer()
        const buf = Buffer.from(arr)
        if (buf.length === 0 || buf.length > 8 * 1024 * 1024) return null
        return {
            base64: buf.toString('base64'),
            mimeType: mimeType.startsWith('image/') ? mimeType : 'image/jpeg',
        }
    } catch {
        return null
    }
}

export async function generateDescriptionFromPhotoAction(input: {
    imageUrl: string
    title?: string
    category?: string
    price?: string
    city?: string
    locality?: string
    adId?: string
}): Promise<{
    ok: boolean
    code?: string
    error?: string
    description?: string
    suggestedTitle?: string
    suggestedCategory?: string
}> {
    const session = await getSession()
    if (!session?.userId) {
        return { ok: false, error: 'Please sign in to use AI tools.' }
    }

    const access = await verifyUserAiStudioAccess(session.userId, input.adId)
    if (!access.allowed) {
        return {
            ok: false,
            code: 'UPGRADE_OR_BOOST_REQUIRED',
            error: 'Upgrade to a Premium Seller Plan or Boost this post (₹99) to unlock AI Photo-to-Description.',
        }
    }

    const cleanImgUrl = (input.imageUrl || '').trim()
    if (!cleanImgUrl) {
        return { ok: false, error: 'Please upload at least 1 photo first so AI can inspect it and write your description.' }
    }

    const imgData = await fetchImageAsBase64(cleanImgUrl)
    const aiConfig = await getAiModerationConfig()
    const enabledSlots = aiConfig.slots.filter(s => s.enabled && s.apiKey?.trim())

    const locationStr = [input.locality?.trim(), input.city?.trim()].filter(Boolean).join(', ')
    const systemPrompt = `You are helping a real individual seller in India write an authentic classified ad on MyAdsIndia.
Look closely at the uploaded photo (and any optional title/category/location hints) and write a natural, believable, human-written ad description.

STRICT HUMAN WRITING RULES:
1. Write 4 to 6 natural sentences (65–110 words) in simple, warm, everyday Indian English — exactly how a genuine owner writes when selling or renting their own item/property.
2. Describe real visible details from the photo (type of item/property, visible condition, color/finish, neatness, practical usability) and naturally mention the area/city if given.
3. End with a polite, normal closing like "Genuine buyers can message or call for inspection."
4. NEVER sound like an AI or marketing brochure: strictly avoid words like "elevate", "nestled", "boasts", "exquisite", "unparalleled", "testament", "delve", "seamless", or exclamation spam.
5. NEVER use markdown (**bold**, # headings) or invent fake phone numbers or warranty dates.
6. Output ONLY raw JSON:
{"suggestedTitle":"Clean natural 4-9 word title","suggestedCategory":"Best matching category from [${CATEGORIES.slice(0, 15).join(', ')}]","description":"Natural human-written description"}`

    const userContext = [
        input.title?.trim() ? `Current Title Hint: ${input.title.trim()}` : '',
        input.category?.trim() ? `Selected Category: ${input.category.trim()}` : '',
        input.price?.trim() ? `Asking Price (INR): ₹${input.price.trim()}` : '',
        locationStr ? `Location: ${locationStr}` : '',
    ]
        .filter(Boolean)
        .join('\n')

    for (const slot of enabledSlots) {
        const key = slot.apiKey.trim()
        try {
            if (slot.provider === 'gemini') {
                const isVertexKey = key.startsWith('AQ.')
                const geminiUrl = isVertexKey
                    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`
                    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`

                const parts: any[] = []
                if (imgData) {
                    parts.push({
                        inlineData: {
                            mimeType: imgData.mimeType,
                            data: imgData.base64,
                        },
                    })
                }
                parts.push({
                    text: `${systemPrompt}\n\n${userContext || 'Inspect the photo and write the JSON response:'}`,
                })

                const res = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ role: 'user', parts }],
                        generationConfig: { temperature: 0.55, maxOutputTokens: 450 },
                    }),
                    signal: AbortSignal.timeout(14000),
                })

                if (res.ok) {
                    const data = await res.json()
                    const candParts = data?.candidates?.[0]?.content?.parts || []
                    const textPart = candParts.find((p: any) => typeof p?.text === 'string' && !p?.thought)
                    if (textPart?.text) {
                        const parsed = cleanHumanOutput(textPart.text)
                        if (parsed.description.length >= 25) {
                            return { ok: true, ...parsed }
                        }
                    }
                }
            } else if (slot.provider === 'openai') {
                const contentArr: any[] = [
                    { type: 'text', text: `${userContext || 'Inspect this listing photo and return the JSON:'}` },
                ]
                if (cleanImgUrl.startsWith('http')) {
                    contentArr.push({ type: 'image_url', image_url: { url: cleanImgUrl } })
                }

                const res = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${key}`,
                    },
                    body: JSON.stringify({
                        model: 'gpt-4o-mini',
                        messages: [
                            { role: 'system', content: systemPrompt },
                            { role: 'user', content: contentArr },
                        ],
                        max_completion_tokens: 450,
                        temperature: 0.55,
                    }),
                    signal: AbortSignal.timeout(14000),
                })
                if (res.ok) {
                    const data = await res.json()
                    const text = data?.choices?.[0]?.message?.content || ''
                    const parsed = cleanHumanOutput(text)
                    if (parsed.description.length >= 25) {
                        return { ok: true, ...parsed }
                    }
                }
            } else if (slot.provider === 'groq') {
                // 1st try Groq Vision model if photo is available; fall back immediately to Groq text model
                if (imgData) {
                    try {
                        const visRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${key}`,
                            },
                            body: JSON.stringify({
                                model: 'meta-llama/llama-4-maverick-17b-128e-instruct',
                                messages: [
                                    {
                                        role: 'user',
                                        content: [
                                            { type: 'text', text: `${systemPrompt}\n\n${userContext}` },
                                            {
                                                type: 'image_url',
                                                image_url: {
                                                    url: `data:${imgData.mimeType};base64,${imgData.base64}`,
                                                },
                                            },
                                        ],
                                    },
                                ],
                                max_completion_tokens: 450,
                                temperature: 0.55,
                            }),
                            signal: AbortSignal.timeout(12000),
                        })
                        if (visRes.ok) {
                            const visData = await visRes.json()
                            const text = visData?.choices?.[0]?.message?.content || ''
                            const parsed = cleanHumanOutput(text)
                            if (parsed.description.length >= 25) {
                                return { ok: true, ...parsed }
                            }
                        }
                    } catch {
                        // Fall back to Groq text model below
                    }
                }

                const txtRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${key}`,
                    },
                    body: JSON.stringify({
                        model: 'qwen/qwen3.8-27b',
                        messages: [
                            { role: 'system', content: systemPrompt },
                            {
                                role: 'user',
                                content: `${userContext || 'Item uploaded with photo'}\nWrite a natural human-sounding seller description in JSON:`,
                            },
                        ],
                        max_completion_tokens: 550,
                        temperature: 0.55,
                    }),
                    signal: AbortSignal.timeout(10000),
                })
                if (txtRes.ok) {
                    const txtData = await txtRes.json()
                    const text = txtData?.choices?.[0]?.message?.content || ''
                    const parsed = cleanHumanOutput(text)
                    if (parsed.description.length >= 25) {
                        return { ok: true, ...parsed }
                    }
                }
            }
        } catch {
            // Try next slot in pool
        }
    }

    // Resilient human-tone fallback if no AI keys responded
    const itemRef = input.title?.trim() || input.category?.trim() || 'item'
    const locPhrase = locationStr ? ` located in ${locationStr}` : ''
    return {
        ok: true,
        description: `Putting up my ${itemRef}${locPhrase} in clean, well-kept condition as shown in the uploaded photo. Everything is working properly and has been maintained with care. Selling directly without any middleman or brokerage. Serious buyers are welcome to message or call to check it in person before finalizing.`,
    }
}

export async function generateAdImageFromDescriptionAction(input: {
    title?: string
    description: string
    category?: string
    city?: string
    state?: string
    adId?: string
}): Promise<{
    ok: boolean
    code?: string
    error?: string
    imageUrl?: string
}> {
    const session = await getSession()
    if (!session?.userId) {
        return { ok: false, error: 'Please sign in to use AI tools.' }
    }

    if (session.role !== 'ADMIN') {
        return {
            ok: false,
            error: 'AI photo generation is restricted to Administrators only.',
        }
    }

    const desc = (input.description || '').trim()
    const title = (input.title || '').trim()
    if (desc.length < 10 && title.length < 5) {
        return {
            ok: false,
            error: 'Please write a short description (or clear title) first so AI knows what photo to generate for your ad.',
        }
    }

    try {
        const result = await generateAndUploadAiAdImage({
            adId: input.adId || `draft_${session.userId.slice(-6)}`,
            title: title || desc.slice(0, 70),
            category: input.category?.trim() || 'General',
            description: desc || title,
            city: input.city?.trim() || null,
            state: input.state?.trim() || null,
        })

        return {
            ok: true,
            imageUrl: result.url,
        }
    } catch (err: any) {
        console.error('[USER_AI_IMAGE_GEN_ERROR]', err)
        return {
            ok: false,
            error: err?.message || 'Unable to generate AI photo right now. Please try again in a moment.',
        }
    }
}
