import { create } from 'zustand'
import type { PerspectiveCamera } from 'three'

export type CelebrationStatus = 'idle' | 'running' | 'done'

export interface CapsApi {
  /** ballistic toss of every floating cap; a few fly past the camera */
  toss: () => void
}

interface CelebrationState {
  status: CelebrationStatus
  /** true once the reveal message should be visible (set mid-timeline) */
  revealed: boolean
  capsApi: CapsApi | null
  camera: PerspectiveCamera | null
  setStatus: (status: CelebrationStatus) => void
  setRevealed: (revealed: boolean) => void
  registerCaps: (api: CapsApi | null) => void
  registerCamera: (camera: PerspectiveCamera | null) => void
}

export const useCelebrationStore = create<CelebrationState>((set) => ({
  status: 'idle',
  revealed: false,
  capsApi: null,
  camera: null,
  setStatus: (status) => set({ status }),
  setRevealed: (revealed) => set({ revealed }),
  registerCaps: (capsApi) => set({ capsApi }),
  registerCamera: (camera) => set({ camera }),
}))
