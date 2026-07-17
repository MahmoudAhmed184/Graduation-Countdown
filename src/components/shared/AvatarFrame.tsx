import { cn } from '#/lib/utils.ts'

const DIAMOND_CLIP =
  'polygon(18% 0, 82% 0, 100% 18%, 100% 82%, 82% 100%, 18% 100%, 0 82%, 0 18%)'

/** Diamond-cornered photo frame with a faceted crimson rim — the ITI motif. */
export function AvatarFrame({
  src,
  alt,
  className,
}: {
  src: string | null
  alt: string
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <div className="facet-crimson absolute -inset-1" style={{ clipPath: DIAMOND_CLIP }} />
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="relative size-full object-cover"
          style={{ clipPath: DIAMOND_CLIP }}
        />
      ) : (
        <div
          className="relative grid size-full place-items-center bg-surface-sunken font-display text-3xl text-ink-muted"
          style={{ clipPath: DIAMOND_CLIP }}
        >
          {alt
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')}
        </div>
      )}
    </div>
  )
}
