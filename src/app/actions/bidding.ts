'use server'

import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { revalidatePath } from 'next/cache'
import { delCache } from '@/lib/redis'
import { formatDealMoney, isValidIndianGstin } from '@/lib/negobid-meta'

export interface SubmitBidInput {
    adId: string
    unitPrice: number
    totalPrice?: number | null
    currencyCode?: string
    moq?: number | null
    deliveryDays: number
    gstIncluded?: boolean
    gstPercent?: number | null
    paymentTerms?: string
    sampleAvailable?: boolean
    proposalNote: string
    sellerGstin?: string
}

async function refreshListingBidCount(adId: string) {
    const activeCount = await prisma.bid.count({
        where: {
            adId,
            status: { notIn: ['WITHDRAWN', 'REJECTED'] },
        },
    })
    await prisma.ad.update({
        where: { id: adId },
        data: { bidCount: activeCount },
    })
    await delCache(['home:feed-v11', 'negobid:home:v1']).catch(() => {})
}

export async function submitOrUpdateBid(input: SubmitBidInput) {
    const session = await getSession()
    if (!session?.userId) {
        return { error: 'Please sign in to submit a seller bid.' }
    }

    const unitPrice = Number(input.unitPrice)
    const deliveryDays = Math.max(1, Math.round(Number(input.deliveryDays) || 0))
    const proposalNote = (input.proposalNote || '').trim()

    if (!unitPrice || isNaN(unitPrice) || unitPrice <= 0) {
        return { error: 'Please enter a valid positive Unit / Project Bid Price.' }
    }
    if (!input.deliveryDays || isNaN(Number(input.deliveryDays)) || Number(input.deliveryDays) < 1) {
        return { error: 'Please enter estimated delivery / completion time in days.' }
    }
    if (proposalNote.length < 12) {
        return { error: 'Please include at least 12 characters describing your specs, quality, or terms.' }
    }

    try {
        const [rfq, seller, existingBid, creditPolicyRow] = await Promise.all([
            prisma.ad.findUnique({
                where: { id: input.adId },
                select: {
                    id: true,
                    slug: true,
                    title: true,
                    userId: true,
                    status: true,
                    listingType: true,
                    quantity: true,
                    currencyCode: true,
                    requireGstSeller: true,
                    awardedBidId: true,
                    deadline: true,
                },
            }),
            prisma.user.findUnique({
                where: { id: session.userId },
                select: { id: true, gstin: true, gstVerified: true, bidCredits: true, role: true },
            }),
            prisma.bid.findUnique({
                where: {
                    adId_sellerId: {
                        adId: input.adId,
                        sellerId: session.userId,
                    },
                },
            }),
            prisma.systemSetting
                .findUnique({ where: { key: 'negobid_enforce_bid_credits' } })
                .catch(() => null),
        ])

        if (!rfq || rfq.status !== 'ACTIVE') {
            return { error: 'This requirement is not currently active for bidding.' }
        }
        if (rfq.listingType !== 'BUYER_REQUIREMENT') {
            return { error: 'Bids can only be placed on Buyer Requirements (RFQs). Use Inquire / Make Offer on Business Listings.' }
        }
        if (rfq.userId === session.userId) {
            return { error: 'You cannot place a bid on your own requirement.' }
        }
        if (rfq.awardedBidId && existingBid?.id !== rfq.awardedBidId) {
            return { error: 'This requirement has already been awarded to a winning bidder.' }
        }
        if (rfq.deadline && new Date(rfq.deadline).getTime() < Date.now()) {
            return { error: 'The bidding deadline for this requirement has passed.' }
        }

        const submittedGstin = (input.sellerGstin || seller?.gstin || '').trim().toUpperCase()
        if (rfq.requireGstSeller && !isValidIndianGstin(submittedGstin)) {
            return {
                error: 'The buyer requires a GST-registered seller. Please enter a valid 15-character Indian GSTIN to bid.',
            }
        }

        if (submittedGstin && isValidIndianGstin(submittedGstin) && !seller?.gstin) {
            await prisma.user
                .update({
                    where: { id: session.userId },
                    data: { gstin: submittedGstin },
                })
                .catch(() => {})
        }

        const enforceCredits = creditPolicyRow?.value === 'true'
        const isStaffOrPremium =
            seller?.role === 'ADMIN' || seller?.role === 'MODERATOR' || seller?.role === 'PREMIUM'
        if (!existingBid && enforceCredits && !isStaffOrPremium && (seller?.bidCredits ?? 0) <= 0) {
            return {
                error: 'You have 0 Bid Credits remaining. Upgrade your Seller Plan on the Pricing page for more monthly bids.',
            }
        }

        const computedTotal =
            input.totalPrice && Number(input.totalPrice) > 0
                ? Number(input.totalPrice)
                : rfq.quantity && rfq.quantity > 0
                  ? Number((unitPrice * rfq.quantity).toFixed(2))
                  : unitPrice

        const currencyCode = (input.currencyCode || rfq.currencyCode || 'INR').toUpperCase()
        const moq = input.moq && Number(input.moq) > 0 ? Number(input.moq) : null
        const gstIncluded = input.gstIncluded !== false
        const gstPercent =
            input.gstPercent !== null && input.gstPercent !== undefined && !isNaN(Number(input.gstPercent))
                ? Number(input.gstPercent)
                : 18
        const paymentTerms = (input.paymentTerms || '').trim() || 'As per mutual agreement'

        const savedBid = existingBid
            ? await prisma.bid.update({
                  where: { id: existingBid.id },
                  data: {
                      unitPrice,
                      totalPrice: computedTotal,
                      currencyCode,
                      moq,
                      deliveryDays,
                      gstIncluded,
                      gstPercent,
                      paymentTerms,
                      sampleAvailable: Boolean(input.sampleAvailable),
                      proposalNote,
                      status: existingBid.status === 'WITHDRAWN' ? 'SUBMITTED' : existingBid.status,
                  },
              })
            : await prisma.bid.create({
                  data: {
                      adId: rfq.id,
                      sellerId: session.userId,
                      unitPrice,
                      totalPrice: computedTotal,
                      currencyCode,
                      moq,
                      deliveryDays,
                      gstIncluded,
                      gstPercent,
                      paymentTerms,
                      sampleAvailable: Boolean(input.sampleAvailable),
                      proposalNote,
                      status: 'SUBMITTED',
                  },
              })

        if (!existingBid && !isStaffOrPremium && (seller?.bidCredits ?? 0) > 0) {
            await prisma.user
                .update({
                    where: { id: session.userId },
                    data: { bidCredits: { decrement: 1 } },
                })
                .catch(() => {})
        }

        await refreshListingBidCount(rfq.id)

        revalidatePath(`/ads/${rfq.slug || rfq.id}`)
        revalidatePath('/requirements')
        revalidatePath('/dashboard/user/bids')

        return {
            success: true,
            bidId: savedBid.id,
            updated: Boolean(existingBid),
        }
    } catch (err) {
        console.error('Error in submitOrUpdateBid:', err)
        return { error: 'Unable to save your bid right now. Please try again.' }
    }
}

export async function shortlistBidAndUnlockChat(bidId: string) {
    const session = await getSession()
    if (!session?.userId) return { error: 'Unauthorized' }

    try {
        const bid = await prisma.bid.findUnique({
            where: { id: bidId },
            include: {
                ad: { select: { id: true, slug: true, title: true, userId: true, quantity: true, unit: true } },
            },
        })

        if (!bid) return { error: 'Bid not found.' }
        if (bid.ad.userId !== session.userId && session.role !== 'ADMIN') {
            return { error: 'Only the requirement owner can shortlist bids.' }
        }

        let conversation = bid.conversationId
            ? await prisma.conversation.findUnique({ where: { id: bid.conversationId } })
            : null

        if (!conversation) {
            conversation = await prisma.conversation.findFirst({
                where: {
                    bidId: bid.id,
                    participants: { some: { id: session.userId } },
                },
            })
        }

        if (!conversation) {
            conversation = await prisma.conversation.create({
                data: {
                    contextType: 'RFQ_BID',
                    adId: bid.ad.id,
                    bidId: bid.id,
                    dealStatus: 'NEGOTIATING',
                    participants: {
                        connect: [{ id: bid.ad.userId }, { id: bid.sellerId }],
                    },
                },
            })
        }

        await prisma.bid.update({
            where: { id: bid.id },
            data: {
                status: bid.status === 'ACCEPTED' ? 'ACCEPTED' : 'SHORTLISTED',
                contactUnlocked: true,
                conversationId: conversation.id,
            },
        })

        const priceLabel = formatDealMoney(bid.unitPrice, bid.currencyCode)
        await prisma.message.create({
            data: {
                conversationId: conversation.id,
                senderId: session.userId,
                inquiryType: 'RFQ_SHORTLIST',
                content: `✅ Buyer shortlisted your bid (${priceLabel}/unit · ${bid.deliveryDays} days delivery) on "${bid.ad.title}". Direct negotiation & contact details are now unlocked.`,
                offerPrice: bid.totalPrice || bid.unitPrice,
                offerQuantity: bid.ad.quantity || bid.moq || undefined,
                offerUnit: bid.ad.unit || 'Units',
                offerDeliveryDays: bid.deliveryDays,
                offerPaymentTerms: bid.paymentTerms || undefined,
                offerAdId: bid.ad.id,
            },
        })

        revalidatePath(`/ads/${bid.ad.slug || bid.ad.id}`)
        revalidatePath('/dashboard/messages')
        revalidatePath('/dashboard/user/bids')

        return { success: true, conversationId: conversation.id }
    } catch (err) {
        console.error('Error in shortlistBidAndUnlockChat:', err)
        return { error: 'Failed to shortlist bid.' }
    }
}

export async function awardBidDeal(bidId: string) {
    const session = await getSession()
    if (!session?.userId) return { error: 'Unauthorized' }

    try {
        const bid = await prisma.bid.findUnique({
            where: { id: bidId },
            include: {
                ad: { select: { id: true, slug: true, title: true, userId: true, quantity: true, unit: true } },
            },
        })

        if (!bid) return { error: 'Bid not found.' }
        if (bid.ad.userId !== session.userId && session.role !== 'ADMIN') {
            return { error: 'Only the requirement owner can award this deal.' }
        }

        let conversation = bid.conversationId
            ? await prisma.conversation.findUnique({ where: { id: bid.conversationId } })
            : null

        if (!conversation) {
            conversation = await prisma.conversation.create({
                data: {
                    contextType: 'RFQ_BID',
                    adId: bid.ad.id,
                    bidId: bid.id,
                    dealStatus: 'DEAL_AGREED',
                    participants: {
                        connect: [{ id: bid.ad.userId }, { id: bid.sellerId }],
                    },
                },
            })
        } else {
            await prisma.conversation.update({
                where: { id: conversation.id },
                data: { dealStatus: 'DEAL_AGREED', updatedAt: new Date() },
            })
        }

        await Promise.all([
            prisma.bid.update({
                where: { id: bid.id },
                data: {
                    status: 'ACCEPTED',
                    contactUnlocked: true,
                    conversationId: conversation.id,
                },
            }),
            prisma.ad.update({
                where: { id: bid.ad.id },
                data: { awardedBidId: bid.id },
            }),
        ])

        const totalFormatted = formatDealMoney(bid.totalPrice || bid.unitPrice, bid.currencyCode)
        await prisma.message.create({
            data: {
                conversationId: conversation.id,
                senderId: session.userId,
                inquiryType: 'DEAL_AWARDED',
                content: `🏆 DEAL AWARDED! Buyer accepted your bid (${totalFormatted} · ${bid.deliveryDays} days) for "${bid.ad.title}". View & print your Proforma Deal Memo / PO at /dashboard/deals/${bid.id}`,
                offerPrice: bid.totalPrice || bid.unitPrice,
                offerStatus: 'ACCEPTED',
                offerAdId: bid.ad.id,
            },
        })

        revalidatePath(`/ads/${bid.ad.slug || bid.ad.id}`)
        revalidatePath('/dashboard/messages')
        revalidatePath('/dashboard/user/bids')
        revalidatePath(`/dashboard/deals/${bid.id}`)

        return {
            success: true,
            conversationId: conversation.id,
            dealUrl: `/dashboard/deals/${bid.id}`,
        }
    } catch (err) {
        console.error('Error in awardBidDeal:', err)
        return { error: 'Failed to award deal.' }
    }
}

export async function rejectOrWithdrawBid(bidId: string, action: 'REJECT' | 'WITHDRAW') {
    const session = await getSession()
    if (!session?.userId) return { error: 'Unauthorized' }

    try {
        const bid = await prisma.bid.findUnique({
            where: { id: bidId },
            include: { ad: { select: { id: true, slug: true, userId: true, awardedBidId: true } } },
        })
        if (!bid) return { error: 'Bid not found.' }

        if (action === 'REJECT' && bid.ad.userId !== session.userId && session.role !== 'ADMIN') {
            return { error: 'Only the buyer can decline a bid.' }
        }
        if (action === 'WITHDRAW' && bid.sellerId !== session.userId) {
            return { error: 'Only the bidding seller can withdraw this bid.' }
        }
        if (bid.ad.awardedBidId === bid.id) {
            return { error: 'An awarded deal cannot be withdrawn or rejected directly.' }
        }

        await prisma.bid.update({
            where: { id: bid.id },
            data: { status: action === 'REJECT' ? 'REJECTED' : 'WITHDRAWN' },
        })
        await refreshListingBidCount(bid.ad.id)

        revalidatePath(`/ads/${bid.ad.slug || bid.ad.id}`)
        revalidatePath('/dashboard/user/bids')
        return { success: true }
    } catch (err) {
        console.error('Error in rejectOrWithdrawBid:', err)
        return { error: 'Action failed.' }
    }
}

export async function sendBusinessInquiry(params: {
    adId: string
    sellerId: string
    mode: 'GENERAL_ASK' | 'COUNTER_OFFER' | 'SAMPLE_REQUEST'
    message: string
    offerPrice?: number | null
    offerQuantity?: number | null
    offerUnit?: string | null
    offerDeliveryDays?: number | null
    offerPaymentTerms?: string | null
}) {
    const session = await getSession()
    if (!session?.userId) {
        return { error: 'Please sign in to send an inquiry or counter-offer.' }
    }
    if (session.userId === params.sellerId) {
        return { error: 'You cannot inquire or negotiate on your own business listing.' }
    }

    const cleanNote = (params.message || '').trim()
    if (params.mode === 'GENERAL_ASK' && cleanNote.length < 5) {
        return { error: 'Please write your question or requirement details.' }
    }
    if (params.mode === 'COUNTER_OFFER' && (!params.offerPrice || params.offerPrice <= 0)) {
        return { error: 'Please enter a valid target offer price.' }
    }

    try {
        const listing = await prisma.ad.findUnique({
            where: { id: params.adId },
            select: { id: true, title: true, slug: true, currencyCode: true },
        })
        if (!listing) return { error: 'Business listing not found.' }

        // Deal-scoped conversation per Business Listing + Buyer + Seller
        let conversation = await prisma.conversation.findFirst({
            where: {
                adId: listing.id,
                AND: [
                    { participants: { some: { id: session.userId } } },
                    { participants: { some: { id: params.sellerId } } },
                ],
            },
        })

        if (!conversation) {
            conversation = await prisma.conversation.create({
                data: {
                    contextType: 'BUSINESS_INQUIRY',
                    adId: listing.id,
                    dealStatus: 'NEGOTIATING',
                    participants: {
                        connect: [{ id: session.userId }, { id: params.sellerId }],
                    },
                },
            })
        }

        const currency = listing.currencyCode || 'INR'
        let formattedContent = cleanNote

        if (params.mode === 'COUNTER_OFFER' && params.offerPrice) {
            const money = formatDealMoney(params.offerPrice, currency)
            const qtyPart =
                params.offerQuantity && params.offerQuantity > 0
                    ? ` · Qty: ${params.offerQuantity} ${params.offerUnit || 'Units'}`
                    : ''
            const delivPart =
                params.offerDeliveryDays && params.offerDeliveryDays > 0
                    ? ` · Delivery: ${params.offerDeliveryDays} days`
                    : ''
            const termsPart = params.offerPaymentTerms ? `\nTerms: ${params.offerPaymentTerms}` : ''
            formattedContent = `🤝 Counter-Offer Proposal on "${listing.title}":\nTarget Price: ${money}${qtyPart}${delivPart}${termsPart}${
                cleanNote ? `\n\nNote: "${cleanNote}"` : ''
            }`
        } else if (params.mode === 'SAMPLE_REQUEST') {
            const qtyPart =
                params.offerQuantity && params.offerQuantity > 0
                    ? `Sample Qty: ${params.offerQuantity} ${params.offerUnit || 'Units'}\n`
                    : ''
            formattedContent = `🧪 Sample / Trial Order Request for "${listing.title}":\n${qtyPart}${
                cleanNote || 'Please share sample pricing, dispatch timeline, and courier details.'
            }`
        } else {
            formattedContent = `💬 Business Inquiry on "${listing.title}":\n${cleanNote}`
        }

        await prisma.message.create({
            data: {
                conversationId: conversation.id,
                senderId: session.userId,
                content: formattedContent,
                inquiryType: params.mode,
                offerPrice: params.mode === 'COUNTER_OFFER' ? Number(params.offerPrice) : null,
                offerQuantity: params.offerQuantity ? Number(params.offerQuantity) : null,
                offerUnit: params.offerUnit || null,
                offerDeliveryDays: params.offerDeliveryDays ? Number(params.offerDeliveryDays) : null,
                offerPaymentTerms: params.offerPaymentTerms || null,
                offerStatus: params.mode === 'COUNTER_OFFER' ? 'PENDING' : null,
                offerAdId: listing.id,
            },
        })

        await prisma.conversation.update({
            where: { id: conversation.id },
            data: { updatedAt: new Date() },
        })

        revalidatePath('/dashboard/messages')
        return { success: true, conversationId: conversation.id }
    } catch (err) {
        console.error('Error in sendBusinessInquiry:', err)
        return { error: 'Failed to send inquiry. Please try again.' }
    }
}

export async function inviteSellerToRfq(params: {
    sellerId: string
    rfqAdId: string
    note?: string
}) {
    const session = await getSession()
    if (!session?.userId) return { error: 'Please sign in first.' }
    if (session.userId === params.sellerId) return { error: 'Cannot invite yourself.' }

    try {
        const rfq = await prisma.ad.findFirst({
            where: {
                id: params.rfqAdId,
                userId: session.userId,
                listingType: 'BUYER_REQUIREMENT',
                status: 'ACTIVE',
            },
            select: { id: true, title: true, slug: true, quantity: true, unit: true },
        })

        if (!rfq) {
            return { error: 'Selected active Buyer Requirement not found.' }
        }

        let conversation = await prisma.conversation.findFirst({
            where: {
                adId: rfq.id,
                AND: [
                    { participants: { some: { id: session.userId } } },
                    { participants: { some: { id: params.sellerId } } },
                ],
            },
        })

        if (!conversation) {
            conversation = await prisma.conversation.create({
                data: {
                    contextType: 'RFQ_BID',
                    adId: rfq.id,
                    dealStatus: 'NEGOTIATING',
                    participants: {
                        connect: [{ id: session.userId }, { id: params.sellerId }],
                    },
                },
            })
        }

        const qtyInfo = rfq.quantity ? ` (${rfq.quantity} ${rfq.unit || 'Units'})` : ''
        await prisma.message.create({
            data: {
                conversationId: conversation.id,
                senderId: session.userId,
                inquiryType: 'GENERAL_ASK',
                offerAdId: rfq.id,
                content: `📩 Invitation to Bid: I invited your business to submit a quote on my requirement "${rfq.title}"${qtyInfo}.\nView & Submit Bid: /ads/${rfq.slug || rfq.id}${
                    params.note?.trim() ? `\n\nBuyer Note: "${params.note.trim()}"` : ''
                }`,
            },
        })

        await prisma.conversation.update({
            where: { id: conversation.id },
            data: { updatedAt: new Date() },
        })

        revalidatePath('/dashboard/messages')
        return { success: true, conversationId: conversation.id }
    } catch (err) {
        console.error('Error in inviteSellerToRfq:', err)
        return { error: 'Failed to send RFQ bid invitation.' }
    }
}
