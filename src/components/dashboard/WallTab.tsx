import { useEffect, useRef, useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { Globe, Loader2, Lock, Search, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Label } from '#/components/ui/label.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { cn } from '#/lib/utils.ts'
import { createWallMessage, deleteMyWallMessage, searchStudents } from '#/server/student.ts'

import type { DashboardData } from './types.ts'

function errText(e: unknown) {
  const raw = e instanceof Error ? e.message : String(e)
  return raw.replace(/^(VALIDATION|FORBIDDEN|UNAUTHORIZED):\s*/, '')
}

type Candidate = Awaited<ReturnType<typeof searchStudents>>[number]

function RecipientPicker({
  selected,
  onSelect,
}: {
  selected: Candidate | null
  onSelect: (c: Candidate | null) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Candidate[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selected) return
    const q = query.trim()
    if (q.length === 0) {
      setResults([])
      return
    }
    let cancelled = false
    setLoading(true)
    const t = setTimeout(async () => {
      try {
        const rows = await searchStudents({ data: { q } })
        if (!cancelled) {
          setResults(rows)
          setOpen(true)
        }
      } catch {
        if (!cancelled) setResults([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 220)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [query, selected])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-input bg-transparent px-3 py-2 dark:bg-input/30">
        <span className="flex items-center gap-2 text-sm">
          {selected.photoUrl ? (
            <img src={selected.photoUrl} alt="" className="size-6 rounded-full object-cover" />
          ) : (
            <span className="grid size-6 place-items-center rounded-full bg-surface-sunken text-[10px] font-semibold">
              {selected.name.split(/\s+/).slice(0, 2).map((p) => p[0]).join('')}
            </span>
          )}
          <span className="font-medium">{selected.name}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            onSelect(null)
            setQuery('')
          }}
          className="text-xs font-medium text-crimson hover:underline"
        >
          Change
        </button>
      </div>
    )
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search a graduate by name…"
          className="h-9 w-full rounded-md border border-input bg-transparent pr-3 pl-9 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        />
        {loading ? (
          <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : null}
      </div>
      {open && results.length > 0 ? (
        <ul className="glass absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-border p-1.5 shadow-xl">
          {results.map((r) => (
            <li key={r.slug}>
              <button
                type="button"
                onClick={() => {
                  onSelect(r)
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-sunken"
              >
                {r.photoUrl ? (
                  <img src={r.photoUrl} alt="" className="size-7 rounded-full object-cover" />
                ) : (
                  <span className="grid size-7 place-items-center rounded-full bg-surface-sunken text-[10px] font-semibold">
                    {r.name.split(/\s+/).slice(0, 2).map((p) => p[0]).join('')}
                  </span>
                )}
                <span className="font-medium">{r.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export function WallTab({ data }: { data: DashboardData }) {
  const router = useRouter()
  const [recipient, setRecipient] = useState<Candidate | null>(null)
  const [message, setMessage] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [sending, setSending] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function onSend(e: React.FormEvent) {
    e.preventDefault()
    if (!recipient?.slug) {
      toast.error('Pick a recipient first')
      return
    }
    setSending(true)
    try {
      await createWallMessage({
        data: { recipientSlug: recipient.slug, message, isPublic },
      })
      setRecipient(null)
      setMessage('')
      setIsPublic(true)
      await router.invalidate()
      toast.success('Message sent 💌')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setSending(false)
    }
  }

  async function onDelete(id: string) {
    setDeletingId(id)
    try {
      await deleteMyWallMessage({ data: { id } })
      await router.invalidate()
      toast.success('Message deleted')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="grid gap-6">
      {/* Compose */}
      <section className="glass rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold">Sign someone's wall</h2>
        <form onSubmit={onSend} className="mt-5 grid gap-4">
          <div className="grid gap-2">
            <Label>Recipient</Label>
            <RecipientPicker selected={recipient} onSelect={setRecipient} />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="wall-msg">Message</Label>
              <span
                className={cn(
                  'text-xs tabular-nums',
                  message.length > 500 ? 'text-destructive' : 'text-ink-muted',
                )}
              >
                {message.length}/500
              </span>
            </div>
            <Textarea
              id="wall-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Leave a yearbook signing…"
            />
          </div>
          <div className="grid gap-2">
            <Label>Visibility</Label>
            <div className="inline-flex w-fit rounded-full border border-border p-1">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  isPublic ? 'facet-crimson shadow-sm' : 'text-ink-muted hover:text-ink',
                )}
              >
                <Globe className="size-3.5" /> Public
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                  !isPublic ? 'facet-crimson shadow-sm' : 'text-ink-muted hover:text-ink',
                )}
              >
                <Lock className="size-3.5" /> Private
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              {isPublic
                ? 'Shows on their public graduation card for everyone.'
                : 'Only the recipient sees this, in their dashboard.'}
            </p>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
            >
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send
            </button>
          </div>
        </form>
      </section>

      {/* Received */}
      <section>
        <h3 className="font-display text-lg font-semibold">
          Received <span className="text-ink-muted">({data.messagesReceived.length})</span>
        </h3>
        {data.messagesReceived.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No messages yet — they'll appear here.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {data.messagesReceived.map((m) => (
              <div key={m.id} className="glass rounded-2xl p-5">
                <div className="mb-2 flex items-center gap-2">
                  {m.isPublic ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-sunken px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                      <Globe className="size-3" /> Public
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[11px] font-medium text-gold-strong dark:text-gold">
                      <Lock className="size-3" /> Private
                    </span>
                  )}
                </div>
                <p className="text-pretty">{m.message}</p>
                <div className="mt-3 flex items-center gap-2 text-sm">
                  {m.author.photoUrl ? (
                    <img src={m.author.photoUrl} alt="" className="size-6 rounded-full object-cover" />
                  ) : null}
                  {m.author.slug ? (
                    <Link
                      to="/graduate/$slug"
                      params={{ slug: m.author.slug }}
                      className="font-semibold text-crimson hover:underline"
                    >
                      {m.author.name}
                    </Link>
                  ) : (
                    <span className="font-semibold">{m.author.name}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sent */}
      <section>
        <h3 className="font-display text-lg font-semibold">
          Sent <span className="text-ink-muted">({data.messagesWritten.length})</span>
        </h3>
        {data.messagesWritten.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">You haven't signed anyone's wall yet.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {data.messagesWritten.map((m) => (
              <div key={m.id} className="glass rounded-2xl p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-muted">
                    To{' '}
                    {m.recipient.slug ? (
                      <Link
                        to="/graduate/$slug"
                        params={{ slug: m.recipient.slug }}
                        className="font-semibold text-crimson hover:underline"
                      >
                        {m.recipient.name}
                      </Link>
                    ) : (
                      <span className="font-semibold text-ink">{m.recipient.name}</span>
                    )}
                    {m.isPublic ? null : (
                      <span className="ml-1.5 inline-flex items-center gap-1 align-middle text-gold-strong dark:text-gold">
                        <Lock className="size-3" />
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    aria-label="Delete message"
                    onClick={() => onDelete(m.id)}
                    disabled={deletingId === m.id}
                    className="text-ink-muted transition-colors hover:text-destructive disabled:opacity-50"
                  >
                    {deletingId === m.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4" />
                    )}
                  </button>
                </div>
                <p className="text-pretty">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
