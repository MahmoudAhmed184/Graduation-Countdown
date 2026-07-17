import { useRef, useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { ExternalLink, ImageUp, Loader2, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { AvatarFrame } from '#/components/shared/AvatarFrame.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { downscaleImage } from '#/lib/storage/downscale.ts'
import { cn } from '#/lib/utils.ts'
import {
  deleteMyProject,
  updateMyProfile,
  uploadProfilePhoto,
  upsertMyProject,
} from '#/server/student.ts'

import type { DashboardData } from './types.ts'

function errText(e: unknown) {
  const raw = e instanceof Error ? e.message : String(e)
  return raw.replace(/^(VALIDATION|FORBIDDEN|UNAUTHORIZED):\s*/, '')
}

export function ProfileTab({ data }: { data: DashboardData }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [uploading, setUploading] = useState(false)
  const [bio, setBio] = useState(data.bio ?? '')
  const [savingBio, setSavingBio] = useState(false)

  const [title, setTitle] = useState(data.project?.title ?? '')
  const [description, setDescription] = useState(data.project?.description ?? '')
  const [link, setLink] = useState(data.project?.link ?? '')
  const [savingProject, setSavingProject] = useState(false)
  const [deletingProject, setDeletingProject] = useState(false)

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file
    if (!raw) return
    setUploading(true)
    try {
      const file = await downscaleImage(raw, 1024)
      const form = new FormData()
      form.append('file', file)
      await uploadProfilePhoto({ data: form })
      await router.invalidate()
      toast.success('Profile photo updated')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setUploading(false)
    }
  }

  async function onSaveBio() {
    setSavingBio(true)
    try {
      await updateMyProfile({ data: { bio } })
      await router.invalidate()
      toast.success('Bio saved')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setSavingBio(false)
    }
  }

  async function onSaveProject(e: React.FormEvent) {
    e.preventDefault()
    setSavingProject(true)
    try {
      await upsertMyProject({ data: { title, description, link } })
      await router.invalidate()
      toast.success('Project saved')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setSavingProject(false)
    }
  }

  async function onDeleteProject() {
    setDeletingProject(true)
    try {
      await deleteMyProject()
      setTitle('')
      setDescription('')
      setLink('')
      await router.invalidate()
      toast.success('Project removed')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setDeletingProject(false)
    }
  }

  return (
    <div className="grid gap-6">
      {/* Photo + public card link */}
      <section className="glass rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <AvatarFrame src={data.photoUrl} alt={data.name} className="size-28 shrink-0" />
          <div className="flex flex-1 flex-col items-center gap-3 sm:items-start">
            <div>
              <h2 className="font-display text-2xl font-semibold">{data.name}</h2>
              <p className="text-sm text-ink-muted">{data.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={onPickPhoto}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="facet-crimson inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ImageUp className="size-4" />
                )}
                {uploading ? 'Uploading…' : 'Change photo'}
              </button>
              {data.slug ? (
                <Link
                  to="/graduate/$slug"
                  params={{ slug: data.slug }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-crimson hover:underline"
                >
                  View my public card <ExternalLink className="size-3.5" />
                </Link>
              ) : null}
            </div>
            <p className="text-xs text-ink-muted">JPEG, PNG or WebP · up to 4MB.</p>
          </div>
        </div>
      </section>

      {/* Bio */}
      <section className="glass rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="bio" className="text-base">
            Your bio
          </Label>
          <span
            className={cn(
              'text-xs tabular-nums',
              bio.length > 280 ? 'text-destructive' : 'text-ink-muted',
            )}
          >
            {bio.length}/280
          </span>
        </div>
        <Textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={280}
          rows={3}
          placeholder="A line or quote about your ITI journey…"
          className="mt-3"
        />
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onSaveBio}
            disabled={savingBio}
            className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
          >
            {savingBio ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save bio
          </button>
        </div>
      </section>

      {/* Project */}
      <section className="glass rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold">Capstone project</h2>
        <p className="mt-1 text-sm text-ink-muted">
          One project per graduate — this shows on your public card.
        </p>
        <form onSubmit={onSaveProject} className="mt-5 grid gap-4">
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="proj-title">Title</Label>
              <span className="text-xs text-ink-muted tabular-nums">{title.length}/80</span>
            </div>
            <Input
              id="proj-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="Project name"
            />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="proj-desc">Description</Label>
              <span className="text-xs text-ink-muted tabular-nums">{description.length}/500</span>
            </div>
            <Textarea
              id="proj-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="What did you build, and why?"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="proj-link">Link (optional)</Label>
            <Input
              id="proj-link"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…"
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {data.project ? (
              <button
                type="button"
                onClick={onDeleteProject}
                disabled={deletingProject}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:border-destructive/50 hover:text-destructive disabled:pointer-events-none disabled:opacity-60"
              >
                {deletingProject ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
                Delete
              </button>
            ) : null}
            <button
              type="submit"
              disabled={savingProject}
              className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
            >
              {savingProject ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save project
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
