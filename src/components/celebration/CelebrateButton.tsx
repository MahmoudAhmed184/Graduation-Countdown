import { useRef } from 'react'
import { PartyPopper } from 'lucide-react'
import { motion } from 'motion/react'

import { burstConfetti } from '#/lib/celebration/particles.ts'
import { playSfx } from '#/lib/sound/sound.ts'
import { useTheme } from '#/lib/theme/ThemeProvider.tsx'
import { cn } from '#/lib/utils.ts'

/**
 * The on-demand, spam-safe light celebration for graduation cards:
 * two side bursts, throttled to one per second.
 */
export function CelebrateButton({ className }: { className?: string }) {
  const { resolved } = useTheme()
  const lastFired = useRef(0)

  const onClick = () => {
    const now = Date.now()
    if (now - lastFired.current < 1000) return
    lastFired.current = now
    playSfx('horn')
    void burstConfetti(resolved)
  }

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      whileHover={{ scale: 1.04 }}
      className={cn(
        'facet-crimson animate-pulse-glow inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold shadow-lg',
        className,
      )}
    >
      <PartyPopper className="size-5" aria-hidden />
      Celebrate
    </motion.button>
  )
}
