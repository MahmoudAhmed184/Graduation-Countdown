import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import { getMemories } from '#/server/public.ts'

export const Route = createFileRoute('/memories')({
  loader: () => getMemories({ data: { limit: 60 } }),
  component: MemoriesPage,
})

interface Memory {
  id: string
  imageUrl: string
  caption: string
  uploader: { name: string }
}

function Lightbox({ memory, onClose }: { memory: Memory; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={memory.caption}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute top-6 right-6 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="size-5" />
      </button>
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="max-w-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={memory.imageUrl}
          alt={memory.caption}
          className="max-h-[72vh] w-full rounded-2xl object-contain shadow-2xl"
        />
        <div className="mt-4 text-center text-white">
          <p className="text-lg text-pretty">{memory.caption}</p>
          <p className="mt-1 text-sm text-white/60">shared by {memory.uploader.name}</p>
        </div>
      </motion.div>
    </motion.div>
  )
}

function MemoriesPage() {
  const memories = Route.useLoaderData()
  const [active, setActive] = useState<Memory | null>(null)
  const reducedMotion = useReducedMotion()

  return (
    <div className="mx-auto max-w-6xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        The gallery
      </p>
      <SplitHeadline className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Our story in <span className="text-foil">frames</span>.
      </SplitHeadline>
      <p className="mt-4 max-w-xl text-ink-muted">
        Nine months of labs, deadlines, iftars, and inside jokes — captured by the people who
        lived them.
      </p>

      {memories.length === 0 ? (
        <p className="mt-16 text-center text-ink-muted">
          No memories shared yet — sign in to upload the first frame.
        </p>
      ) : (
        <div className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
          {memories.map((memory, i) => (
            <motion.figure
              key={memory.id}
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: Math.min((i % 6) * 0.05, 0.25), ease: 'easeOut' }}
              className="group mb-5 break-inside-avoid"
            >
              <button
                type="button"
                onClick={() => setActive(memory)}
                className="block w-full overflow-hidden rounded-2xl border border-glass-line text-left shadow-md"
              >
                <img
                  src={memory.imageUrl}
                  alt={memory.caption}
                  loading="lazy"
                  className="w-full bg-surface-sunken object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </button>
              <figcaption className="mt-2 px-1 text-sm text-ink-muted">{memory.caption}</figcaption>
            </motion.figure>
          ))}
        </div>
      )}

      <AnimatePresence>
        {active ? <Lightbox memory={active} onClose={() => setActive(null)} /> : null}
      </AnimatePresence>
    </div>
  )
}
