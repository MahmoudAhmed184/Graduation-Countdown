import type { ResolvedTheme } from './ThemeProvider.tsx'

export interface ScenePalette {
  ambient: { color: string; intensity: number }
  key: { color: string; intensity: number; position: [number, number, number] }
  rim: { color: string; intensity: number; position: [number, number, number] }
  fill: { color: string; intensity: number; position: [number, number, number] }
  capTop: string
  capBase: string
  tassel: string
  dust: { color: string; additive: boolean; opacity: number }
  gem: { color: string; emissive: string; emissiveIntensity: number }
  bloom: { intensity: number; luminanceThreshold: number }
}

/**
 * dark  — "the night before": crimson key light, gold rim, neon bloom
 * light — "the morning of": soft white studio light, faint gold rim, near-off bloom
 */
export const scenePalettes: Record<ResolvedTheme, ScenePalette> = {
  dark: {
    ambient: { color: '#3a3f63', intensity: 0.5 },
    key: { color: '#ff4d5a', intensity: 2.4, position: [-6, 4, 6] },
    rim: { color: '#ffd280', intensity: 1.6, position: [7, 6, -4] },
    fill: { color: '#4a5bd0', intensity: 0.35, position: [0, -6, 4] },
    capTop: '#8f2430',
    capBase: '#151a2e',
    tassel: '#f2c464',
    dust: { color: '#ffd280', additive: true, opacity: 0.75 },
    gem: { color: '#a4232e', emissive: '#ff3846', emissiveIntensity: 0.5 },
    bloom: { intensity: 1.1, luminanceThreshold: 0.32 },
  },
  light: {
    ambient: { color: '#fff6e8', intensity: 1.05 },
    key: { color: '#ffffff', intensity: 2.0, position: [-5, 7, 6] },
    rim: { color: '#c89544', intensity: 0.8, position: [7, 5, -4] },
    fill: { color: '#ffd9c4', intensity: 0.45, position: [0, -6, 4] },
    capTop: '#a4232e',
    capBase: '#232946',
    tassel: '#b8863b',
    dust: { color: '#a4342e', additive: false, opacity: 0.35 },
    gem: { color: '#b03040', emissive: '#c24955', emissiveIntensity: 0.12 },
    bloom: { intensity: 0.25, luminanceThreshold: 0.75 },
  },
}

export const particlePalettes: Record<ResolvedTheme, string[]> = {
  dark: ['#ff4d5a', '#ffd280', '#ffffff', '#ff8f6b', '#f2c464'],
  light: ['#a4342e', '#b8863b', '#7a1f24', '#e8c98a', '#d96c4f'],
}
