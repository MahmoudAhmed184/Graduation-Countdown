/**
 * Client-side image downscale. Draws the picked image onto a canvas capped at
 * `maxEdge` px on its longest side and re-encodes to JPEG, keeping upload
 * payloads comfortably under the 4MB server limit. Falls back to the original
 * file if anything goes wrong (the server still validates size/MIME).
 *
 * JPEG (not WebP): browsers encode canvas WebP as the extended VP8X container,
 * whose dimensions satori (the OG-card renderer) can't measure — a WebP avatar
 * makes the personalized card throw and fall back to the generic one. JPEG is
 * universally measurable by satori and plenty small for photographic uploads.
 */
export async function downscaleImage(
  file: File,
  maxEdge = 1024,
  quality = 0.85,
): Promise<File> {
  if (typeof document === 'undefined') return file
  if (!file.type.startsWith('image/')) return file

  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close?.()

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    )
    if (!blob) return file

    const base = file.name.replace(/\.[^.]+$/, '') || 'image'
    return new File([blob], `${base}.jpg`, { type: 'image/jpeg' })
  } catch {
    return file
  }
}
