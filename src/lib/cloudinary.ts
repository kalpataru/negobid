import { v2 as cloudinary } from 'cloudinary'

// Strip surrounding quotes or whitespace that might be introduced in Coolify UI
function cleanEnv(val?: string): string | undefined {
    if (!val) return undefined
    const trimmed = val.trim()
    return trimmed.replace(/^["']|["']$/g, '').trim() || undefined
}

export interface CloudinaryClientResult {
    client: typeof cloudinary | null
    error: string | null
    cloudName?: string
}

export function getCloudinaryClient(): CloudinaryClientResult {
    let cloudName = cleanEnv(process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME)
    let apiKey = cleanEnv(process.env.CLOUDINARY_API_KEY || process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY)
    let apiSecret = cleanEnv(process.env.CLOUDINARY_API_SECRET)

    // Fallback: Parse CLOUDINARY_URL (e.g. cloudinary://api_key:api_secret@cloud_name)
    const rawCloudinaryUrl = cleanEnv(process.env.CLOUDINARY_URL)
    if ((!cloudName || !apiKey || !apiSecret) && rawCloudinaryUrl) {
        try {
            const parsed = new URL(rawCloudinaryUrl)
            apiKey = apiKey || parsed.username
            apiSecret = apiSecret || parsed.password
            cloudName = cloudName || parsed.hostname
        } catch {
            const match = rawCloudinaryUrl.match(/cloudinary:\/\/([^:]+):([^@]+)@(.+)/)
            if (match) {
                apiKey = apiKey || match[1]
                apiSecret = apiSecret || match[2]
                cloudName = cloudName || match[3]
            }
        }
    }

    if (!cloudName || !apiKey || !apiSecret) {
        const missing = [
            !cloudName && 'CLOUDINARY_CLOUD_NAME',
            !apiKey && 'CLOUDINARY_API_KEY',
            !apiSecret && 'CLOUDINARY_API_SECRET'
        ].filter(Boolean).join(', ')

        return {
            client: null,
            error: `Cloudinary credentials incomplete on server: missing [${missing}]. Please add them in Coolify environment variables and redeploy.`,
            cloudName: undefined
        }
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true
    })

    return { client: cloudinary, error: null, cloudName }
}
