import { useRef } from 'react'
import { useGSAP } from '@gsap/react'

import { gsap, SplitText } from '#/lib/gsap.ts'
import { cn } from '#/lib/utils.ts'

/**
 * Masked per-character rise on mount. Falls back to a plain element under
 * reduced motion — SplitText 3.13+ handles screen-reader accessibility itself.
 */
export function SplitHeadline({
  as: Tag = 'h1',
  children,
  className,
  delay = 0,
}: {
  as?: 'h1' | 'h2' | 'h3' | 'p'
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLHeadingElement | null>(null)

  useGSAP(
    () => {
      if (!ref.current) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      const split = SplitText.create(ref.current, {
        type: 'lines,chars',
        linesClass: 'overflow-y-clip pb-[0.12em] -mb-[0.12em]',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.chars, {
            yPercent: 115,
            opacity: 0,
            stagger: 0.018,
            duration: 0.85,
            ease: 'power3.out',
            delay,
          })
        },
      })
      return () => split.revert()
    },
    { scope: ref, dependencies: [delay] },
  )

  return (
    <Tag ref={ref} className={cn(className)}>
      {children}
    </Tag>
  )
}
