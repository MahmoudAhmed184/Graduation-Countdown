import { useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { ImageUp, Loader2, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { downscaleImage } from '#/lib/storage/downscale.ts'
import { cn } from '#/lib/utils.ts'
import { deleteMyMemory, uploadMemory } from '#/server/student.ts'

import type { DashboardData } from './types.ts'

function errText(e: unknown) {
  const raw = e instanceof Error ? e.message : String(e)
  return raw.replace(/^(VALIDATION|FORBIDDEN|UNAUTHORIZED):\s*/, '')
}

export function MemoriesTab({ data }: { data: DashboardData }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.files?.[0]
    if (!raw) return
    setFile(raw)
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return URL.createObjectURL(raw)
    })
  }

  function reset() {
    setFile(null)
    setCaption('')
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return null
    })
    if (fileRef.current) fileRef.current.value = ''
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      toast.error('Pick an image first')
      return
    }
    setUploading(true)
    try {
      const scaled = await downscaleImage(file, 1600)
      const form = new FormData()
      form.append('file', scaled)
      form.append('caption', caption)
      await uploadMemory({ data: form })
      reset()
      await router.invalidate()
      toast.success('Memory added to the gallery')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setUploading(false)
    }
  }

  async function onDelete(id: string) {
    setDeletingId(id)
    try {
      await deleteMyMemory({ data: { id } })
      await router.invalidate()
      toast.success('Memory removed')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="grid gap-6">
      <section className="glass rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold">Add a memory</h2>
        <form onSubmit={onSubmit} className="mt-5 grid gap-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={onPick}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group grid min-h-40 place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-surface-sunken/40 transition-colors hover:border-crimson/50"
          >
            {preview ? (
              <img src={preview} alt="preview" className="max-h-72 w-full object-contain" />
            ) : (
              <span className="flex flex-col items-center gap-2 py-8 text-ink-muted">
                <ImageUp className="size-7" />
                <span className="text-sm font-medium">Click to choose a photo</span>
                <span className="text-xs">JPEG, PNG or WebP · up to 4MB</span>
              </span>
            )}
          </button>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="mem-caption">Caption</Label>
              <span
                className={cn(
                  'text-xs tabular-nums',
                  caption.length > 200 ? 'text-destructive' : 'text-ink-muted',
                )}
              >
                {caption.length}/200
              </span>
            </div>
            <Input
              id="mem-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={200}
              placeholder="What's the story here?"
            />
          </div>
          <div className="flex items-center justify-end gap-3">
            {file ? (
              <button
                type="button"
                onClick={reset}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                Clear
              </button>
            ) : null}
            <button
              type="submit"
              disabled={uploading}
              className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              Upload
            </button>
          </div>
        </form>
      </section>

      <section>
        <h3 className="font-display text-lg font-semibold">
          My uploads <span className="text-ink-muted">({data.memories.length})</span>
        </h3>
        {data.memories.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">You haven't shared any memories yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {data.memories.map((m) => (
              <figure key={m.id} className="group relative overflow-hidden rounded-2xl border border-glass-line">
                <img
                  src={m.imageUrl}
                  alt={m.caption}
                  loading="lazy"
                  className="aspect-square w-full bg-surface-sunken object-cover"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-sm text-white">
                  {m.caption}
                </figcaption>
                <button
                  type="button"
                  aria-label="Delete memory"
                  onClick={() => onDelete(m.id)}
                  disabled={deletingId === m.id}
                  className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-100"
                >
                  {deletingId === m.id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </button>
              </figure>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
