/**
 * Static hero backdrop: SSR fallback while the 3D scene lazy-loads, the
 * reduced-motion experience, and the no-WebGL final state.
 */
export function HeroPoster() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* base wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-surface-sunken via-surface to-surface" />

      {/* diamond lattice, fading toward the bottom */}
      <div
        className="diamond-band absolute inset-0 opacity-70"
        style={{
          maskImage: 'linear-gradient(to bottom, black 20%, transparent 75%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 20%, transparent 75%)',
        }}
      />

      {/* ambient glow blobs */}
      <div
        className="animate-float absolute -top-32 left-1/2 h-[34rem] w-[110vw] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(ellipse at center, var(--glow), transparent 65%)' }}
      />
      <div
        className="animate-float absolute top-1/3 -left-40 size-[26rem] rounded-full opacity-70 blur-3xl [animation-delay:-3s]"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in oklab, var(--gold) 30%, transparent), transparent 70%)',
        }}
      />
      <div
        className="animate-float absolute top-1/4 -right-40 size-[30rem] rounded-full opacity-60 blur-3xl [animation-delay:-5s]"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in oklab, var(--crimson) 25%, transparent), transparent 70%)',
        }}
      />

      {/* vignette to seat the content */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 120% 90% at 50% 40%, transparent 55%, color-mix(in oklab, var(--surface) 85%, transparent))',
        }}
      />
    </div>
  )
}
