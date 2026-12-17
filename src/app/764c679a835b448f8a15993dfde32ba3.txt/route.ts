import { NextResponse } from 'next/server'

export async function GET() {
    return new NextResponse('764c679a835b448f8a15993dfde32ba3', {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=86400',
        }
    })
}
