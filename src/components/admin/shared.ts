import type { listUsers } from '#/server/admin.ts'
import type { getBadgeTypes } from '#/server/instructor.ts'

export type AdminUser = Awaited<ReturnType<typeof listUsers>>[number]
export type AdminBadgeType = Awaited<ReturnType<typeof getBadgeTypes>>[number]

/** Strip the `VALIDATION:/FORBIDDEN:/UNAUTHORIZED:` prefix our server fns use. */
export function errText(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e)
  return raw.replace(/^(VALIDATION|FORBIDDEN|UNAUTHORIZED):\s*/, '')
}

const cairoFormat = new Intl.DateTimeFormat('en', {
  dateStyle: 'full',
  timeStyle: 'short',
  timeZone: 'Africa/Cairo',
})

/** Human-readable Africa/Cairo rendering of a UTC instant. */
export function formatCairo(iso: string): string {
  return `${cairoFormat.format(new Date(iso))} · Cairo`
}

/** Offset (localTime − UTC) of Africa/Cairo at the given instant, in ms. */
function cairoOffsetMs(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date)
  const map: Record<string, string> = {}
  for (const p of parts) map[p.type] = p.value
  const hour = map.hour === '24' ? '00' : map.hour
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(hour),
    Number(map.minute),
    Number(map.second),
  )
  return asUtc - date.getTime()
}

/** UTC ISO → `YYYY-MM-DDTHH:mm` Cairo wall-clock for a `datetime-local` input. */
export function isoToCairoInput(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso))
  const map: Record<string, string> = {}
  for (const p of parts) map[p.type] = p.value
  const hour = map.hour === '24' ? '00' : map.hour
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`
}

/** `YYYY-MM-DDTHH:mm` Cairo wall-clock → UTC ISO string. */
export function cairoInputToIso(local: string): string {
  const [datePart, timePart] = local.split('T')
  const [y, mo, da] = datePart.split('-').map(Number)
  const [h, mi] = timePart.split(':').map(Number)
  const guessUtc = Date.UTC(y, mo - 1, da, h, mi)
  const offset = cairoOffsetMs(new Date(guessUtc))
  return new Date(guessUtc - offset).toISOString()
}
