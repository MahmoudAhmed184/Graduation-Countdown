import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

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
  ],
})

export default config
