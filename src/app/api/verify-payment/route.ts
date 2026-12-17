import { NextRequest, NextResponse } from 'next/server'
import {
  createRazorpayClient,
  RazorpayAuthConfigError,
  verifyRazorpayPaymentSignature,
  isCatalogPlan,
  isValidPlanAmount,
  planRequiresAd,
} from '@/lib/razorpay'

export const runtime = 'nodejs'

type FulfillmentStatus = 'not_applicable' | 'fulfilled' | 'already_processed' | 'failed'

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>

  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { success: false, verified: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    )
  }

  const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : ''
  const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : ''
  const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : ''

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      {
        success: false,
        verified: false,
        error:
          'Missing required payment verification fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      },
      { status: 400 }
    )
  }

  let isValidSignature = false
  try {
    isValidSignature = await verifyRazorpayPaymentSignature({ orderId, paymentId, signature })
  } catch (err) {
    if (err instanceof RazorpayAuthConfigError) {
      return NextResponse.json(
        { success: false, verified: false, error: 'Payment verification is not configured on the server.' },
        { status: 401 }
      )
    }
    console.error('Error verifying Razorpay payment signature:', err)
    return NextResponse.json(
      { success: false, verified: false, error: 'Internal server error while verifying payment signature.' },
      { status: 500 }
    )
  }

  if (!isValidSignature) {
    return NextResponse.json(
      { success: false, verified: false, error: 'Invalid payment signature. Payment could not be verified.' },
      { status: 400 }
    )
  }

  // Signature is valid. Fulfillment uses ONLY server-side data fetched from Razorpay
  // (order notes + amount set at order creation), never values sent by the browser.
  let fulfillment: FulfillmentStatus = 'not_applicable'
  let fulfillmentMessage: string | undefined

  try {
    const { client: razorpay } = await createRazorpayClient()
    const order = await razorpay.orders.fetch(orderId)
    const notes = (order.notes || {}) as Record<string, string | number>
    const planType = String(notes.planType || '')
    const buyerId = String(notes.userId || '')
    const adId = String(notes.adId || '')
    const orderAmount = Number(order.amount)

    if (isCatalogPlan(planType) && buyerId) {
      if (order.currency !== 'INR' || !isValidPlanAmount(planType, orderAmount)) {
        throw new Error(`Order amount ${orderAmount} does not match plan ${planType}`)
      }

      // Confirm the payment belongs to this order and is actually captured
      let payment = await razorpay.payments.fetch(paymentId)
      if (payment.order_id !== orderId) {
        throw new Error('Payment does not belong to this order')
      }
      if (payment.status === 'authorized') {
        payment = await razorpay.payments.capture(paymentId, orderAmount, 'INR')
      }
      if (payment.status !== 'captured') {
        throw new Error(`Payment status is ${payment.status}, not captured`)
      }

      const [{ default: prisma }, { revalidatePath }, { delByPattern }] = await Promise.all([
        import('@/lib/prisma'),
        import('next/cache'),
        import('@/lib/redis'),
      ])

      // Idempotency: one fulfillment per payment ID (unique SystemSetting key)
      const markerKey = `rzp_paid_${paymentId}`
      let markerCreated = false
      try {
        await prisma.systemSetting.create({
          data: {
            key: markerKey,
            value: JSON.stringify({
              orderId,
              planType,
              userId: buyerId,
              adId: adId || null,
              amount: orderAmount,
              fulfilledAt: new Date().toISOString(),
            }),
          },
        })
        markerCreated = true
      } catch (markerErr: any) {
        if (markerErr?.code === 'P2002') {
          fulfillment = 'already_processed'
        } else {
          throw markerErr
        }
      }

      if (markerCreated) {
        try {
          if (
            planType === 'SMART_SELLER' ||
            planType === 'PRO_SELLER' ||
            planType === 'BUSINESS_HUB'
          ) {
            const billingCycle = orderAmount >= 100000 ? 'yearly' : 'monthly'
            const bidCreditsBonus =
              planType === 'SMART_SELLER'
                ? billingCycle === 'yearly'
                  ? 120
                  : 40
                : planType === 'PRO_SELLER'
                  ? billingCycle === 'yearly'
                    ? 300
                    : 100
                  : billingCycle === 'yearly'
                    ? 900
                    : 300

            // Upgrade standard users only; never downgrade ADMIN / MODERATOR
            await prisma.user.updateMany({
              where: { id: buyerId, role: 'USER' },
              data: { role: 'PREMIUM' },
            })

            await prisma.user.update({
              where: { id: buyerId },
              data: { bidCredits: { increment: bidCreditsBonus } },
            })

            const freeBoostsIncluded =
              planType === 'SMART_SELLER' ? 1 : planType === 'PRO_SELLER' ? 5 : 15

            await prisma.systemSetting.upsert({
              where: { key: `user_plan_${buyerId}` },
              update: {
                value: JSON.stringify({
                  planType,
                  billingCycle,
                  amountPaidPaise: orderAmount,
                  boostsIncluded: freeBoostsIncluded,
                  bidCreditsGranted: bidCreditsBonus,
                  activatedAt: new Date().toISOString(),
                }),
              },
              create: {
                key: `user_plan_${buyerId}`,
                value: JSON.stringify({
                  planType,
                  billingCycle,
                  amountPaidPaise: orderAmount,
                  boostsIncluded: freeBoostsIncluded,
                  bidCreditsGranted: bidCreditsBonus,
                  activatedAt: new Date().toISOString(),
                }),
              },
            })

            revalidatePath('/dashboard/user')
            revalidatePath('/dashboard/user/ads')
            revalidatePath('/dashboard/user/post')
            revalidatePath('/rfqs')
            revalidatePath('/pricing')
          }

          if (planType === 'BID_CREDITS_PACK') {
            await prisma.user.update({
              where: { id: buyerId },
              data: { bidCredits: { increment: 25 } },
            })
            revalidatePath('/dashboard/user')
            revalidatePath('/rfqs')
            revalidatePath('/pricing')
          }

          if (planType === 'UNLOCK_AD_VIEWS' || planType === 'PRIVACY_SHIELD') {
            const settingKey =
              planType === 'PRIVACY_SHIELD'
                ? `user_privacy_unlocked_${buyerId}`
                : `user_views_unlocked_${buyerId}`
            await prisma.systemSetting.upsert({
              where: { key: settingKey },
              update: {
                value: JSON.stringify({
                  unlocked: true,
                  paymentId,
                  orderId,
                  unlockedAt: new Date().toISOString(),
                }),
              },
              create: {
                key: settingKey,
                value: JSON.stringify({
                  unlocked: true,
                  paymentId,
                  orderId,
                  unlockedAt: new Date().toISOString(),
                }),
              },
            })
            revalidatePath('/dashboard/user')
            revalidatePath('/dashboard/user/ads')
            revalidatePath('/dashboard/user/post')
            revalidatePath('/dashboard/user/profile')
            revalidatePath('/pricing')
          }

          if (planType === 'POST_AD_BOOST') {
            await prisma.systemSetting.upsert({
              where: { key: `user_post_boost_credit_${buyerId}` },
              update: {
                value: JSON.stringify({
                  available: true,
                  paymentId,
                  orderId,
                  purchasedAt: new Date().toISOString(),
                }),
              },
              create: {
                key: `user_post_boost_credit_${buyerId}`,
                value: JSON.stringify({
                  available: true,
                  paymentId,
                  orderId,
                  purchasedAt: new Date().toISOString(),
                }),
              },
            })
            revalidatePath('/dashboard/user/post')
            revalidatePath('/dashboard/user/ads')
          }

          if (planRequiresAd(planType) && adId) {
            const target = await prisma.ad.findFirst({
              where: { id: adId, userId: buyerId },
              select: { id: true, slug: true },
            })
            if (!target) throw new Error('Boost target ad not found for buyer')
            await prisma.ad.update({ where: { id: target.id }, data: { isFeatured: true } })
            await delByPattern('home:*').catch(() => {})
            await delByPattern('admin:*').catch(() => {})
            revalidatePath('/')
            revalidatePath('/ads')
            revalidatePath('/dashboard/user/ads')
            revalidatePath(`/ads/${target.slug || target.id}`)
          }

          fulfillment = 'fulfilled'
        } catch (grantErr) {
          // Roll back the marker so a retry can complete fulfillment
          await prisma.systemSetting.delete({ where: { key: markerKey } }).catch(() => {})
          throw grantErr
        }
      }
    }
  } catch (fulfillErr) {
    console.error('Razorpay fulfillment failed after valid signature:', fulfillErr)
    fulfillment = 'failed'
    fulfillmentMessage = `Payment verified, but activation is pending. Please contact support with payment ID ${paymentId}.`
  }

  return NextResponse.json(
    {
      success: true,
      verified: true,
      order_id: orderId,
      payment_id: paymentId,
      fulfillment,
      ...(fulfillmentMessage ? { fulfillmentMessage } : {}),
      message: 'Payment signature verified successfully.',
    },
    { status: 200 }
  )
}
