import { Suspense, lazy, useEffect, useState } from 'react'
import { ClientOnly } from '@tanstack/react-router'
import { useReducedMotion } from 'motion/react'

const HeroSceneLazy = lazy(() => import('./HeroScene.tsx'))

function supportsWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Client-only, lazy-mounted 3D hero. Three.js never enters the SSR bundle;
 * reduced-motion and no-WebGL visitors keep the static HeroPoster beneath.
 */
export function HeroCanvas() {
  return (
    <ClientOnly fallback={null}>
      <Gate />
    </ClientOnly>
  )
}

function Gate() {
  const reducedMotion = useReducedMotion()
  const [webgl, setWebgl] = useState<boolean | null>(null)

  useEffect(() => {
    setWebgl(supportsWebgl())
  }, [])

  if (reducedMotion || !webgl) return null

  return (
    <Suspense fallback={null}>
      <HeroSceneLazy />
    </Suspense>
  )
}
