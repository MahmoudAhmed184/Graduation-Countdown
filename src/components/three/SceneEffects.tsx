import { Bloom, EffectComposer } from '@react-three/postprocessing'

import type { ScenePalette } from '#/lib/theme/scene-palettes.ts'

export function SceneEffects({ palette }: { palette: ScenePalette }) {
  return (
    <EffectComposer>
      <Bloom
        mipmapBlur
        intensity={palette.bloom.intensity}
        luminanceThreshold={palette.bloom.luminanceThreshold}
        luminanceSmoothing={0.25}
      />
    </EffectComposer>
  )
}
