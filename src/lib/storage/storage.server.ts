import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Server-only image storage driver. Import protection (`.server.ts`) keeps this
 * off the client bundle — only reachable from server-fn / API handlers.
 *
 * Driver is chosen by STORAGE_DRIVER ('local' default). The local driver writes
 * to `public/uploads/<kind>s/<uuid>.<ext>`, which the Vite dev server (and the
 * Nitro build output) serves statically; new files appear without a restart.
 * The vercel-blob driver uploads to Vercel Blob (public CDN) for production,
 * where the filesystem is read-only and ephemeral.
 *
 * Body-size note: uploads ride through a TanStack server fn, which is subject to
 * the deployment platform's request-body limit (~4.5MB on Vercel). Our 4MB cap
 * below plus the client-side downscale keep every upload comfortably under it.
 */

export type UploadKind = 'avatar' | 'memory'

const MAX_BYTES = 4 * 1024 * 1024 // 4 MB
const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function validate(file: File): string {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error('VALIDATION: no file provided')
  }
  const ext = MIME_EXT[file.type]
  if (!ext) {
    throw new Error('VALIDATION: unsupported image type (use JPEG, PNG, or WebP)')
  }
  if (file.size > MAX_BYTES) {
    throw new Error('VALIDATION: image is larger than 4MB')
  }
  return ext
}

const UPLOADS_ROOT = join(process.cwd(), 'public', 'uploads')

export async function saveUpload({
  kind,
  file,
}: {
  kind: UploadKind
  file: File
}): Promise<{ url: string }> {
  const ext = validate(file)
  const driver = process.env.STORAGE_DRIVER ?? 'local'

  if (driver === 'vercel-blob') {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if (!token) {
      throw new Error(
        'VALIDATION: BLOB_READ_WRITE_TOKEN is not set (required for STORAGE_DRIVER=vercel-blob)',
      )
    }
    const { put } = await import('@vercel/blob')
    const folder = kind === 'avatar' ? 'avatars' : 'memories'
    // `addRandomSuffix` guards against pathname collisions; the uuid already
    // makes them practically unique, but Blob dedupes identical pathnames.
    const { url } = await put(`uploads/${folder}/${randomUUID()}.${ext}`, file, {
      access: 'public',
      addRandomSuffix: true,
      contentType: file.type,
      token,
    })
    return { url }
  }

  // local driver
  const folder = kind === 'avatar' ? 'avatars' : 'memories'
  const targetDir = join(UPLOADS_ROOT, folder)
  await mkdir(targetDir, { recursive: true })

  const name = `${randomUUID()}.${ext}`
  const bytes = Buffer.from(await file.arrayBuffer())
  await writeFile(join(targetDir, name), bytes)

  return { url: `/uploads/${folder}/${name}` }
}

export async function deleteUpload(url: string | null | undefined): Promise<void> {
  if (!url) return

  // Blob URLs are absolute (https://<store>.public.blob.vercel-storage.com/…).
  // Delete them regardless of the currently-selected driver so a store that was
  // written under vercel-blob can still be cleaned up. Local `/uploads/…` paths
  // fall through to the filesystem branch below.
  if (/^https?:\/\/[^/]*\.blob\.vercel-storage\.com\//.test(url)) {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if (!token) return // no credentials to delete with — leave the blob in place
    const { del } = await import('@vercel/blob')
    await del(url, { token }).catch(() => {
      // Already gone / transient error — the goal (no orphaned reference) holds.
    })
    return
  }

  if (!url.startsWith('/uploads/')) return

  // Resolve against the uploads root and guard against path traversal.
  const rel = url.replace(/^\/uploads\//, '')
  const abs = join(UPLOADS_ROOT, rel)
  if (!abs.startsWith(UPLOADS_ROOT)) return
  await unlink(abs).catch(() => {
    // Missing file is fine — the goal (no orphaned reference) still holds.
  })
}
