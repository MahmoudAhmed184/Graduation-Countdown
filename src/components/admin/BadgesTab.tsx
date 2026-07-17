import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '#/components/ui/tooltip.tsx'
import { createBadgeType, deleteBadgeType, updateBadgeType } from '#/server/admin.ts'

import type { AdminBadgeType } from './shared.ts'
import { errText } from './shared.ts'

export function BadgesTab({
  badges,
  onChanged,
}: {
  badges: AdminBadgeType[]
  onChanged: () => void | Promise<void>
}) {
  const [dialog, setDialog] = useState<{ mode: 'create' } | { mode: 'edit'; badge: AdminBadgeType } | null>(
    null,
  )

  return (
    <div className="mt-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <BadgeCard
            key={badge.id}
            badge={badge}
            onEdit={() => setDialog({ mode: 'edit', badge })}
            onChanged={onChanged}
          />
        ))}

        <button
          type="button"
          onClick={() => setDialog({ mode: 'create' })}
          className="flex min-h-[9rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-ink-muted transition-colors hover:border-gold/50 hover:text-ink"
        >
          <Plus className="size-6" />
          <span className="font-medium">New badge type</span>
        </button>
      </div>

      {dialog ? (
        <BadgeFormDialog
          key={dialog.mode === 'edit' ? dialog.badge.id : 'create'}
          initial={dialog.mode === 'edit' ? dialog.badge : null}
          onClose={() => setDialog(null)}
          onSaved={onChanged}
        />
      ) : null}
    </div>
  )
}

function BadgeCard({
  badge,
  onEdit,
  onChanged,
}: {
  badge: AdminBadgeType
  onEdit: () => void
  onChanged: () => void | Promise<void>
}) {
  const [deleting, setDeleting] = useState(false)
  const locked = badge.awardCount > 0

  async function onDelete() {
    setDeleting(true)
    try {
      await deleteBadgeType({ data: { id: badge.id } })
      await onChanged()
      toast.success(`Deleted “${badge.name}”`)
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="glass flex flex-col rounded-2xl p-5">
      <div className="flex items-start gap-3">
        <span className="text-3xl" aria-hidden>
          {badge.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold">{badge.name}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {badge.awardCount} award{badge.awardCount === 1 ? '' : 's'}
          </p>
        </div>
      </div>
      <p className="mt-3 flex-1 text-sm text-ink-muted">{badge.description}</p>
      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <Pencil className="size-3.5" />
          Edit
        </button>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={locked || deleting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:border-destructive/50 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  Delete
                </button>
              </span>
            </TooltipTrigger>
            {locked ? (
              <TooltipContent>Awarded badges can’t be deleted</TooltipContent>
            ) : null}
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

function BadgeFormDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminBadgeType | null
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const router = useRouter()
  const [name, setName] = useState(initial?.name ?? '')
  const [icon, setIcon] = useState(initial?.icon ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [saving, setSaving] = useState(false)

  const isEdit = !!initial
  const iconLen = [...icon.trim()].length
  const valid =
    name.trim().length > 0 && iconLen >= 1 && iconLen <= 4 && description.trim().length > 0

  async function onSubmit() {
    setSaving(true)
    try {
      if (isEdit) {
        await updateBadgeType({
          data: { id: initial.id, name: name.trim(), icon: icon.trim(), description: description.trim() },
        })
      } else {
        await createBadgeType({
          data: { name: name.trim(), icon: icon.trim(), description: description.trim() },
        })
      }
      await router.invalidate()
      await onSaved()
      toast.success(isEdit ? 'Badge type updated' : 'Badge type created')
      onClose()
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit badge type' : 'New badge type'}</DialogTitle>
          <DialogDescription>
            Badges recognize outstanding work; instructors award them to their students.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <div className="space-y-2">
              <Label htmlFor="badge-name">Name</Label>
              <Input
                id="badge-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="Best Project"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="badge-icon">Icon</Label>
              <Input
                id="badge-icon"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="text-center text-xl"
                placeholder="🏆"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="badge-desc">Description</Label>
            <Textarea
              id="badge-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              rows={3}
              placeholder="Awarded for the standout capstone project of the cohort."
            />
          </div>
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={saving || !valid}
            className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            {isEdit ? 'Save changes' : 'Create badge'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
