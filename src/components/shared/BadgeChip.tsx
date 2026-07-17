import { cn } from '#/lib/utils.ts'

export type Track = 'open_source' | 'pd_bi' | 'ui_ux'

export const trackMeta: Record<Track, { label: string; className: string }> = {
  open_source: { label: 'Open Source', className: 'bg-track-os/15 text-track-os' },
  pd_bi: { label: 'PD & BI', className: 'bg-track-pdbi/15 text-track-pdbi' },
  ui_ux: { label: 'UI/UX', className: 'bg-track-uiux/15 text-track-uiux' },
}

export function TrackChip({ track, className }: { track: Track; className?: string }) {
  const meta = trackMeta[track]
  return (
    <span
      className={cn(
        'rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap',
        meta.className,
        className,
      )}
    >
      {meta.label}
    </span>
  )
}

export function BadgeChip({
  icon,
  label,
  className,
}: {
  icon?: string
  label: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-sm font-medium text-gold-strong dark:text-gold',
        className,
      )}
    >
      {icon ? <span aria-hidden>{icon}</span> : null}
      {label}
    </span>
  )
}
