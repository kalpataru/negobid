'use server'

import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { sendOfferNotificationEmail } from '@/lib/mail'

export async function getConversations() {
    const session = await getSession()
    if (!session) return []

    return prisma.conversation.findMany({
        where: {
            participants: {
                some: { id: session.userId }
            }
        },
        include: {
            participants: {
                where: { id: { not: session.userId } },
                select: { id: true, name: true, email: true, companyName: true, gstVerified: true }
            },
            ad: {
                select: { id: true, title: true, slug: true, listingType: true, currencyCode: true }
            },
            messages: {
                take: 1,
                orderBy: { createdAt: 'desc' }
            }
        },
        orderBy: { updatedAt: 'desc' }
    })
}

export async function startConversation(recipientId: string) {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized' }

    // Check if conversation already exists
    const existing = await prisma.conversation.findFirst({
        where: {
            AND: [
                { participants: { some: { id: session.userId } } },
                { participants: { some: { id: recipientId } } }
            ]
        }
    })

    if (existing) {
        redirect(`/dashboard/messages?id=${existing.id}`)
    }

    // Create new
    const conv = await prisma.conversation.create({
        data: {
            participants: {
                connect: [{ id: session.userId }, { id: recipientId }]
            }
        }
    })

    redirect(`/dashboard/messages?id=${conv.id}`)
}

export async function sendMessage(conversationId: string, content?: string, imageUrl?: string) {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized' }

    const cleanContent = typeof content === 'string' ? content.trim() : ''
    const cleanImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : null

    if (!cleanContent && !cleanImageUrl) {
        return { error: 'Message content or image is required' }
    }

    try {
        // Verify user is actually a participant of this conversation (IDOR protection)
        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                participants: { some: { id: session.userId } }
            }
        })

        if (!conversation) {
            return { error: 'Conversation not found or unauthorized' }
        }

        await prisma.message.create({
            data: {
                content: cleanContent || (cleanImageUrl ? '📷 Photo' : ''),
                imageUrl: cleanImageUrl,
                conversationId,
                senderId: session.userId
            }
        })

        await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() }
        })

        revalidatePath('/dashboard/messages')
        return { success: true }
    } catch (err) {
        console.error('Error sending message:', err)
        return { error: 'Failed to send message' }
    }
}

export async function unsendMessage(messageId: string) {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized' }

    try {
        const message = await prisma.message.findUnique({
            where: { id: messageId }
        })

        if (!message) return { error: 'Message not found' }

        if (message.senderId !== session.userId && session.role !== 'ADMIN' && session.role !== 'MODERATOR') {
            return { error: 'Unauthorized to unsend this message' }
        }

        await prisma.message.delete({
            where: { id: messageId }
        })

        await prisma.conversation.update({
            where: { id: message.conversationId },
            data: { updatedAt: new Date() }
        }).catch(() => {})

        revalidatePath('/dashboard/messages')
        return { success: true }
    } catch (err) {
        console.error('Error unsending message:', err)
        return { error: 'Failed to unsend message' }
    }
}

export async function makeOffer(adId: string, recipientId: string, offerAmount: number, note?: string) {
    const session = await getSession()
    if (!session) return { error: 'Please log in to make an offer' }

    if (session.userId === recipientId) {
        return { error: 'You cannot make an offer on your own listing' }
    }

    if (!offerAmount || isNaN(offerAmount) || offerAmount <= 0) {
        return { error: 'Please enter a valid positive offer amount' }
    }

    try {
        // Scope conversation per listing deal (so multiple RFQs/Business deals between two businesses stay cleanly separated)
        let conversation = await prisma.conversation.findFirst({
            where: {
                adId,
                AND: [
                    { participants: { some: { id: session.userId } } },
                    { participants: { some: { id: recipientId } } }
                ]
            }
        })

        if (!conversation) {
            conversation = await prisma.conversation.create({
                data: {
                    contextType: 'BUSINESS_INQUIRY',
                    adId,
                    dealStatus: 'NEGOTIATING',
                    participants: {
                        connect: [{ id: session.userId }, { id: recipientId }]
                    }
                }
            })
        }

        const formattedOffer = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(offerAmount)
        const messageBody = note?.trim() ? `🤝 Offer: ${formattedOffer}\n\n"${note.trim()}"` : `🤝 Proposed a counter-offer of ${formattedOffer}`

        await prisma.message.create({
            data: {
                content: messageBody,
                conversationId: conversation.id,
                senderId: session.userId,
                offerPrice: offerAmount,
                offerStatus: 'PENDING',
                offerAdId: adId
            }
        })

        await prisma.conversation.update({
            where: { id: conversation.id },
            data: { updatedAt: new Date() }
        })

        revalidatePath('/dashboard/messages')
        return { success: true, conversationId: conversation.id }
    } catch (err) {
        console.error('Error in makeOffer:', err)
        return { error: 'Failed to submit offer' }
    }
}

/**
 * Send a structured two-way counter-offer inside an active negotiation thread (works for both Buyers and Sellers)
 */
export async function sendCounterOfferInChat(params: {
    conversationId: string
    offerPrice: number
    offerQuantity?: number | null
    offerUnit?: string | null
    offerDeliveryDays?: number | null
    offerPaymentTerms?: string | null
    note?: string
}) {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized' }

    const {
        conversationId,
        offerPrice,
        offerQuantity,
        offerUnit,
        offerDeliveryDays,
        offerPaymentTerms,
        note,
    } = params

    if (!offerPrice || isNaN(offerPrice) || offerPrice <= 0) {
        return { error: 'Please enter a valid positive offer price.' }
    }

    try {
        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                participants: { some: { id: session.userId } },
            },
            select: { id: true, adId: true },
        })
        if (!conversation) {
            return { error: 'Conversation not found or unauthorized.' }
        }

        const formattedOffer = new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 2,
        }).format(offerPrice)

        const summaryParts = [`Rate: ${formattedOffer}`]
        if (offerQuantity && offerQuantity > 0) {
            summaryParts.push(`Qty: ${offerQuantity} ${offerUnit || 'Units'}`)
        }
        if (offerDeliveryDays && offerDeliveryDays > 0) {
            summaryParts.push(`Delivery: ${offerDeliveryDays} Days`)
        }
        if (offerPaymentTerms) {
            summaryParts.push(`Terms: ${offerPaymentTerms}`)
        }

        const content = [
            `🤝 Structured Counter-Offer (${summaryParts.join(' · ')})`,
            note?.trim() ? `"${note.trim()}"` : '',
        ]
            .filter(Boolean)
            .join('\n')

        const created = await prisma.message.create({
            data: {
                conversationId,
                senderId: session.userId,
                content,
                inquiryType: 'COUNTER_OFFER',
                offerPrice,
                offerQuantity: offerQuantity && offerQuantity > 0 ? offerQuantity : null,
                offerUnit: offerUnit || null,
                offerDeliveryDays: offerDeliveryDays && offerDeliveryDays > 0 ? offerDeliveryDays : null,
                offerPaymentTerms: offerPaymentTerms || null,
                offerStatus: 'PENDING',
                offerAdId: conversation.adId || null,
            },
            include: {
                sender: { select: { id: true, name: true } },
            },
        })

        await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date(), dealStatus: 'NEGOTIATING' },
        })

        revalidatePath('/dashboard/messages')
        return { success: true, message: created }
    } catch (err) {
        console.error('sendCounterOfferInChat error:', err)
        return { error: 'Failed to send counter-offer.' }
    }
}

export async function respondToOffer(messageId: string, response: 'ACCEPTED' | 'DECLINED') {
    const session = await getSession()
    if (!session) return { error: 'Unauthorized' }

    try {
        const message = await prisma.message.findUnique({
            where: { id: messageId },
            include: { conversation: { include: { participants: true } } }
        })

        if (!message || !message.offerPrice) {
            return { error: 'Offer not found' }
        }

        // Verify that current user is in this conversation and is the recipient of the offer
        const isParticipant = message.conversation.participants.some(p => p.id === session.userId)
        if (!isParticipant || message.senderId === session.userId) {
            return { error: 'Only the recipient can accept or decline this counter-offer' }
        }

        await prisma.message.update({
            where: { id: messageId },
            data: { offerStatus: response }
        })

        const formattedOffer = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(message.offerPrice)
        const statusText = response === 'ACCEPTED' ? `🎉 Accepted the offer of ${formattedOffer}!` : `🚫 Declined the offer of ${formattedOffer}.`

        await prisma.message.create({
            data: {
                content: statusText,
                conversationId: message.conversationId,
                senderId: session.userId
            }
        })

        await prisma.conversation.update({
            where: { id: message.conversationId },
            data: {
                updatedAt: new Date(),
                ...(response === 'ACCEPTED' ? { dealStatus: 'DEAL_AGREED' } : {}),
            }
        })

        revalidatePath('/dashboard/messages')
        return { success: true }
    } catch (err) {
        console.error('Error responding to offer:', err)
        return { error: 'Failed to respond to offer' }
    }
}

export async function sendGuestOffer(params: {
    adId: string
    sellerId: string
    offerAmount: number
    guestName: string
    guestPhone: string
    guestEmail?: string
    note?: string
}) {
    const session = await getSession()
    if (!session?.userId) {
        return { error: 'Please sign in to your account to send an offer.' }
    }

    const { adId, sellerId, offerAmount, guestName, guestPhone, guestEmail, note } = params

    if (!guestName || !guestName.trim()) {
        return { error: 'Please enter your name.' }
    }
    if (!guestPhone || !guestPhone.trim() || guestPhone.replace(/[^0-9]/g, '').length < 10) {
        return { error: 'Please enter a valid 10-digit mobile phone number.' }
    }
    if (!offerAmount || isNaN(offerAmount) || offerAmount <= 0) {
        return { error: 'Please enter a valid counter-offer amount.' }
    }

    try {
        const [seller, ad] = await Promise.all([
            prisma.user.findUnique({ where: { id: sellerId }, select: { email: true, name: true } }),
            prisma.ad.findUnique({ where: { id: adId }, select: { title: true, price: true, slug: true } })
        ])

        if (!ad) {
            return { error: 'Listing not found.' }
        }

        const formattedOffer = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(offerAmount)
        const leadSubject = `Offer of ${formattedOffer} on "${ad.title}"`
        const leadMessage = `Buyer Name: ${guestName.trim()}\nPhone: ${guestPhone.trim()}${guestEmail ? `\nEmail: ${guestEmail.trim()}` : ''}\nOffer Amount: ${formattedOffer} (Listed at ₹${ad.price})\nNote: ${note?.trim() || 'No additional note'}`

        // Save to ContactMessage for record
        await prisma.contactMessage.create({
            data: {
                name: guestName.trim(),
                email: guestEmail?.trim() || `${guestPhone.replace(/[^0-9]/g, '')}@buyer.negobid.com`,
                subject: leadSubject,
                message: leadMessage,
            }
        }).catch(e => console.error('Error saving guest offer lead:', e))

        // Send email to seller
        if (seller?.email) {
            sendOfferNotificationEmail(
                seller.email,
                seller.name || 'Seller',
                ad.title,
                ad.slug || adId,
                ad.price,
                offerAmount,
                guestName.trim(),
                guestPhone.trim(),
                guestEmail?.trim(),
                note?.trim()
            ).catch(e => console.error('Error sending offer notification email:', e))
        }

        return { success: true }
    } catch (err) {
        console.error('Error in sendGuestOffer:', err)
        return { error: 'Failed to submit offer. Please try again.' }
    }
}

