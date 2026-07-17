import { useEffect, useMemo, useRef, useState } from 'react'

export interface CountdownParts {
  days: string
  hours: string
  minutes: string
  seconds: string
  totalMs: number
  isComplete: boolean
}

function partsAt(now: number, targetMs: number): CountdownParts {
  const totalMs = Math.max(0, targetMs - now)
  const totalSeconds = Math.floor(totalMs / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    totalMs,
    isComplete: totalMs === 0,
  }
}

/**
 * Drift-corrected countdown synced to the server clock.
 *
 * @param targetMs   graduation moment (epoch ms)
 * @param serverNow  server epoch ms captured at SSR — the first render uses it
 *                   directly so server and client hydrate identical digits, and
 *                   all subsequent ticks apply the client-clock offset.
 */
export function useCountdown(targetMs: number, serverNow: number, onComplete?: () => void) {
  const [parts, setParts] = useState(() => partsAt(serverNow, targetMs))
  const completedRef = useRef(parts.isComplete)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  // one stable offset per mount: corrected now = Date.now() + offset
  const offset = useMemo(() => serverNow - Date.now(), [serverNow])

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    let cancelled = false

    const tick = () => {
      if (cancelled) return
      const now = Date.now() + offset
      const next = partsAt(now, targetMs)
      setParts(next)
      if (next.isComplete) {
        if (!completedRef.current) {
          completedRef.current = true
          onCompleteRef.current?.()
        }
        return
      }
      // align to the next true second boundary — no cumulative drift
      timeout = setTimeout(tick, 1000 - (now % 1000))
    }

    tick()

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timeout)
        tick()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [targetMs, offset])

  return parts
}
