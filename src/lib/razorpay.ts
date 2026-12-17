import crypto from 'crypto'
import Razorpay from 'razorpay'

export class RazorpayAuthConfigError extends Error {
  constructor(message = 'Razorpay API credentials are not configured.') {
    super(message)
    this.name = 'RazorpayAuthConfigError'
  }
}

/**
 * Server-side source of truth for every purchasable plan and its allowed prices (in paise).
 * Fulfillment is ONLY granted when the Razorpay order amount matches one of these values,
 * so a tampered client can never buy a plan for less than its real price.
 */
export const RAZORPAY_PLAN_CATALOG = {
  SMART_SELLER: [14900, 142800], // ₹149/month, ₹119 × 12 = ₹1,428/year (20% annual discount)
  PRO_SELLER: [29900, 286800], // ₹299/month, ₹239 × 12 = ₹2,868/year (20% annual discount)
  BUSINESS_HUB: [49900, 478800], // ₹499/month, ₹399 × 12 = ₹4,788/year (20% annual discount)
  BID_CREDITS_PACK: [29900], // ₹299 one-time top-up pack of 25 RFQ Bid Credits
  FEATURED_BOOST: [9900], // ₹99 per-listing featured spotlight
  POST_AD_BOOST: [9900], // ₹99 pre-paid post boost + AI Photo/Description Studio unlock
  UNLOCK_AD_VIEWS: [9900], // ₹99 one-time pass to unlock listing view counts
  PRIVACY_SHIELD: [9900], // ₹99 pass to hide address & personal details from public
} as const

export type RazorpayCatalogPlan = keyof typeof RAZORPAY_PLAN_CATALOG

export function isCatalogPlan(value: unknown): value is RazorpayCatalogPlan {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(RAZORPAY_PLAN_CATALOG, value)
}

export function isValidPlanAmount(plan: RazorpayCatalogPlan, amountInPaise: number): boolean {
  return (RAZORPAY_PLAN_CATALOG[plan] as readonly number[]).includes(amountInPaise)
}

export function planRequiresAd(plan: RazorpayCatalogPlan): boolean {
  return plan === 'FEATURED_BOOST'
}

let cachedDbCredentials: { keyId: string; keySecret: string; expiresAt: number } | null = null

export function invalidateRazorpayCredentialCache(): void {
  cachedDbCredentials = null
}

async function fetchDbRazorpayCredentialsWithTimeout(timeoutMs = 2500): Promise<{
  keyId: string
  keySecret: string
}> {
  const now = Date.now()
  if (cachedDbCredentials && cachedDbCredentials.expiresAt > now) {
    return {
      keyId: cachedDbCredentials.keyId,
      keySecret: cachedDbCredentials.keySecret,
    }
  }

  try {
    const { default: prisma } = await import('@/lib/prisma')
    const dbPromise = prisma.systemSetting
      .findMany({
        where: {
          key: { in: ['razorpay_key_id', 'razorpay_key_secret'] },
        },
      })
      .then(rows => {
        const map = new Map(rows.map(r => [r.key, r.value.trim()]))
        const keyId = map.get('razorpay_key_id') || ''
        const keySecret = map.get('razorpay_key_secret') || ''
        cachedDbCredentials = {
          keyId,
          keySecret,
          expiresAt: Date.now() + 60_000,
        }
        return { keyId, keySecret }
      })

    const timeoutPromise = new Promise<{ keyId: string; keySecret: string }>(resolve =>
      setTimeout(() => resolve({ keyId: '', keySecret: '' }), timeoutMs)
    )

    return await Promise.race([dbPromise, timeoutPromise])
  } catch {
    return { keyId: '', keySecret: '' }
  }
}

export function getEnvRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId =
    process.env.RAZORPAY_KEY_ID?.trim() ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    ''
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || ''
  return { keyId, keySecret }
}

/**
 * Resolves Razorpay credentials strictly on the server:
 * 1. Admin Dashboard override (`SystemSetting`: `razorpay_key_id`, `razorpay_key_secret`) if configured by Admin
 * 2. Environment variables (`process.env.RAZORPAY_KEY_ID` & `process.env.RAZORPAY_KEY_SECRET`)
 */
export async function resolveRazorpayServerCredentials(): Promise<{
  keyId: string
  keySecret: string
  source: 'db' | 'env'
}> {
  const { keyId: dbKeyId, keySecret: dbKeySecret } = await fetchDbRazorpayCredentialsWithTimeout()

  if (dbKeyId && dbKeySecret) {
    return { keyId: dbKeyId, keySecret: dbKeySecret, source: 'db' }
  }

  const { keyId: envKeyId, keySecret: envKeySecret } = getEnvRazorpayCredentials()
  const finalKeyId = envKeyId || dbKeyId
  const finalKeySecret = envKeySecret || dbKeySecret

  if (!finalKeyId || !finalKeySecret) {
    throw new RazorpayAuthConfigError(
      'Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET in server configuration.'
    )
  }

  return { keyId: finalKeyId, keySecret: finalKeySecret, source: 'env' }
}

export async function createRazorpayClient(): Promise<{
  client: Razorpay
  keyId: string
  source: 'db' | 'env'
}> {
  const { keyId, keySecret, source } = await resolveRazorpayServerCredentials()
  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  })
  return { client, keyId, source }
}

/**
 * Verifies Razorpay Standard Checkout signature using HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
 * with constant-time comparison to prevent timing attacks.
 */
export async function verifyRazorpayPaymentSignature(params: {
  orderId: string
  paymentId: string
  signature: string
}): Promise<boolean> {
  const { keySecret } = await resolveRazorpayServerCredentials()
  const orderId = params.orderId.trim()
  const paymentId = params.paymentId.trim()
  const providedSignature = params.signature.trim()

  if (!orderId || !paymentId || !providedSignature) {
    return false
  }

  const checkWithSecret = (secret: string) => {
    if (!secret) return false
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex')

    const expectedBuffer = Buffer.from(expectedSignature, 'utf8')
    const providedBuffer = Buffer.from(providedSignature, 'utf8')

    if (expectedBuffer.length !== providedBuffer.length) {
      return false
    }
    return crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  }

  if (checkWithSecret(keySecret)) {
    return true
  }

  // Fallback check against env secret if DB override differed
  const { keySecret: envSecret } = getEnvRazorpayCredentials()
  if (envSecret && envSecret !== keySecret) {
    return checkWithSecret(envSecret)
  }

  return false
}
