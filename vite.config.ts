import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// Project site: https://flexingcode.github.io/windows-management/
const pagesBase = '/windows-management/'

export default defineConfig(({ command, mode }) => ({
  // Dev stays at /. Production and preview match the GitHub Pages subpath.
  base: command === 'serve' && mode === 'development' ? '/' : pagesBase,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4731,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4731,
    strictPort: true,
  },
}))
