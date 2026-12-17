import { NextRequest, NextResponse } from 'next/server'
import Razorpay from 'razorpay'
import {
  createRazorpayClient,
  getEnvRazorpayCredentials,
  RazorpayAuthConfigError,
  isCatalogPlan,
  isValidPlanAmount,
  planRequiresAd,
} from '@/lib/razorpay'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>

  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.', code: 'INVALID_JSON' },
      { status: 400 }
    )
  }

  const rawAmount = body.amount
  const parsedAmount = typeof rawAmount === 'number' ? rawAmount : Number(rawAmount)

  if (!Number.isFinite(parsedAmount) || !Number.isInteger(parsedAmount) || parsedAmount < 100) {
    return NextResponse.json(
      {
        error: 'Invalid amount. Minimum order amount is 100 paise (₹1.00) as an integer.',
        code: 'INVALID_AMOUNT',
      },
      { status: 400 }
    )
  }

  const currency =
    typeof body.currency === 'string' && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : 'INR'

  if (!/^[A-Z]{3}$/.test(currency)) {
    return NextResponse.json(
      {
        error: 'Invalid currency code. Expected a 3-letter ISO currency code such as INR.',
        code: 'INVALID_CURRENCY',
      },
      { status: 400 }
    )
  }

  const receipt =
    typeof body.receipt === 'string' && body.receipt.trim()
      ? body.receipt.trim().slice(0, 40)
      : `rcpt_${Date.now()}`

  // Free-form descriptive notes from the client (never trusted for fulfillment)
  const notes: Record<string, string> = {}
  if (body.notes && typeof body.notes === 'object' && !Array.isArray(body.notes)) {
    for (const [k, v] of Object.entries(body.notes as Record<string, unknown>)) {
      if (['planType', 'userId', 'adId'].includes(k)) continue
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        notes[k.slice(0, 32)] = String(v).slice(0, 255)
      }
    }
  }

  // Plan purchases: authenticate, enforce catalog price, and bind the order to the buyer server-side
  const rawPlanType = typeof body.planType === 'string' ? body.planType.trim() : ''
  if (rawPlanType) {
    if (!isCatalogPlan(rawPlanType)) {
      return NextResponse.json(
        { error: 'Unknown plan selected.', code: 'INVALID_PLAN' },
        { status: 400 }
      )
    }
    if (currency !== 'INR' || !isValidPlanAmount(rawPlanType, parsedAmount)) {
      return NextResponse.json(
        { error: 'Amount does not match the selected plan price.', code: 'AMOUNT_MISMATCH' },
        { status: 400 }
      )
    }

    const { getSession } = await import('@/lib/session')
    const session = await getSession().catch(() => null)
    if (!session?.userId) {
      return NextResponse.json(
        { error: 'Please sign in to your account to purchase this plan.', code: 'USER_AUTH_REQUIRED' },
        { status: 401 }
      )
    }

    const adId = typeof body.adId === 'string' ? body.adId.trim() : ''
    if (planRequiresAd(rawPlanType)) {
      if (!adId) {
        return NextResponse.json(
          { error: 'Please choose which ad to boost.', code: 'AD_REQUIRED' },
          { status: 400 }
        )
      }
      const { default: prisma } = await import('@/lib/prisma')
      const ad = await prisma.ad.findUnique({
        where: { id: adId },
        select: { userId: true, status: true, deletedAt: true },
      })
      if (!ad || ad.userId !== session.userId) {
        return NextResponse.json(
          { error: 'You can only boost your own ads.', code: 'FORBIDDEN_AD' },
          { status: 403 }
        )
      }
      if (ad.status !== 'ACTIVE' || ad.deletedAt) {
        return NextResponse.json(
          { error: 'Only active ads can be boosted.', code: 'AD_NOT_ACTIVE' },
          { status: 400 }
        )
      }
      notes.adId = adId
    }

    notes.planType = rawPlanType
    notes.userId = session.userId
  }

  try {
    const { client: razorpay, keyId, source } = await createRazorpayClient()

    let order: any
    let activeKeyId = keyId

    try {
      order = await razorpay.orders.create({
        amount: parsedAmount,
        currency,
        receipt,
        notes,
      })
    } catch (primaryErr: any) {
      // If DB-stored override key returned 401 and environment has different keys, retry with env keys
      if (primaryErr?.statusCode === 401 && source === 'db') {
        const envCreds = getEnvRazorpayCredentials()
        if (envCreds.keyId && envCreds.keySecret && envCreds.keyId !== keyId) {
          const fallbackClient = new Razorpay({
            key_id: envCreds.keyId,
            key_secret: envCreds.keySecret,
          })
          order = await fallbackClient.orders.create({
            amount: parsedAmount,
            currency,
            receipt,
            notes,
          })
          activeKeyId = envCreds.keyId
        } else {
          throw primaryErr
        }
      } else {
        throw primaryErr
      }
    }

    return NextResponse.json(
      {
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
        key_id: activeKeyId,
      },
      { status: 200 }
    )
  } catch (err: any) {
    if (err instanceof RazorpayAuthConfigError) {
      console.error('Payment gateway credentials missing:', err.message)
      return NextResponse.json(
        {
          code: 'RAZORPAY_CONFIG_MISSING',
          error:
            'Online payment keys are not configured on this server yet. Please configure active payment credentials in Admin → Platform Settings.',
        },
        { status: 401 }
      )
    }

    if (err?.statusCode === 401) {
      console.error('Payment gateway 401 authentication failure:', err?.error || err?.message)
      return NextResponse.json(
        {
          code: 'RAZORPAY_AUTH_FAILED',
          error:
            'Payment gateway authentication failed. Please verify the active Key ID & Secret in Admin → Platform Settings.',
        },
        { status: 401 }
      )
    }

    console.error('Payment order creation failed:', err?.error || err)
    return NextResponse.json(
      {
        code: 'RAZORPAY_ORDER_FAILED',
        error:
          err?.error?.description ||
          'Failed to create payment order. Please try again shortly.',
      },
      { status: 500 }
    )
  }
}
