import { cn } from '#/lib/utils.ts'

export function GoldButton({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'facet-gold rounded-xl px-6 py-2.5 font-semibold shadow-lg transition-transform',
        'hover:scale-[1.03] active:scale-95',
        className,
      )}
      {...props}
    />
  )
}
