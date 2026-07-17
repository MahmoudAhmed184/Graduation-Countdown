import { Moon, Sun } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { playSfx } from '#/lib/sound/sound.ts'
import { useTheme } from '#/lib/theme/ThemeProvider.tsx'

export function ThemeToggle() {
  const { resolved, setTheme } = useTheme()
  const reducedMotion = useReducedMotion()

  const onClick = (event: React.MouseEvent) => {
    playSfx('click')
    const next = resolved === 'dark' ? 'light' : 'dark'
    const apply = () => setTheme(next)

    if (!document.startViewTransition || reducedMotion) {
      apply()
      return
    }

    const x = event.clientX
    const y = event.clientY
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const transition = document.startViewTransition(apply)
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        },
        {
          duration: 550,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative grid size-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={resolved}
          initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="grid place-items-center"
        >
          {resolved === 'dark' ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
