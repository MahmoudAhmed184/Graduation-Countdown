import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { join, normalize } from 'node:path'

import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'

/**
 * Server-only Open Graph card renderer. `.server.ts` import protection keeps
 * satori/resvg (and their native bindings) out of the client bundle — this is
 * only ever reached from the /api/og API route.
 *
 * Pipeline: JSX-object tree -> satori (SVG) -> @resvg/resvg-js (PNG). We build
 * the tree as plain `{ type, props }` objects so there's no React dependency.
 * NOTE: satori accepts TTF/OTF/WOFF but NOT woff2, and it cannot render emoji
 * without a network asset callback (disallowed here) — so the "badges" line
 * uses a drawn gold medal glyph instead of the 🏅 emoji.
 */

// ---------------------------------------------------------------------------
// Brand palette (mirrors src/styles.css tokens + scene-palettes.ts, resolved
// to hex because satori has no CSS-variable / oklch support).
// ---------------------------------------------------------------------------
const NAVY_DEEP = '#0b0f1c'
const NAVY_LIFT = '#161d33'
const CRIMSON = '#a4232e'
const CRIMSON_LIFT = '#ff4d5a'
const GOLD = '#f2c464'
const GOLD_DEEP = '#b8863b'
const INK = '#f7f4ee'
const INK_MUTED = '#b8bdd0'

type TrackKey = 'open_source' | 'pd_bi' | 'ui_ux'

// Track labels match TrackChip (BadgeChip.tsx); colors match the "track"
// accent hues from scene-palettes, brightened for a dark card.
const TRACK_META: Record<TrackKey, { label: string; color: string }> = {
  open_source: { label: 'Open Source', color: '#4ade80' },
  pd_bi: { label: 'PD & BI', color: '#60a5fa' },
  ui_ux: { label: 'UI/UX', color: '#c084fc' },
}

// ---------------------------------------------------------------------------
// Fonts — loaded once, lazily, from .woff files vendored into ./fonts (copies
// of the @fontsource latin subsets; satori accepts woff but not woff2).
//
// They are read via `new URL('./fonts/…', import.meta.url)`, the one pattern the
// build reliably handles end-to-end: Vite/Rollup emits each referenced .woff as
// an asset next to the built server chunk AND nitro's tracer (@vercel/nft)
// follows the same reference into the serverless-function bundle. Reading them
// out of node_modules (require.resolve / a computed path) is NOT trace-safe —
// nft can't see through it, so the fonts go missing at runtime on Vercel and
// satori throws. Keep these as literal, module-relative URLs.
// ---------------------------------------------------------------------------
const FONT_URLS = {
  fraunces600: new URL('./fonts/fraunces-latin-600-normal.woff', import.meta.url),
  fraunces900: new URL('./fonts/fraunces-latin-900-normal.woff', import.meta.url),
  outfit400: new URL('./fonts/outfit-latin-400-normal.woff', import.meta.url),
  outfit600: new URL('./fonts/outfit-latin-600-normal.woff', import.meta.url),
  outfit700: new URL('./fonts/outfit-latin-700-normal.woff', import.meta.url),
} as const

interface FontSpec {
  name: string
  weight: 400 | 600 | 700 | 900
  style: 'normal'
  data: Buffer
}

let fontCache: FontSpec[] | null = null

function loadFonts(): FontSpec[] {
  if (fontCache) return fontCache
  fontCache = [
    { name: 'Fraunces', weight: 600, style: 'normal', data: readFileSync(FONT_URLS.fraunces600) },
    { name: 'Fraunces', weight: 900, style: 'normal', data: readFileSync(FONT_URLS.fraunces900) },
    { name: 'Outfit', weight: 400, style: 'normal', data: readFileSync(FONT_URLS.outfit400) },
    { name: 'Outfit', weight: 600, style: 'normal', data: readFileSync(FONT_URLS.outfit600) },
    { name: 'Outfit', weight: 700, style: 'normal', data: readFileSync(FONT_URLS.outfit700) },
  ]
  return fontCache
}

// ---------------------------------------------------------------------------
// Photo loading — remote (short timeout) or local filesystem, to a data URI.
// ---------------------------------------------------------------------------
const EXT_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
}

async function loadPhotoDataUri(photoUrl: string | null | undefined): Promise<string | null> {
  if (!photoUrl) return null
  try {
    // Local uploads are read straight off disk — never over HTTP.
    if (photoUrl.startsWith('/uploads/')) {
      const uploadsRoot = join(process.cwd(), 'public', 'uploads')
      const abs = normalize(join(process.cwd(), 'public', photoUrl))
      if (!abs.startsWith(uploadsRoot)) return null // path-traversal guard
      const ext = photoUrl.split('.').pop()?.toLowerCase() ?? ''
      const mime = EXT_MIME[ext] ?? 'image/jpeg'
      const buf = await readFile(abs)
      return `data:${mime};base64,${buf.toString('base64')}`
    }

    if (!/^https?:\/\//.test(photoUrl)) return null

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 3000)
    try {
      const res = await fetch(photoUrl, { signal: controller.signal, redirect: 'follow' })
      if (!res.ok) return null
      const ct = res.headers.get('content-type') ?? 'image/jpeg'
      if (!ct.startsWith('image/')) return null
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length === 0 || buf.length > 6 * 1024 * 1024) return null
      return `data:${ct};base64,${buf.toString('base64')}`
    } finally {
      clearTimeout(timeout)
    }
  } catch {
    return null
  }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Fraunces display size shrinks for longer names so it never spills past 2 lines.
function nameFontSize(name: string): number {
  const len = name.length
  if (len <= 12) return 92
  if (len <= 18) return 78
  if (len <= 26) return 64
  return 54
}

// ---------------------------------------------------------------------------
// Diamond lattice — the ITI logo motif inlined as a tiled data-URI SVG so it
// travels inside the satori tree (no external asset fetch).
// ---------------------------------------------------------------------------
// Kept deliberately low-frequency (one soft filled diamond per large tile, no
// thin anti-aliased strokes) — high-frequency lattice edges balloon the PNG.
const DIAMOND_TILE = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">` +
    `<path d="M60 20 L100 60 L60 100 L20 60 Z" fill="#f2c464" fill-opacity="0.028"/>` +
    `</svg>`,
)
const DIAMOND_URI = `url("data:image/svg+xml,${DIAMOND_TILE}")`

// ---------------------------------------------------------------------------
// Tree helpers — plain objects, no JSX/React.
// ---------------------------------------------------------------------------
type Node = { type: string; props: Record<string, unknown> }
type Child = Node | string | null | false | Child[]

function el(type: string, style: Record<string, unknown>, children?: Child): Node {
  return { type, props: { style, children } }
}

export interface GraduateCardInput {
  name: string
  track?: TrackKey | string | null
  photoUrl?: string | null
  badgeCount?: number
  intakeName: string
  /** When true, render the brand-only generic card (unknown slug / site card). */
  generic?: boolean
}

function buildTree(input: GraduateCardInput, photoDataUri: string | null): Node {
  const { name, intakeName, generic } = input
  const badgeCount = input.badgeCount ?? 0
  const track =
    input.track && input.track in TRACK_META ? TRACK_META[input.track as TrackKey] : null

  // --- background layers ---
  const background = el(
    'div',
    {
      position: 'absolute',
      top: 0,
      left: 0,
      width: 1200,
      height: 630,
      display: 'flex',
      backgroundColor: NAVY_DEEP,
      // A vertical (not diagonal) base gradient keeps identical rows, which PNG
      // compresses to almost nothing; the single crimson hero glow is the only
      // per-pixel-costly layer. This keeps photo cards comfortably small.
      backgroundImage: `radial-gradient(560px 560px at 89% -2%, rgba(164,35,46,0.52), transparent 60%), linear-gradient(180deg, ${NAVY_DEEP} 0%, ${NAVY_LIFT} 52%, ${NAVY_DEEP} 100%)`,
    },
    null,
  )

  const lattice = el(
    'div',
    {
      position: 'absolute',
      top: 0,
      left: 0,
      width: 1200,
      height: 630,
      display: 'flex',
      backgroundImage: DIAMOND_URI,
      backgroundRepeat: 'repeat',
    },
    null,
  )

  // crimson→gold top accent bar
  const topBar = el(
    'div',
    {
      position: 'absolute',
      top: 0,
      left: 0,
      width: 1200,
      height: 8,
      display: 'flex',
      backgroundImage: `linear-gradient(90deg, ${CRIMSON} 0%, ${CRIMSON_LIFT} 40%, ${GOLD} 100%)`,
    },
    null,
  )

  // --- eyebrow (intake) ---
  const eyebrow = el(
    'div',
    {
      display: 'flex',
      fontFamily: 'Outfit',
      fontWeight: 700,
      fontSize: 24,
      letterSpacing: 3,
      textTransform: 'uppercase',
      color: GOLD,
    },
    intakeName,
  )

  // --- name ---
  const nameEl = el(
    'div',
    {
      display: 'flex',
      fontFamily: 'Fraunces',
      fontWeight: 900,
      fontSize: nameFontSize(name),
      lineHeight: 1.02,
      color: INK,
      maxWidth: 660,
      letterSpacing: -1,
    },
    name,
  )

  // --- track pill ---
  const trackPill =
    track &&
    el(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        alignSelf: 'flex-start',
        padding: '10px 22px',
        borderRadius: 999,
        fontFamily: 'Outfit',
        fontWeight: 600,
        fontSize: 26,
        color: track.color,
        backgroundColor: `${track.color}22`,
        border: `1px solid ${track.color}66`,
      },
      track.label,
    )

  // --- badge line (drawn medal glyph, no emoji) ---
  // Drawn gold "medal" coin (a nested ring) — avoids an emoji/glyph the subset
  // font can't render.
  const medal = el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 34,
      height: 34,
      borderRadius: 999,
      backgroundImage: `linear-gradient(135deg, ${GOLD} 0%, ${GOLD_DEEP} 100%)`,
      border: `2px solid ${GOLD}`,
    },
    el(
      'div',
      {
        display: 'flex',
        width: 17,
        height: 17,
        borderRadius: 999,
        border: '2px solid rgba(58,42,8,0.5)',
      },
      null,
    ),
  )
  const badgeLine =
    !generic &&
    badgeCount > 0 &&
    el(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        fontFamily: 'Outfit',
        fontWeight: 600,
        fontSize: 28,
        color: GOLD,
      },
      [medal, `${badgeCount} ${badgeCount === 1 ? 'badge' : 'badges'} earned`],
    )

  // generic card sub-line in place of name-specific meta
  const genericTagline =
    generic &&
    el(
      'div',
      {
        display: 'flex',
        fontFamily: 'Outfit',
        fontWeight: 400,
        fontSize: 30,
        color: INK_MUTED,
        maxWidth: 620,
      },
      'Graduates, memories, and one unforgettable night.',
    )

  // --- wordmark ---
  const wordmark = el(
    'div',
    { display: 'flex', alignItems: 'center', gap: 14 },
    [
      el(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 40,
          height: 40,
          transform: 'rotate(45deg)',
          borderRadius: 6,
          backgroundImage: `linear-gradient(135deg, ${CRIMSON_LIFT} 0%, ${CRIMSON} 100%)`,
        },
        null,
      ),
      el(
        'div',
        {
          display: 'flex',
          fontFamily: 'Outfit',
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: 1,
          color: INK,
        },
        'ITI · Class of 2026',
      ),
    ],
  )

  // --- left column ---
  const metaStack = el(
    'div',
    { display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'flex-start' },
    [nameEl, trackPill, badgeLine, genericTagline].filter(Boolean) as Child[],
  )

  const leftColumn = el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      width: generic ? 1056 : 700,
      height: '100%',
      padding: '68px 0 60px 72px',
    },
    [eyebrow, metaStack, wordmark],
  )

  // --- right column (portrait) — omitted on the generic card ---
  const portraitInner = photoDataUri
    ? el(
        'img',
        {
          width: 288,
          height: 288,
          borderRadius: 999,
          objectFit: 'cover',
        },
        null,
      )
    : el(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 288,
          height: 288,
          borderRadius: 999,
          backgroundImage: `linear-gradient(150deg, ${CRIMSON} 0%, #6f1720 100%)`,
          fontFamily: 'Fraunces',
          fontWeight: 900,
          fontSize: 116,
          color: GOLD,
        },
        initials(name),
      )
  if (photoDataUri) (portraitInner.props as { src?: string }).src = photoDataUri

  const portrait = el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 314,
      height: 314,
      borderRadius: 999,
      border: `8px solid ${CRIMSON}`,
      boxShadow: `0 0 0 3px ${GOLD}, 0 0 70px rgba(164,35,46,0.55)`,
    },
    portraitInner,
  )

  const rightColumn = el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 428,
      height: '100%',
    },
    portrait,
  )

  const content = el(
    'div',
    {
      position: 'relative',
      display: 'flex',
      flexDirection: 'row',
      width: 1200,
      height: 630,
    },
    generic ? [leftColumn] : [leftColumn, rightColumn],
  )

  return el(
    'div',
    {
      position: 'relative',
      display: 'flex',
      width: 1200,
      height: 630,
      fontFamily: 'Outfit',
    },
    [background, lattice, topBar, content],
  )
}

/**
 * Render the card to its intermediate SVG string. Exposed for tests / layout
 * inspection (the SVG is readable text, so overflow can be checked without a
 * rasterizer); `renderGraduateCard` wraps it to a PNG.
 */
export async function renderGraduateCardSvg(input: GraduateCardInput): Promise<string> {
  const photoDataUri = input.generic ? null : await loadPhotoDataUri(input.photoUrl)
  const render = (dataUri: string | null): Promise<string> =>
    satori(buildTree(input, dataUri) as never, { width: 1200, height: 630, fonts: loadFonts() })

  try {
    return await render(photoDataUri)
  } catch (err) {
    // Some encodings (e.g. certain browser-produced WebP) can't be measured by
    // satori and throw. Rather than collapse to the brand-generic card, degrade
    // to the still-personalized initials avatar by dropping the photo.
    if (photoDataUri) return await render(null)
    throw err
  }
}

/**
 * Render a graduate (or generic) share card to a 1200×630 PNG buffer.
 */
export async function renderGraduateCard(input: GraduateCardInput): Promise<Buffer> {
  const svg = await renderGraduateCardSvg(input)

  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  })
    .render()
    .asPng()

  return Buffer.from(png)
}
