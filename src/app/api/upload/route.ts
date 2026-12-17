import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { getCloudinaryClient } from '@/lib/cloudinary'
import { moderateUploadedPhotoWithAI } from '@/lib/ai-moderation'

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'heic', 'heif', 'jfif', 'bmp', 'svg']
const MAX_FILE_SIZE = 15 * 1024 * 1024 // 15 MB

export async function POST(req: NextRequest) {
    try {
        const session = await getSession()
        if (!session?.userId) {
            return NextResponse.json(
                { success: false, error: 'Your session has expired. Please sign in to upload photos.' },
                { status: 401 }
            )
        }

        const { client, error: configError } = getCloudinaryClient()
        if (!client || configError) {
            console.error('[Upload API] Storage configuration warning:', configError)
            return NextResponse.json(
                { success: false, error: 'Image upload service is temporarily unavailable. Please try again shortly.' },
                { status: 503 }
            )
        }

        const formData = await req.formData()
        const file = formData.get('file')
        const purpose = String(formData.get('purpose') || '').trim()
        const isCategoryLibraryUpload = purpose === 'category_library' && session.role === 'ADMIN'

        if (!file || !(file instanceof File) || file.size === 0) {
            return NextResponse.json(
                { success: false, error: 'Please select a valid image file to upload.' },
                { status: 400 }
            )
        }

        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json(
                { success: false, error: 'Photo size exceeds the 15 MB maximum limit. Please choose a smaller image.' },
                { status: 400 }
            )
        }

        const ext = file.name.split('.').pop()?.toLowerCase() || ''
        const mime = (file.type || '').toLowerCase().trim()
        const isImage = mime.startsWith('image/') || ALLOWED_EXTENSIONS.includes(ext)

        if (!isImage) {
            return NextResponse.json(
                { success: false, error: 'Unsupported file format. Please upload a JPG, PNG, WebP, AVIF, or HEIC image.' },
                { status: 400 }
            )
        }

        const arrayBuffer = await file.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        if (!isCategoryLibraryUpload) {
            const photoSafety = await moderateUploadedPhotoWithAI({
                buffer,
                mimeType: mime,
                fileName: file.name || 'photo.jpg',
            })
            if (!photoSafety.approved) {
                return NextResponse.json(
                    {
                        success: false,
                        error: `🚫 Non-Approved Photo Blocked: ${photoSafety.reason || 'This photo violates MyAdsIndia & Google AdSense safety guidelines.'}`,
                    },
                    { status: 400 }
                )
            }
        }

        const uploadOptions: Record<string, unknown> = isCategoryLibraryUpload
            ? {
                  resource_type: 'image',
                  folder: 'myadsindia_category_library',
                  public_id: `cat_lib_upload_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              }
            : {
                  resource_type: 'image',
                  folder: 'myadsindia_uploads',
              }

        const uploadResult = await new Promise<{ url?: string; error?: string }>((resolve) => {
            const uploadStream = client.uploader.upload_stream(
                uploadOptions,
                (error, result) => {
                    if (error) {
                        console.error('[Upload API] Cloudinary stream error:', error)
                        return resolve({ error: 'Unable to upload this image right now. Please retry.' })
                    }
                    if (!result?.secure_url) {
                        return resolve({ error: 'Image storage did not return a valid URL. Please retry.' })
                    }
                    resolve({ url: result.secure_url })
                }
            )

            uploadStream.on('error', (streamErr) => {
                console.error('[Upload API] Stream error:', streamErr)
                resolve({ error: 'Network error while processing image upload. Please retry.' })
            })

            uploadStream.end(buffer)
        })

        if (uploadResult.error || !uploadResult.url) {
            return NextResponse.json(
                { success: false, error: uploadResult.error || 'Failed to process image upload.' },
                { status: 500 }
            )
        }

        return NextResponse.json({
            success: true,
            url: uploadResult.url,
        })
    } catch (err) {
        console.error('[Upload API] Exception:', err)
        return NextResponse.json(
            { success: false, error: 'An unexpected error occurred while uploading your photo. Please try again.' },
            { status: 500 }
        )
    }
}
