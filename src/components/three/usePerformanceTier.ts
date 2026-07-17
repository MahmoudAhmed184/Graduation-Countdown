import { useCallback, useState } from 'react'

export type PerformanceTier = 'high' | 'medium' | 'low'

export interface TierConfig {
  caps: number
  dust: number
  dpr: [number, number]
  effects: boolean
}

export const TIER_CONFIG: Record<PerformanceTier, TierConfig> = {
  high: { caps: 18, dust: 500, dpr: [1, 1.75], effects: true },
  medium: { caps: 10, dust: 220, dpr: [1, 1.25], effects: true },
  low: { caps: 6, dust: 0, dpr: [0.75, 1], effects: false },
}

function guessInitialTier(): PerformanceTier {
  if (typeof window === 'undefined') return 'medium'
  const memory = (navigator as { deviceMemory?: number }).deviceMemory
  const cores = navigator.hardwareConcurrency ?? 8
  const coarseSmall =
    window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 820

  if ((memory !== undefined && memory <= 4) || cores <= 4 || coarseSmall) return 'medium'
  return 'high'
}

const DEMOTE: Record<PerformanceTier, PerformanceTier> = {
  high: 'medium',
  medium: 'low',
  low: 'low',
}

/** Starts from device heuristics; `demote` is fed by drei's PerformanceMonitor. */
export function usePerformanceTier() {
  const [tier, setTier] = useState<PerformanceTier>(guessInitialTier)
  const demote = useCallback(() => setTier((t) => DEMOTE[t]), [])
  return { tier, config: TIER_CONFIG[tier], demote }
}
