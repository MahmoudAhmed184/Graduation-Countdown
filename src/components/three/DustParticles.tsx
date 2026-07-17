import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, NormalBlending, type Points } from 'three'

import type { ScenePalette } from '#/lib/theme/scene-palettes.ts'

/** Slow-drifting motes: glowing embers at night, sunlit dust in the morning. */
export function DustParticles({ palette, count }: { palette: ScenePalette; count: number }) {
  const ref = useRef<Points>(null)

  const positions = useMemo(() => {
    const array = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      array[i * 3] = (Math.random() - 0.5) * 26
      array[i * 3 + 1] = (Math.random() - 0.5) * 13
      array[i * 3 + 2] = -2 - Math.random() * 8
    }
    return array
  }, [count])

  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.012
    ref.current.position.y = Math.sin(t * 0.08) * 0.5
  })

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        sizeAttenuation
        color={palette.dust.color}
        transparent
        opacity={palette.dust.opacity}
        depthWrite={false}
        blending={palette.dust.additive ? AdditiveBlending : NormalBlending}
      />
    </points>
  )
}
