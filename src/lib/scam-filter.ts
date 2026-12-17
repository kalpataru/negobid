/**
 * Anti-Fraud, Scam, Short-URL & Prohibited/Illegal Content Detection Engine for MyAdsIndia
 * Runs identically on both Client (instant responsive popup feedback) and Server Actions (tamper-proof enforcement).
 */

export interface ScamCheckResult {
    isSuspicious: boolean
    matchedPatterns: string[]
    riskScore: number // 0 to 100
    recommendation: 'ALLOW' | 'FLAG_FOR_REVIEW' | 'AUTO_REJECT'
}

const HIGH_RISK_PATTERNS: { regex: RegExp; weight: number; reason: string }[] = [
    // 1. Obfuscated Telegram / Phishing Redirects (Shortened links & URLs are gated via the ₹99 Link/Phone Upgrade check)
    {
        regex: /(?:https?:\/\/|www\.)?\b(?:adf\.ly|bc\.vc|shorte\.st|ouo\.io)\/[a-zA-Z0-9_.\-~%/]+/i,
        weight: 100,
        reason: 'Ad-ware / malicious redirect links are not permitted in listings.',
    },

    // 2. Fake QR Code / Advance Payment Scams
    {
        regex: /(scan|scanning)\s+(this\s+)?(qr|qrcode|barcode)\s+(to\s+receive|to\s+get|for\s+receiving)\s+(money|payment|amount|cash)/i,
        weight: 100,
        reason: 'Reverse QR Code / advance payment scam language is strictly prohibited.',
    },
    {
        regex: /(pay|send|transfer|deposit)\s+(advance|token|booking|courier|delivery)\s+(charges?|fees?|amount|money)\s+(first|before\s+delivery|refundable)/i,
        weight: 90,
        reason: 'Demanding advance courier, token, or booking fees before buyer inspection violates marketplace safety rules.',
    },

    // 3. Army / CISF Officer Transfer Impersonation Scam
    {
        regex: /(army|military|cisf|crpf|bsf)\s+(officer|personnel|soldier|jawan|transfer|cantonment|cantt)/i,
        weight: 65,
        reason: 'Defense/military personnel impersonation pattern flagged for staff verification.',
    },

    // 4. Fake Job / Processing Fee Extortion
    {
        regex: /(pay|deposit|fee)\s+(for|before)\s+(joining\s+kit|interview\s+letter|offer\s+letter|security\s+deposit|registration\s+fee)/i,
        weight: 100,
        reason: 'Charging job applicants registration, interview, or joining kit fees is strictly prohibited.',
    },

    // 5. OTP / Account Access / Banking Phishing
    {
        regex: /(share|send|tell)\s+(me\s+)?(the\s+)?(otp|pin|password|upi\s+pin|cvv)\s+(to\s+verify|to\s+confirm|for\s+payment)/i,
        weight: 100,
        reason: 'Requesting OTP, CVV, password, or UPI PIN is strictly prohibited.',
    },

    // 6. Prohibited Items: Weapons, Firearms & Explosives
    {
        regex: /\b(ak-?47|pistol\s+for\s+sale|revolver\s+for\s+sale|live\s+ammunition|country\s+made\s+gun|deshi\s+katta|desi\s+katta|firearm\s+without\s+license|explosives?\s+for\s+sale|illegal\s+gun|buy\s+handgun|silencer\s+gun)\b/i,
        weight: 100,
        reason: 'Illegal & banned content: Weapons, firearms, ammunition, or explosives cannot be listed.',
    },

    // 7. Prohibited Items: Narcotics, Illegal Drugs & Controlled Substances
    {
        regex: /\b(buy\s+cocaine|buy\s+heroin|weed\s+delivery|weed\s+for\s+sale|ganja\s+for\s+sale|buy\s+ganja|charas|mdma\s+pills|methamphetamine|lsd\s+blotter|narco\s+delivery|brown\s+sugar\s+drug|ketamine\s+sale)\b/i,
        weight: 100,
        reason: 'Illegal & banned content: Narcotics, illegal drugs, and controlled substances are strictly prohibited.',
    },

    // 8. Prohibited Items: Fake Documents, Counterfeit Currency, Degrees & Mule Accounts
    {
        regex: /\b(fake\s+passport|fake\s+aadhaar|fake\s+aadhar|fake\s+pan\s+card|fake\s+driving\s+licen[cs]e|buy\s+fake\s+degree|backdated\s+degree|counterfeit\s+notes|fake\s+currency|cloned\s+credit\s+card|cloned\s+atm\s+card|corporate\s+mule\s+account|rent\s+bank\s+account)\b/i,
        weight: 100,
        reason: 'Illegal & banned content: Forged IDs, fake certificates, counterfeit currency, or mule bank accounts are prohibited.',
    },

    // 9. Prohibited Items: Human Organs, Adult/Escort Services & Illegal Gambling/Betting
    {
        regex: /\b(sell\s+kidney|buy\s+kidney|organ\s+donor\s+for\s+money|call\s+girls?\s*(service|number|available)?|escort\s+service|paid\s+sex|russian\s+call\s+girl|massage\s+with\s+happy\s+ending|satta\s+matka|ipl\s+betting\s+id|fixed\s+cricket\s+match|double\s+your\s+money\s+in\s+\d+\s*(days?|hours?))\b/i,
        weight: 100,
        reason: 'Banned content: Adult/escort services, illegal gambling/betting, money-doubling schemes, and organ trade violate Indian law and marketplace policy.',
    },

    // 10. Prohibited Items: Hacking, Spyware & Unauthorized Surveillance
    {
        regex: /\b(hack\s+whatsapp|hack\s+instagram|call\s+detail\s+record\s+leak|buy\s+cdr\s+data|spy\s+software\s+for\s+spouse|ddos\s+for\s+hire|database\s+dump\s+for\s+sale)\b/i,
        weight: 100,
        reason: 'Illegal & banned content: Hacking services, spyware, and private data leaks are strictly prohibited.',
    },

    // 11. Parasite SEO / Guest-Post Blog Spam & Government Portal Impersonation
    {
        regex: /\b(guest\s*post|do-?follow\s*backlink|buy\s*backlinks?|link\s*building\s*package|pbn\s*links?|echallan\s+payment\s+online|driving\s+licen[cs]e\s+apply\s+online|udyam\s+registration\s+portal|people\s+often\s+ask,?\s+who\s+is\s+the\s+best)\b/i,
        weight: 100,
        reason: 'SEO guest-post articles, backlink spam, and government portal impersonation are not permitted on MyAdsIndia.',
    },
]

const PARASITE_SEO_TITLE_PATTERNS: RegExp[] = [
    /^understanding\s+(the\s+importance\s+of\s+|male\s+infertility|digestive\s+health|typhoid|general\s+healthcare|hormonal\s+health)/i,
    /^understanding\s+.{15,}/i,
    /^a\s+guide\s+to\s+.{10,}/i,
    /:\s*a\s+complete\s+guide\b/i,
    /\b(a\s+complete|the\s+ultimate|step-by-step)\s+guide\s+to\b/i,
    /\s[-–—]\s*draft\s*$/i, // Copy-pasted SEO guest-post drafts (e.g. "... - Draft")
    /^common\s+.+\s+problems?\s+and\s+(their|its)\s+(treatment|remedies|causes|symptoms)\b/i, // YMYL medical blog spam
    /^(what\s+is|why\s+you\s+should|top\s+\d+\s+(reasons|ways|tips|benefits|mistakes)|benefits\s+of|importance\s+of|everything\s+you\s+need\s+to\s+know)\s+.{10,}/i,
    /^(role|impact|future|evolution|overview|introduction)\s+of\s+.{12,}/i,
    /^testing\s+tools\s+for\s+the\s+automated\s+testing\s+process\b/i,
    /^discover\s+stylish\s+.+\s+for\s+every\s+occasion\s+at\s+/i,
    /^how\s+to\s+(prepare|choose|build|improve|achieve|start|grow)\s+.{10,}/i,
    /^does\s+your\s+business\s+need\s+/i,
    /^(building|developing|exploring)\s+(programming|professional|digital\s+marketing|web\s+development)/i,
    /^essential\s+digital\s+marketing\s+and\s+/i,
    /^choosing\s+the\s+right\s+.+\s+for\s+modern\s+/i,
    /^(echallan\s+payment\s+online|udyam\s+online\s+care|driving\s+licen[cs]e\s+apply\s+online)/i,
    /^[\s+\-()0-9]{7,20}$/, // Phone-number-only ad title (e.g. "09815003344")
    /\bteams\s+from\s+(\$|dollar)\s*\d+k\s*\/?\s*month\b/i,
    /\bgrow\s+your\s+(business|local\s+brand)\s+online\s+with\s+expert\s+seo\b/i,
    /\biphone\s*(18|19|20)\b/i, // Non-existent future phone bait spam
]

const PARASITE_SEO_BODY_PATTERNS: RegExp[] = [
    /\bpeople\s+often\s+ask,?\s+who\s+is\s+the\s+best\b/i,
    /\b(guest\s*post|do-?follow\s*backlink|buy\s*backlinks?|seo\s*rank(ing)?\s*service|link\s*building\s*package|pbn\s*links?)\b/i,
    /\b(is\s+a\s+common\s+reproductive\s+health\s+concern|symptoms\s+and\s+effective\s+treatment|timely\s+medical\s+evaluation\s+can\s+help\s+identify)\b/i,
    /\bdriving\s+licen[cs]e\s+apply\s+online\s+india\s+is\s+a\s+useful\s+resource\b/i,
    /\bin\s+conclusion,?\s+(choosing|finding|investing|selecting|the\s+right)\b/i,
    /\b(frequently\s+asked\s+questions\s*\(faqs?\)|table\s+of\s+contents|originally\s+published\s+at)\b/i,
]

/**
 * Detects Black-Hat Parasite-SEO guest-post blog articles, medical YMYL blog spam,
 * government-portal bait, and phone-number-only title spam posted as fake classifieds.
 */
export function isParasiteSeoOrFakeAdSpam(title: string, description = ''): boolean {
    const cleanTitle = (title || '').trim()
    const cleanDesc = (description || '').trim()
    if (!cleanTitle) return true

    for (const rx of PARASITE_SEO_TITLE_PATTERNS) {
        if (rx.test(cleanTitle)) return true
    }
    for (const rx of PARASITE_SEO_BODY_PATTERNS) {
        if (rx.test(cleanDesc)) return true
    }
    return false
}

/**
 * Evaluates listing text for fraudulent, prohibited, short-URL, and high-risk classified signatures.
 */
export function evaluateListingSafety(title: string, description: string, extraText = ''): ScamCheckResult {
    const combinedText = `${title || ''} ${description || ''} ${extraText || ''}`
    let riskScore = 0
    const matchedPatterns: string[] = []

    for (const pattern of HIGH_RISK_PATTERNS) {
        if (pattern.regex.test(combinedText)) {
            riskScore += pattern.weight
            matchedPatterns.push(pattern.reason)
        }
    }

    riskScore = Math.min(100, riskScore)

    let recommendation: 'ALLOW' | 'FLAG_FOR_REVIEW' | 'AUTO_REJECT' = 'ALLOW'
    if (riskScore >= 90) {
        recommendation = 'AUTO_REJECT'
    } else if (riskScore >= 50) {
        recommendation = 'FLAG_FOR_REVIEW'
    }

    return {
        isSuspicious: riskScore >= 50,
        matchedPatterns,
        riskScore,
        recommendation,
    }
}

/**
 * Shared client + server helper returning a user-friendly popup title & message
 * whenever short URLs or illegal/banned/scam text are entered anywhere in the form.
 */
export function detectBlockedAdText(fields: {
    title?: string
    description?: string
    locality?: string
    customCategory?: string
}): { blocked: boolean; alertTitle?: string; alertMessage?: string } {
    const extra = [fields.locality || '', fields.customCategory || ''].filter(Boolean).join(' ')
    const check = evaluateListingSafety(fields.title || '', fields.description || '', extra)
    if (check.recommendation === 'AUTO_REJECT') {
        const msg =
            check.matchedPatterns[0] ||
            'Your post contains prohibited links, banned keywords, or restricted content that violates marketplace safety guidelines.'
        const isShortUrl = /shortened url|redirect link/i.test(msg)
        return {
            blocked: true,
            alertTitle: isShortUrl ? '🔗 Restricted Link Not Allowed' : '🚫 Prohibited or Restricted Text',
            alertMessage: msg,
        }
    }
    return { blocked: false }
}

const PHONE_REGEX_LIST: RegExp[] = [
    /\b(?:(?:\+|00)?91[\s.\-]*|0)?[6-9]\d{9}\b/g,
    /\b(?:(?:\+|00)?91[\s.\-]*|0)?[6-9]\d{4}[\s.\-]\d{5}\b/g,
    /\b(?:(?:\+|00)?91[\s.\-]*|0)?[6-9]\d{2}[\s.\-]\d{3}[\s.\-]\d{4}\b/g,
    /\b(?:(?:\+|00)?91[\s.\-]*|0)?[6-9]\d{3}[\s.\-]\d{3}[\s.\-]\d{3}\b/g,
    /\b(?:(?:\+|00)?91[\s.\-]*|0)?[6-9]\d[\s.\-]\d{2}[\s.\-]\d{2}[\s.\-]\d{2}[\s.\-]\d{2}\b/g,
    /\b0\d{2,4}[\s.\-]\d{6,8}\b/g,
    /\b1800[\s.\-]?\d{3}[\s.\-]?\d{3,4}\b/g,
]

const EXPLICIT_URL_REGEX = /\b(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]()]+/gi
const DOMAIN_URL_REGEX =
    /(?<![@\w])(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:com|org|net|co\.in|gov\.in|ac\.in|edu\.in|nic\.in|org\.in|net\.in|shop|store|online|site|website|io|app|xyz|biz|info|tech|agency|club|live|me|ai|co|ly|gl|gy|at|cc|sh|id|ink|ee)(?:\/[^\s<>"{}|\\^`[\]()]*)?\b/gi
const DOT_IN_URL_REGEX =
    /(?<![@\w])([a-zA-Z0-9-]{3,})\.in(\/[^\s<>"{}|\\^`[\]()]*)?\b/gi
const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g

const COMMON_ENGLISH_WORDS_BEFORE_IN = new Set([
    'available',
    'located',
    'working',
    'made',
    'based',
    'best',
    'used',
    'good',
    'new',
    'sale',
    'rent',
    'all',
    'stay',
    'live',
    'work',
    'come',
    'with',
    'built',
    'interested',
    'only',
    'just',
    'here',
    'kept',
    'sold',
])

function findPhonesInText(text: string): string[] {
    if (!text) return []
    const found: string[] = []
    for (const rx of PHONE_REGEX_LIST) {
        const matches = text.match(new RegExp(rx.source, rx.flags))
        if (matches) {
            for (const m of matches) {
                const clean = m.trim()
                if (clean && !found.includes(clean)) {
                    found.push(clean)
                }
            }
        }
    }
    return found
}

function findUrlsInText(text: string): string[] {
    if (!text) return []
    const withoutEmails = text.replace(EMAIL_REGEX, ' ')
    const found: string[] = []

    const addMatch = (raw: string) => {
        const cleaned = raw.replace(/[.,;:!?]+$/, '').trim()
        if (cleaned && !found.includes(cleaned)) {
            found.push(cleaned)
        }
    }

    const explicit = withoutEmails.match(EXPLICIT_URL_REGEX)
    if (explicit) explicit.forEach(addMatch)

    const domains = withoutEmails.match(DOMAIN_URL_REGEX)
    if (domains) domains.forEach(addMatch)

    let m: RegExpExecArray | null
    const dotInRx = new RegExp(DOT_IN_URL_REGEX.source, DOT_IN_URL_REGEX.flags)
    while ((m = dotInRx.exec(withoutEmails)) !== null) {
        const prefix = (m[1] || '').toLowerCase()
        const pathPart = m[2] || ''
        if (!pathPart && COMMON_ENGLISH_WORDS_BEFORE_IN.has(prefix)) {
            continue
        }
        addMatch(m[0])
    }

    return found
}

export interface PhoneOrUrlDetectionResult {
    detected: boolean
    hasPhone: boolean
    hasUrl: boolean
    matches: string[]
    field?: 'title' | 'description' | 'locality' | 'customCategory'
}

/**
 * Detects external website URLs/links in ad fields so free users are asked
 * to either remove external web links or upgrade / pay ₹99 to display them.
 * Phone numbers and email IDs are allowed for free so buyers can directly contact sellers.
 */
export function detectPhoneOrUrlInAd(fields: {
    title?: string
    description?: string
    locality?: string
    customCategory?: string
}): PhoneOrUrlDetectionResult {
    const entries: Array<['title' | 'description' | 'locality' | 'customCategory', string]> = [
        ['title', fields.title || ''],
        ['description', fields.description || ''],
        ['locality', fields.locality || ''],
        ['customCategory', fields.customCategory || ''],
    ]

    let hasUrl = false
    let firstField: PhoneOrUrlDetectionResult['field'] = undefined
    const allMatches: string[] = []

    for (const [fieldName, val] of entries) {
        if (!val) continue
        const urls = findUrlsInText(val)
        if (urls.length > 0) {
            hasUrl = true
            if (!firstField) firstField = fieldName
            for (const u of urls) {
                if (!allMatches.includes(u)) allMatches.push(u)
            }
        }
    }

    return {
        detected: hasUrl,
        hasPhone: false,
        hasUrl,
        matches: allMatches,
        field: firstField,
    }
}

/**
 * Strips detected external website URLs cleanly from a user's input text
 * while preserving genuine seller phone numbers and email IDs.
 */
export function stripPhoneAndUrlsFromText(text: string): string {
    if (!text) return text
    let out = text
    out = out.replace(EXPLICIT_URL_REGEX, '')
    out = out.replace(DOMAIN_URL_REGEX, '')
    out = out.replace(DOT_IN_URL_REGEX, (full, prefix, pathPart) => {
        if (!pathPart && COMMON_ENGLISH_WORDS_BEFORE_IN.has(String(prefix || '').toLowerCase())) {
            return full
        }
        return ''
    })
    return out
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
}

/**
 * Public display sanitizer for Free-plan ads & profiles:
 * Hides external website URLs ([Link Hidden]) to prevent SEO backlink spam,
 * while allowing genuine seller phone numbers and email addresses to display publicly.
 */
export function hidePublicContactAndLinksForFreeUser(text: string): string {
    if (!text) return text
    let out = text
    // Temporarily mask valid email addresses so domain regexes never touch email domains (e.g. user@gmail.com)
    const emails: string[] = []
    out = out.replace(EMAIL_REGEX, match => {
        const idx = emails.push(match) - 1
        return `__MAI_EMAIL_${idx}__`
    })
    out = out.replace(EXPLICIT_URL_REGEX, '[Link Hidden]')
    out = out.replace(DOMAIN_URL_REGEX, '[Link Hidden]')
    out = out.replace(DOT_IN_URL_REGEX, (full, prefix, pathPart) => {
        if (!pathPart && COMMON_ENGLISH_WORDS_BEFORE_IN.has(String(prefix || '').toLowerCase())) {
            return full
        }
        return '[Link Hidden]'
    })
    out = out.replace(/__MAI_EMAIL_(\d+)__/g, (_, idxStr) => emails[Number(idxStr)] || '')
    return out
}
