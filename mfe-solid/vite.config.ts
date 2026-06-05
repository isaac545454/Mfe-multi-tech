import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'
import federation from '@originjs/vite-plugin-federation'

const noCacheHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
}

export default defineConfig({
  plugins: [
    solid(),
    federation({
      name: 'mfe_solid',
      filename: 'remoteEntry.js',
      exposes: {
        './Card': {
          import: './src/bootstrap.tsx',
          dontAppendStylesToHead: true,
        },
      },
      shared: {
        'solid-js': { singleton: true, requiredVersion: '^1.0.0' },
      },
    }),
  ],
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
  },
  server: {
    port: 5004,
    strictPort: true,
    cors: true,
    headers: noCacheHeaders,
  },
  preview: {
    port: 5004,
    strictPort: true,
    cors: true,
    headers: noCacheHeaders,
  },
})
