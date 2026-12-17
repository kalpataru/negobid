'use server'

import { getSession } from '@/lib/session'
import { getCloudinaryClient } from '@/lib/cloudinary'
import { moderateUploadedPhotoWithAI } from '@/lib/ai-moderation'

const ALLOWED_MIME_TYPES = [
    'image/jpeg', 'image/jpg', 'image/pjpeg',
    'image/png', 'image/x-png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/heic', 'image/heif'
]
const MAX_FILE_SIZE = 15 * 1024 * 1024 // 15 MB

export async function uploadImage(formData: FormData): Promise<{ url?: string; error?: string }> {
    const session = await getSession()
    if (!session) {
        return { error: 'Your session has expired. Please sign in to upload photos.' }
    }

    const { client, error: configError } = getCloudinaryClient()
    if (!client || configError) {
        console.error('[Upload Action] Storage configuration error:', configError)
        return { error: 'Image upload service is temporarily unavailable. Please try again shortly.' }
    }

    const file = formData.get('file') as File

    if (!file || !(file instanceof File) || file.size === 0) {
        return { error: 'Please select a valid image file to upload.' }
    }

    if (file.size > MAX_FILE_SIZE) {
        return { error: 'Photo size exceeds the 15 MB maximum limit. Please choose a smaller image.' }
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const mime = file.type ? file.type.toLowerCase().trim() : ''
    const isImage = (mime && mime.startsWith('image/')) ||
                    ALLOWED_MIME_TYPES.includes(mime) ||
                    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'heic', 'heif', 'jfif', 'bmp'].includes(ext)

    if (!isImage) {
        return { error: 'Unsupported file format. Please upload a JPEG, PNG, WebP, AVIF, or GIF image.' }
    }

    try {
        const arrayBuffer = await file.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        // Screen uploaded photo for non-approved / AdSense-prohibited / unsafe imagery before storing
        const photoSafety = await moderateUploadedPhotoWithAI({
            buffer,
            mimeType: mime,
            fileName: file.name || 'photo.jpg',
        })
        if (!photoSafety.approved) {
            return {
                error: `🚫 Non-Approved Photo Blocked: ${photoSafety.reason || 'This photo violates MyAdsIndia & Google AdSense safety guidelines.'}`,
            }
        }

        return new Promise<{ url?: string; error?: string }>((resolve) => {
            const uploadStream = client.uploader.upload_stream(
                { resource_type: 'image', folder: 'myadsindia_uploads' },
                (error, result) => {
                    if (error) {
                        console.error('[Cloudinary Upload Stream Error]', error)
                        return resolve({ error: 'Unable to upload this photo right now. Please try again.' })
                    }
                    if (!result?.secure_url) {
                        return resolve({ error: 'Image storage did not return a valid URL. Please try again.' })
                    }
                    resolve({ url: result.secure_url })
                }
            )

            uploadStream.on('error', (streamErr) => {
                console.error('[Cloudinary Stream Exception]', streamErr)
                resolve({ error: 'Network error while uploading image. Please try again.' })
            })

            uploadStream.end(buffer)
        })
    } catch (err) {
        console.error('Image upload failed:', err)
        return { error: 'Upload failed due to a temporary server error. Please try again.' }
    }
}
