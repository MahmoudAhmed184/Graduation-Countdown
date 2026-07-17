import { AnimatedDigit } from './AnimatedDigit.tsx'

export function CountdownUnit({ value, label }: { value: string; label: string }) {
  return (
    <div className="glass flex flex-col items-center gap-1 rounded-2xl px-4 py-5 sm:px-6 sm:py-6">
      <span className="font-numeric text-5xl font-medium tabular-nums sm:text-6xl md:text-7xl">
        {value.split('').map((digit, i) => (
          <AnimatedDigit key={`${value.length}-${i}`} digit={digit} />
        ))}
      </span>
      <span className="text-xs font-semibold tracking-[0.22em] text-ink-muted uppercase sm:text-sm">
        {label}
      </span>
    </div>
  )
}
