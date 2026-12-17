import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendContactFormEmail } from '@/lib/mail'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { name, email, subject, message } = body

        // Validate required fields
        if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
            return NextResponse.json({ error: 'All fields are required.' }, { status: 400 })
        }

        // Basic email format check
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 })
        }

        // 1. Save to database
        await prisma.contactMessage.create({
            data: {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                subject: subject.trim(),
                message: message.trim(),
            }
        })

        // 2. Get the configured contact recipient email from SystemSetting (admin-configurable)
        //    Falls back to the hardcoded owner email if not set in DB
        const DEFAULT_CONTACT_EMAIL = 'info@myadsindia.com'
        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'contact_email' }
        })
        const toEmail = setting?.value?.trim() || DEFAULT_CONTACT_EMAIL

        // 3. Send email notification to admin/owner
        await sendContactFormEmail(toEmail, name.trim(), email.trim(), subject.trim(), message.trim())

        return NextResponse.json({ success: true })
    } catch (err) {
        console.error('Contact form API error:', err)
        return NextResponse.json({ error: 'Failed to send message. Please try again later.' }, { status: 500 })
    }
}
