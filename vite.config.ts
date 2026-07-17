import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

// ---------------------------------------------------------------------------
// OG satori fonts. render-card.server.ts reads its .woff files via
// `new URL('./fonts/<file>', import.meta.url)`. Vite/nitro do NOT emit those
// referenced assets on their own for the SSR build, so post-bundle the chunk
// moves to `_ssr/` and `./fonts/` is missing at runtime (satori would throw —
// and it wouldn't be traced into the Vercel function either). This plugin emits
// each vendored .woff alongside the built render-card chunk (→ `_ssr/fonts/`),
// so the exact path the code reads exists in every preset's server output.
// ---------------------------------------------------------------------------
const OG_FONTS_DIR = fileURLToPath(new URL('./src/lib/og/fonts', import.meta.url))

function ogSatoriFonts(): Plugin {
  return {
    name: 'og-satori-fonts',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Match the render-card chunk in every server build pass. Its module id is
      // the source `…/og/render-card.server.ts` in the intermediate SSR build and
      // the intermediate chunk path `…/render-card.server-*.js` in nitro's final
      // pass — both contain `render-card.server`, while client chunks never do.
      const chunk = Object.values(bundle).find(
        (c) => c.type === 'chunk' && c.moduleIds?.some((m) => m.includes('render-card.server')),
      )
      if (!chunk || chunk.type !== 'chunk') return
      const destDir = path.posix.join(path.posix.dirname(chunk.fileName), 'fonts')
      for (const file of readdirSync(OG_FONTS_DIR)) {
        if (!file.endsWith('.woff')) continue
        this.emitFile({
          type: 'asset',
          fileName: path.posix.join(destDir, file),
          source: readFileSync(path.join(OG_FONTS_DIR, file)),
        })
      }
    },
  }
}

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // @resvg/resvg-js ships a native .node binary that can't be bundled — keep it
  // external so the server resolves it from node_modules at runtime (nitro traces
  // and copies it into the build output). `optimizeDeps.exclude` stops vite's dev
  // dependency scanner from trying to pre-bundle the .node binary (which errors).
  ssr: {
    external: ['@resvg/resvg-js'],
    optimizeDeps: { exclude: ['@resvg/resvg-js', '@resvg/resvg-js-linux-x64-gnu'] },
  },
  optimizeDeps: { exclude: ['@resvg/resvg-js', '@resvg/resvg-js-linux-x64-gnu'] },
  plugins: [
    devtools({
      // R3F elements can't take DOM attributes — keep source tags out of the 3D scene
      injectSource: {
        enabled: true,
        ignore: { files: [/src\/components\/three\//, /src\/components\/celebration\//] },
      },
    }),
    nitro(),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
    ogSatoriFonts(),
  ],
})

export default config
