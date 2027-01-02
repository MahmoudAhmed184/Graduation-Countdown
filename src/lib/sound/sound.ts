import { Howl, Howler } from 'howler'
import { create } from 'zustand'

/* ---------- sprite map: 2s slots baked by scripts in public/audio ---------- */

const SLOT = 2000
const sprite = {
  tick: [0 * SLOT, 90],
  click: [1 * SLOT, 80],
  swoosh: [2 * SLOT, 380],
  'whoosh-deep': [3 * SLOT, 750],
  horn: [4 * SLOT, 1450],
  cheer: [5 * SLOT, 2000],
  'pop-1': [6 * SLOT, 140],
  'pop-2': [7 * SLOT, 140],
  'pop-3': [8 * SLOT, 180],
  shimmer: [9 * SLOT, 480],
} satisfies Record<string, [number, number]>

export type SpriteName = keyof typeof sprite

/* ---------- lazy singletons: nothing loads until the first unmute ---------- */

let sfx: Howl | null = null
let ambient: Howl | null = null

function ensureAudio() {
  Howler.autoUnlock = true
  sfx ??= new Howl({
    src: ['/audio/sprites.webm', '/audio/sprites.mp3'],
    sprite,
    volume: 0.5,
  })
  ambient ??= new Howl({
    src: ['/audio/ambient.webm', '/audio/ambient.mp3'],
    loop: true,
    volume: 0,
  })
}

/* ---------- store: muted by default, persisted in a cookie ---------- */

function readCookie(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie.split('; ').includes('sound=on')
}

interface SoundState {
  enabled: boolean
  toggle: () => void
}

export const useSoundStore = create<SoundState>((set, get) => ({
  enabled: readCookie(),
  toggle: () => {
    const next = !get().enabled
    document.cookie = `sound=${next ? 'on' : 'off'};path=/;max-age=31536000;samesite=lax`
    set({ enabled: next })
    if (next) {
      ensureAudio() // inside the user gesture — also unlocks mobile audio
      sfx?.play('click')
    } else {
      ambient?.pause()
    }
  },
}))

/* ---------- playback API (no-ops while muted) ---------- */

export function playSfx(name: SpriteName) {
  if (!useSoundStore.getState().enabled) return
  ensureAudio()
  sfx?.play(name)
}

const AMBIENT_VOLUME = 0.22
let ambientPauseTimer: ReturnType<typeof setTimeout> | null = null

export function startAmbient() {
  if (!useSoundStore.getState().enabled) return
  if (ambientPauseTimer) {
    clearTimeout(ambientPauseTimer)
    ambientPauseTimer = null
  }
  ensureAudio()
  if (!ambient) return
  if (!ambient.playing()) ambient.play()
  ambient.fade(ambient.volume(), AMBIENT_VOLUME, 1200)
}

export function stopAmbient() {
  if (!ambient?.playing()) return
  ambient.fade(ambient.volume(), 0, 800)
  if (ambientPauseTimer) clearTimeout(ambientPauseTimer)
  ambientPauseTimer = setTimeout(() => {
    ambientPauseTimer = null
    ambient?.pause()
  }, 850)
}

export function duckAmbient() {
  if (ambient?.playing()) ambient.fade(ambient.volume(), 0.05, 600)
}

export function restoreAmbient() {
  if (ambient?.playing() && useSoundStore.getState().enabled) {
    ambient.fade(ambient.volume(), AMBIENT_VOLUME, 1500)
  }
}
