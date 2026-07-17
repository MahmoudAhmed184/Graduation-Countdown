import { useEffect, useState } from 'react'

import { useCountdown } from '#/lib/countdown/useCountdown.ts'
import { playSfx } from '#/lib/sound/sound.ts'

import { CountdownUnit } from './CountdownUnit.tsx'

export function Countdown({
  targetMs,
  serverNow,
  onComplete,
}: {
  targetMs: number
  serverNow: number
  onComplete?: () => void
}) {
  const parts = useCountdown(targetMs, serverNow, onComplete)

  // heartbeat ticks through the final ten seconds
  useEffect(() => {
    if (parts.totalMs > 0 && parts.totalMs <= 10500) playSfx('tick')
  }, [parts.seconds, parts.totalMs])

  // screen-reader summary, updated once a minute instead of every second
  const [announcement, setAnnouncement] = useState('')
  useEffect(() => {
    setAnnouncement(
      `${Number(parts.days)} days, ${Number(parts.hours)} hours and ${Number(parts.minutes)} minutes until graduation`,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parts.days, parts.hours, parts.minutes])

  return (
    <div data-countdown>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <CountdownUnit value={parts.days} label="Days" />
        <CountdownUnit value={parts.hours} label="Hours" />
        <CountdownUnit value={parts.minutes} label="Minutes" />
        <CountdownUnit value={parts.seconds} label="Seconds" />
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
