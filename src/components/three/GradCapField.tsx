import { useMemo } from 'react'
import { Float } from '@react-three/drei'

import type { ScenePalette } from '#/lib/theme/scene-palettes.ts'

import { GradCap } from './GradCap.tsx'

interface CapSeed {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  speed: number
}

/** mulberry32 — deterministic layout across renders and theme flips */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Caps drift on a loose ring around the countdown's screen-space hole so the
 * center content stays readable.
 */
export function GradCapField({ palette, count }: { palette: ScenePalette; count: number }) {
  const seeds = useMemo<CapSeed[]>(() => {
    const rand = rng(20260830)
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (i / 18) * Math.PI * 2 + rand() * 0.5
      const radius = 5.8 + rand() * 3
      const x = Math.cos(angle) * radius
      let y = -2.4 + rand() * 5.4
      let z = -2 - rand() * 4.5
      // keep the center corridor clear so headline and countdown stay readable
      if (Math.abs(x) < 3.6) {
        y = y < 0.5 ? -4.4 - rand() * 1.3 : 4.6 + rand() * 1.6
        z -= 2.5
      }
      return {
        position: [x, y, z] as [number, number, number],
        rotation: [rand() * 0.7 - 0.35, rand() * Math.PI * 2, rand() * 0.5 - 0.25] as [
          number,
          number,
          number,
        ],
        scale: 0.75 + rand() * 0.55,
        speed: 0.7 + rand() * 0.9,
      }
    })
  }, [])

  return (
    <group data-caps>
      {seeds.slice(0, count).map((seed, i) => (
        <Float
          key={i}
          speed={seed.speed}
          rotationIntensity={0.45}
          floatIntensity={1.5}
          floatingRange={[-0.4, 0.4]}
        >
          <group position={seed.position} rotation={seed.rotation}>
            <GradCap palette={palette} scale={seed.scale} />
          </group>
        </Float>
      ))}
    </group>
  )
}
