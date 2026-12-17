/**
 * Client-Side Image Compression Utility
 * Resizes and converts images to WebP/JPEG in browser memory before network upload.
 * Prevents payload blowups, speeds up mobile uploads, and avoids memory spikes.
 */

const EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp|jfif)$/i

export async function compressImage(
  file: File,
  maxWidth = 1280,
  maxHeight = 1280,
  quality = 0.82
): Promise<File> {
  const isImage = (file.type && file.type.startsWith('image/')) || EXT_REGEX.test(file.name)
  
  // If not an image, return original file
  if (!isImage) {
    return file
  }

  // Preserve animated GIFs
  if (file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif')) {
    return file
  }

  // If already very compact (< 120KB), no need to compress further
  if (file.size < 120 * 1024) {
    return file
  }

  // In non-browser environments (SSR)
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file
  }

  return new Promise((resolve) => {
    let objectUrl = ''
    let isSettled = false

    const settle = (result: File) => {
      if (isSettled) return
      isSettled = true
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl)
        } catch {
          // ignore
        }
      }
      resolve(result)
    }

    // Safety timeout in case image decoder hangs
    const timeout = setTimeout(() => {
      settle(file)
    }, 6000)

    try {
      objectUrl = URL.createObjectURL(file)
    } catch {
      clearTimeout(timeout)
      settle(file)
      return
    }

    const img = new Image()

    img.onload = () => {
      clearTimeout(timeout)
      try {
        let width = img.naturalWidth || img.width
        let height = img.naturalHeight || img.height

        if (!width || !height) {
          settle(file)
          return
        }

        // Calculate aspect-ratio preserving dimensions
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width)
            width = maxWidth
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height)
            height = maxHeight
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          settle(file)
          return
        }

        // Draw onto canvas with smooth scaling
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, width, height)

        const baseFileName = file.name.replace(/\.[^/.]+$/, '')

        // Helper to convert blob to File
        const createResultFile = (blob: Blob, ext: string, mime: string) => {
          return new File([blob], `${baseFileName}.${ext}`, {
            type: mime,
            lastModified: Date.now()
          })
        }

        // Try WebP first
        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.size > 0 && webpBlob.size < file.size) {
              settle(createResultFile(webpBlob, 'webp', 'image/webp'))
              return
            }

            // Fallback to JPEG if WebP wasn't smaller or failed
            canvas.toBlob(
              (jpegBlob) => {
                if (jpegBlob && jpegBlob.size > 0 && jpegBlob.size < file.size) {
                  settle(createResultFile(jpegBlob, 'jpg', 'image/jpeg'))
                } else {
                  settle(file)
                }
              },
              'image/jpeg',
              quality
            )
          },
          'image/webp',
          quality
        )
      } catch (err) {
        console.warn('[Image Compressor] Canvas processing error:', err)
        settle(file)
      }
    }

    img.onerror = () => {
      clearTimeout(timeout)
      settle(file)
    }

    img.src = objectUrl
  })
}
