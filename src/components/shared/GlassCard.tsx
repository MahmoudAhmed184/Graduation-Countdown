import { motion } from 'motion/react'

import { cn } from '#/lib/utils.ts'

type GlassCardProps = React.ComponentProps<typeof motion.div> & {
  hover?: boolean
}

export function GlassCard({ className, hover = false, ...props }: GlassCardProps) {
  return (
    <motion.div
      className={cn('glass rounded-2xl', className)}
      whileHover={hover ? { y: -4, scale: 1.01 } : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      {...props}
    />
  )
}
