import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import {
  Ban,
  CheckCircle2,
  FileUp,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Send,
  UploadCloud,
} from 'lucide-react'
import { toast } from 'sonner'

import { AvatarFrame } from '#/components/shared/AvatarFrame.tsx'
import { TrackChip } from '#/components/shared/BadgeChip.tsx'
import type { Track } from '#/components/shared/BadgeChip.tsx'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#/components/ui/table.tsx'
import { TRACKS } from '#/db/schema.ts'
import type { Role } from '#/db/schema.ts'
import { cn } from '#/lib/utils.ts'
import { createUser, importUsersCsv, listUsers, sendInvites, setUserActive, updateUser } from '#/server/admin.ts'

import type { AdminUser } from './shared.ts'
import { errText } from './shared.ts'

const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  instructor: 'Instructor',
  student: 'Student',
}

const ROLE_BADGE: Record<Role, string> = {
  admin: 'bg-crimson/15 text-crimson',
  instructor: 'bg-gold/15 text-gold-strong dark:text-gold',
  student: 'bg-surface-sunken text-ink-muted',
}

export function UsersTab({
  initialUsers,
  onUsersChanged,
}: {
  initialUsers: AdminUser[]
  onUsersChanged: () => void | Promise<void>
}) {
  const router = useRouter()
  const [users, setUsers] = useState(initialUsers)
  const [loading, setLoading] = useState(false)

  const [q, setQ] = useState('')
  const [role, setRole] = useState<'all' | Role>('all')
  const [track, setTrack] = useState<'all' | Track>('all')
  const [includeInactive, setIncludeInactive] = useState(false)

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [inviting, setInviting] = useState(false)

  const [userDialog, setUserDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; user: AdminUser } | null
  >(null)
  const [importOpen, setImportOpen] = useState(false)

  // Debounced re-query whenever a filter changes.
  const first = useRef(true)
  useEffect(() => {
    const handle = setTimeout(async () => {
      setLoading(true)
      try {
        const rows = await listUsers({
          data: {
            q: q.trim() || undefined,
            role: role === 'all' ? undefined : role,
            track: track === 'all' ? undefined : track,
            includeInactive,
          },
        })
        setUsers(rows)
      } catch (err) {
        toast.error(errText(err))
      } finally {
        setLoading(false)
      }
    }, first.current ? 0 : 250)
    first.current = false
    return () => clearTimeout(handle)
  }, [q, role, track, includeInactive])

  async function reload() {
    const rows = await listUsers({
      data: {
        q: q.trim() || undefined,
        role: role === 'all' ? undefined : role,
        track: track === 'all' ? undefined : track,
        includeInactive,
      },
    })
    setUsers(rows)
    await router.invalidate()
    await onUsersChanged()
  }

  const allSelected = users.length > 0 && users.every((u) => selected.has(u.id))
  const someSelected = selected.size > 0

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(users.map((u) => u.id)))
  }
  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function invite(ids: string[]) {
    if (ids.length === 0) return
    setInviting(true)
    try {
      const res = await sendInvites({ data: { userIds: ids } })
      if (res.sent > 0) toast.success(`Sent ${res.sent} invite${res.sent === 1 ? '' : 's'}`)
      if (res.failed.length > 0) {
        toast.error(`${res.failed.length} failed: ${res.failed.map((f) => f.email).join(', ')}`)
      }
      setSelected(new Set())
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setInviting(false)
    }
  }

  async function toggleActive(u: AdminUser) {
    try {
      await setUserActive({ data: { id: u.id, isActive: !u.isActive } })
      toast.success(u.isActive ? `Deactivated ${u.name}` : `Reactivated ${u.name}`)
      await reload()
    } catch (err) {
      toast.error(errText(err))
    }
  }

  const selectedList = useMemo(() => [...selected], [selected])

  return (
    <div className="mt-8 space-y-5">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[16rem] flex-1">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or email…"
            className="h-10 w-full rounded-full border border-input bg-transparent pr-4 pl-10 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </div>

        <Select value={role} onValueChange={(v) => setRole(v as 'all' | Role)}>
          <SelectTrigger className="w-[10rem]">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="student">Students</SelectItem>
            <SelectItem value="instructor">Instructors</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>

        <Select value={track} onValueChange={(v) => setTrack(v as 'all' | Track)}>
          <SelectTrigger className="w-[10rem]">
            <SelectValue placeholder="Track" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tracks</SelectItem>
            <SelectItem value="open_source">Open Source</SelectItem>
            <SelectItem value="pd_bi">PD &amp; BI</SelectItem>
            <SelectItem value="ui_ux">UI/UX</SelectItem>
          </SelectContent>
        </Select>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted select-none">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="size-4 accent-crimson"
          />
          Include inactive
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setUserDialog({ mode: 'create' })}
          className="facet-crimson inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95"
        >
          <Plus className="size-4" /> New user
        </button>
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-sunken"
        >
          <FileUp className="size-4" /> Import CSV
        </button>
        <button
          type="button"
          onClick={() => invite(selectedList)}
          disabled={!someSelected || inviting}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-sunken disabled:pointer-events-none disabled:opacity-50"
        >
          {inviting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          Send invites{someSelected ? ` (${selected.size})` : ''}
        </button>
        {loading ? <Loader2 className="size-4 animate-spin text-ink-muted" /> : null}
      </div>

      {/* table */}
      <div className="glass overflow-x-auto rounded-2xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="size-4 accent-crimson"
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Track</TableHead>
              <TableHead>Card</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-ink-muted">
                  No users match these filters.
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id} className={cn(!u.isActive && 'opacity-60')}>
                  <TableCell>
                    <input
                      type="checkbox"
                      aria-label={`Select ${u.name}`}
                      checked={selected.has(u.id)}
                      onChange={() => toggleOne(u.id)}
                      className="size-4 accent-crimson"
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <AvatarFrame src={null} alt={u.name} className="size-8 shrink-0" />
                      <span className="font-medium whitespace-nowrap">{u.name}</span>
                      {u.role === 'student' ? (
                        <span className="text-xs text-ink-muted">
                          {u.badgeCount} badge{u.badgeCount === 1 ? '' : 's'}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-ink-muted">{u.email}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-medium',
                        ROLE_BADGE[u.role],
                      )}
                    >
                      {ROLE_LABEL[u.role]}
                    </span>
                  </TableCell>
                  <TableCell>
                    {u.track ? <TrackChip track={u.track} className="text-xs" /> : <span className="text-ink-muted">—</span>}
                  </TableCell>
                  <TableCell>
                    {u.role === 'student' && u.slug ? (
                      <Link
                        to="/graduate/$slug"
                        params={{ slug: u.slug }}
                        className="text-sm font-medium text-crimson hover:underline"
                      >
                        /{u.slug}
                      </Link>
                    ) : (
                      <span className="text-ink-muted">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {u.isActive ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                        <Ban className="size-3.5" /> Inactive
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Actions for ${u.name}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setUserDialog({ mode: 'edit', user: u })}>
                          <Pencil className="size-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => invite([u.id])} disabled={!u.isActive}>
                          <Mail className="size-4" /> Send invite
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => toggleActive(u)}
                        >
                          {u.isActive ? <Ban className="size-4" /> : <CheckCircle2 className="size-4" />}
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {userDialog ? (
        <UserFormDialog
          key={userDialog.mode === 'edit' ? userDialog.user.id : 'create'}
          initial={userDialog.mode === 'edit' ? userDialog.user : null}
          onClose={() => setUserDialog(null)}
          onSaved={reload}
        />
      ) : null}

      {importOpen ? (
        <ImportCsvDialog onClose={() => setImportOpen(false)} onImported={reload} />
      ) : null}
    </div>
  )
}

/* ---------------- Create / edit shared form ---------------- */

function UserFormDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminUser | null
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const isEdit = !!initial
  const [name, setName] = useState(initial?.name ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [role, setRole] = useState<Role>(initial?.role ?? 'student')
  const [track, setTrack] = useState<Track | ''>(initial?.track ?? '')
  const [saving, setSaving] = useState(false)

  // Mirror the server refinement: admins have no track; others require one.
  const needsTrack = role !== 'admin'
  const valid =
    name.trim().length > 0 &&
    /.+@.+\..+/.test(email.trim()) &&
    (needsTrack ? !!track : true)

  async function onSubmit() {
    setSaving(true)
    try {
      const trackValue = role === 'admin' ? null : (track || null)
      if (isEdit) {
        await updateUser({
          data: { id: initial.id, name: name.trim(), email: email.trim(), role, track: trackValue },
        })
      } else {
        await createUser({
          data: { name: name.trim(), email: email.trim(), role, track: trackValue },
        })
      }
      await onSaved()
      toast.success(isEdit ? 'User updated' : 'User created')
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
          <DialogTitle>{isEdit ? 'Edit user' : 'New user'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update this account. Student public URLs never change.'
              : 'Create an account. Students get a permanent public card URL automatically.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="u-name">Full name</Label>
            <Input id="u-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-email">Email</Label>
            <Input
              id="u-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@iti.test"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={role}
                onValueChange={(v) => {
                  const next = v as Role
                  setRole(next)
                  if (next === 'admin') setTrack('')
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Track</Label>
              <Select
                value={track || undefined}
                onValueChange={(v) => setTrack(v as Track)}
                disabled={!needsTrack}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={needsTrack ? 'Select track' : 'Not applicable'} />
                </SelectTrigger>
                <SelectContent>
                  {TRACKS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t === 'open_source' ? 'Open Source' : t === 'pd_bi' ? 'PD & BI' : 'UI/UX'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {needsTrack && !track ? (
            <p className="text-xs text-ink-muted">
              {role === 'student' ? 'Students' : 'Instructors'} must belong to a track.
            </p>
          ) : null}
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
            className="facet-crimson inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            {isEdit ? 'Save changes' : 'Create user'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------- CSV import ---------------- */

type ImportReport = Awaited<ReturnType<typeof importUsersCsv>>

function ImportCsvDialog({
  onClose,
  onImported,
}: {
  onClose: () => void
  onImported: () => void | Promise<void>
}) {
  const [csv, setCsv] = useState('')
  const [importing, setImporting] = useState(false)
  const [report, setReport] = useState<ImportReport | null>(null)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCsv(await file.text())
  }

  async function onImport() {
    setImporting(true)
    try {
      const res = await importUsersCsv({ data: { csv } })
      setReport(res)
      if (res.created > 0) await onImported()
      toast.success(`Imported ${res.created} user${res.created === 1 ? '' : 's'}`)
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setImporting(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import users from CSV</DialogTitle>
          <DialogDescription>
            Header row required: <code className="text-ink">name,email,role,track</code> (leave
            track empty for admins). Duplicate emails are skipped, not errors.
          </DialogDescription>
        </DialogHeader>

        {report ? (
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="glass flex-1 rounded-xl p-4 text-center">
                <p className="font-display text-3xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                  {report.created}
                </p>
                <p className="text-sm text-ink-muted">Created</p>
              </div>
              <div className="glass flex-1 rounded-xl p-4 text-center">
                <p className="font-display text-3xl font-semibold tabular-nums">
                  {report.skipped.length}
                </p>
                <p className="text-sm text-ink-muted">Skipped</p>
              </div>
            </div>
            {report.skipped.length > 0 ? (
              <div className="max-h-56 overflow-y-auto rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Line</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.skipped.map((s, i) => (
                      <TableRow key={i}>
                        <TableCell className="tabular-nums">{s.line}</TableCell>
                        <TableCell className="text-ink-muted">{s.email ?? '—'}</TableCell>
                        <TableCell>{s.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}
            <DialogFooter>
              <button
                type="button"
                onClick={onClose}
                className="facet-crimson rounded-xl px-5 py-2 text-sm font-semibold shadow-md"
              >
                Done
              </button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm text-ink-muted transition-colors hover:border-crimson/50 hover:text-ink">
              <UploadCloud className="size-4" />
              Choose a .csv file
              <input type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
            </label>
            <Textarea
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              rows={8}
              placeholder={'name,email,role,track\nAda Lovelace,ada@iti.test,student,open_source'}
              className="font-mono text-xs"
            />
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
                onClick={onImport}
                disabled={importing || csv.trim().length === 0}
                className="facet-crimson inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
              >
                {importing ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
                Import
              </button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
