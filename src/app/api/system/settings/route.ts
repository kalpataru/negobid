import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

let cachedSettings: { data: any; timestamp: number } | null = null

export async function GET() {
    const now = Date.now()
    if (cachedSettings && (now - cachedSettings.timestamp < 300000)) {
        return NextResponse.json(cachedSettings.data, {
            headers: {
                'Cache-Control': 'public, max-age=300, stale-while-revalidate=600'
            }
        })
    }

    try {
        const settings = await prisma.systemSetting.findMany({
            where: {
                key: {
                    in: [
                        'google_ads_enabled',
                        'exclude_admin_ip_tracking',
                        'ads_auto_approve',
                        'ai_auto_approve_enabled',
                        'require_email_verification_for_ads',
                        'sms_verification_enabled',
                    ],
                },
            },
        })

        const settingsMap: Record<string, string> = {
            google_ads_enabled: 'true',
            exclude_admin_ip_tracking: 'true',
            ads_auto_approve: 'false',
            ai_auto_approve_enabled: 'false',
            require_email_verification_for_ads: 'false',
            sms_verification_enabled: 'false',
        }

        settings.forEach(s => {
            settingsMap[s.key] = s.value
        })

        const data = { settings: settingsMap }
        cachedSettings = { data, timestamp: now }

        return NextResponse.json(data, {
            headers: {
                'Cache-Control': 'public, max-age=300, stale-while-revalidate=600'
            }
        })
    } catch (err) {
        return NextResponse.json(
            { settings: { google_ads_enabled: 'true', exclude_admin_ip_tracking: 'true', ads_auto_approve: 'false' } },
            {
                headers: {
                    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
                }
            }
        )
    }
}
