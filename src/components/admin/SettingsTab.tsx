import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { CalendarClock, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { updateSiteSettings } from '#/server/admin.ts'

import { cairoInputToIso, errText, formatCairo, isoToCairoInput } from './shared.ts'

export function SettingsTab({
  settings,
  onSaved,
}: {
  settings: { graduationDate: string; intakeName: string; welcomeMessage: string }
  onSaved: () => void | Promise<void>
}) {
  const router = useRouter()
  const [intakeName, setIntakeName] = useState(settings.intakeName)
  const [welcomeMessage, setWelcomeMessage] = useState(settings.welcomeMessage)
  const [localDate, setLocalDate] = useState(() => isoToCairoInput(settings.graduationDate))
  const [saving, setSaving] = useState(false)

  const previewIso = localDate ? safeIso(localDate) : null

  async function onSave() {
    if (!previewIso) {
      toast.error('Enter a valid graduation date and time')
      return
    }
    setSaving(true)
    try {
      await updateSiteSettings({
        data: {
          graduationDate: previewIso,
          intakeName: intakeName.trim(),
          welcomeMessage: welcomeMessage.trim(),
        },
      })
      await router.invalidate()
      await onSaved()
      toast.success('Settings saved — the public countdown now targets this date')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-8 max-w-2xl space-y-8">
      <div className="glass space-y-6 rounded-2xl p-6">
        <div className="space-y-2">
          <Label htmlFor="intake">Intake name</Label>
          <Input
            id="intake"
            value={intakeName}
            onChange={(e) => setIntakeName(e.target.value)}
            maxLength={120}
            placeholder="ITI Intake 45 — Class of 2026"
          />
          <p className="text-xs text-ink-muted">Shown as the badge above the landing headline.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="welcome">Welcome message</Label>
          <Textarea
            id="welcome"
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            maxLength={400}
            rows={3}
            placeholder="The countdown to the cap toss has begun."
          />
          <p className="text-xs text-ink-muted">{welcomeMessage.trim().length}/400</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="grad-date">Graduation date &amp; time (Africa/Cairo)</Label>
          <Input
            id="grad-date"
            type="datetime-local"
            value={localDate}
            onChange={(e) => setLocalDate(e.target.value)}
            className="w-full"
          />
          <div className="mt-1 flex items-start gap-2 rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-crimson" />
            <span className="text-ink-muted">
              Countdown will target:{' '}
              <span className="text-ink">
                {previewIso ? formatCairo(previewIso) : 'invalid date'}
              </span>
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            This date drives the live public countdown on the landing page.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save settings
          </button>
        </div>
      </div>
    </div>
  )
}

function safeIso(local: string): string | null {
  try {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null
    const iso = cairoInputToIso(local)
    return Number.isNaN(Date.parse(iso)) ? null : iso
  } catch {
    return null
  }
}
