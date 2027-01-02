import { useEffect, useRef, useState } from 'react'
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import type { PerspectiveCamera } from 'three'

import { useCelebrationStore } from '#/lib/celebration/celebration-store.ts'
import { scenePalettes } from '#/lib/theme/scene-palettes.ts'
import { useTheme } from '#/lib/theme/ThemeProvider.tsx'

import { DustParticles } from './DustParticles.tsx'
import { GradCapField } from './GradCapField.tsx'
import { SceneEffects } from './SceneEffects.tsx'
import { usePerformanceTier } from './usePerformanceTier.ts'

/** hands the default camera to the celebration timeline */
function CameraRig() {
  const camera = useThree((state) => state.camera)
  const registerCamera = useCelebrationStore((s) => s.registerCamera)
  useEffect(() => {
    registerCamera(camera as PerspectiveCamera)
    return () => registerCamera(null)
  }, [camera, registerCamera])
  return null
}

export default function HeroScene() {
  const { resolved } = useTheme()
  const palette = scenePalettes[resolved]
  const { config, demote } = usePerformanceTier()

  // the scene must cost zero GPU when scrolled away or the tab is hidden
  const containerRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const [contextLost, setContextLost] = useState(false)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.02 },
    )
    observer.observe(element)
    const onVisibility = () => setPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  if (contextLost) return null

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 -z-[5]">
      <Canvas
        dpr={config.dpr}
        camera={{ fov: 45, position: [0, 0.6, 11] }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        frameloop={inView && pageVisible ? 'always' : 'never'}
        onCreated={({ gl }) => {
          const onLost = (e: Event) => {
            e.preventDefault()
            setContextLost(true)
          }
          gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })
        }}
      >
        <PerformanceMonitor onDecline={demote}>
          <CameraRig />
          <ambientLight color={palette.ambient.color} intensity={palette.ambient.intensity} />
          <directionalLight
            color={palette.key.color}
            intensity={palette.key.intensity}
            position={palette.key.position}
          />
          <directionalLight
            color={palette.rim.color}
            intensity={palette.rim.intensity}
            position={palette.rim.position}
          />
          <directionalLight
            color={palette.fill.color}
            intensity={palette.fill.intensity}
            position={palette.fill.position}
          />

          <GradCapField palette={palette} count={config.caps} />
          {config.dust > 0 ? <DustParticles palette={palette} count={config.dust} /> : null}

          {config.effects ? <SceneEffects palette={palette} /> : null}
        </PerformanceMonitor>
      </Canvas>
    </div>
  )
}
