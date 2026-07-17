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
 * The vercel-blob driver is a phase-13 stub.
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
    // Phase 13: swap in @vercel/blob `put()`.
    throw new Error('VALIDATION: vercel-blob storage driver is not implemented yet')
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
  if (!url || !url.startsWith('/uploads/')) return
  const driver = process.env.STORAGE_DRIVER ?? 'local'
  if (driver === 'vercel-blob') return // stub: nothing to clean up locally

  // Resolve against the uploads root and guard against path traversal.
  const rel = url.replace(/^\/uploads\//, '')
  const abs = join(UPLOADS_ROOT, rel)
  if (!abs.startsWith(UPLOADS_ROOT)) return
  await unlink(abs).catch(() => {
    // Missing file is fine — the goal (no orphaned reference) still holds.
  })
}
