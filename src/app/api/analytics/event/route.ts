import { NextResponse } from 'next/server'
import {
    recordAnalyticsEvent,
    ALL_TRACKED_EVENTS,
    TrackedEventName,
} from '@/lib/business-intelligence'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const eventName = body?.event as TrackedEventName | undefined

        if (!eventName || !ALL_TRACKED_EVENTS.includes(eventName)) {
            return NextResponse.json({ error: 'Invalid event name' }, { status: 400 })
        }

        await recordAnalyticsEvent(eventName)
        return NextResponse.json({ ok: true })
    } catch {
        return NextResponse.json({ ok: false }, { status: 400 })
    }
}
