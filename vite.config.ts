import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => ({
  root: 'ui',
  base: './',
  plugins: [react()],
  resolve: { alias: { '@client': resolve('ui', mode === 'preview-local' ? 'local.ts' : 'live.ts') } },
  build: { outDir: '../dist', emptyOutDir: true },
}))
