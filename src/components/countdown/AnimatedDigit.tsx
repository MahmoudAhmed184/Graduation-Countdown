import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

export function AnimatedDigit({ digit }: { digit: string }) {
  const reducedMotion = useReducedMotion()

  return (
    <span
      data-digit
      className="relative inline-block h-[1.15em] w-[0.64em] overflow-hidden"
      style={{ perspective: 400 }}
      aria-hidden
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={digit}
          initial={
            reducedMotion ? { opacity: 0 } : { y: '65%', opacity: 0, rotateX: 45, filter: 'blur(3px)' }
          }
          animate={{ y: 0, opacity: 1, rotateX: 0, filter: 'blur(0px)' }}
          exit={
            reducedMotion ? { opacity: 0 } : { y: '-65%', opacity: 0, rotateX: -45, filter: 'blur(3px)' }
          }
          transition={
            reducedMotion ? { duration: 0.1 } : { type: 'spring', stiffness: 320, damping: 26 }
          }
          className="absolute inset-0 flex items-center justify-center"
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
