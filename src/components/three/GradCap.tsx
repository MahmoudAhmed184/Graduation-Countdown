import { useMemo } from 'react'

import type { ScenePalette } from '#/lib/theme/scene-palettes.ts'

/**
 * A graduation cap built from primitives (~200 tris): skull cap cylinder,
 * mortarboard box, button, and a gold tassel draped over the board edge.
 */
export function GradCap({
  palette,
  scale = 1,
}: {
  palette: ScenePalette
  scale?: number
}) {
  // tiny deterministic-per-mount tassel swing offset baked into rotation
  const tasselTilt = useMemo(() => 0.35 + Math.random() * 0.25, [])

  return (
    <group scale={scale}>
      {/* skull cap */}
      <mesh position={[0, -0.16, 0]}>
        <cylinderGeometry args={[0.42, 0.46, 0.32, 24]} />
        <meshStandardMaterial color={palette.capBase} roughness={0.85} metalness={0.05} />
      </mesh>
      {/* mortarboard */}
      <mesh position={[0, 0.04, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[1.45, 0.07, 1.45]} />
        <meshStandardMaterial color={palette.capTop} roughness={0.6} metalness={0.15} />
      </mesh>
      {/* button */}
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.03, 12]} />
        <meshStandardMaterial
          color={palette.tassel}
          roughness={0.35}
          metalness={0.6}
          emissive={palette.tassel}
          emissiveIntensity={0.15}
        />
      </mesh>
      {/* tassel: cord from button over the edge, then hanging tip */}
      <group rotation={[0, tasselTilt, 0]}>
        <mesh position={[0.36, 0.06, 0]} rotation={[0, 0, Math.PI / 2.15]}>
          <cylinderGeometry args={[0.016, 0.016, 0.74, 6]} />
          <meshStandardMaterial color={palette.tassel} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0.72, -0.2, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.5, 6]} />
          <meshStandardMaterial color={palette.tassel} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0.72, -0.5, 0]}>
          <sphereGeometry args={[0.06, 10, 8]} />
          <meshStandardMaterial
            color={palette.tassel}
            roughness={0.35}
            metalness={0.5}
            emissive={palette.tassel}
            emissiveIntensity={0.2}
          />
        </mesh>
      </group>
    </group>
  )
}
