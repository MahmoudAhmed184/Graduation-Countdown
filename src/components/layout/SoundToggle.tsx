import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

import { useSoundStore } from '#/lib/sound/sound.ts'

export function SoundToggle() {
  const enabled = useSoundStore((s) => s.enabled)
  const toggle = useSoundStore((s) => s.toggle)

  // cookie state is client-only; render the default (muted) icon until mounted
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const showOn = mounted && enabled

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={showOn ? 'Mute sounds' : 'Enable sounds'}
      className="grid size-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
    >
      {showOn ? <Volume2 className="size-4.5" /> : <VolumeX className="size-4.5" />}
    </button>
  )
}
