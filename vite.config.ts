/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base must match the GitHub Pages sub-path the public repo is served from.
// https://vite.dev/config/
export default defineConfig({
  base: '/sandtable-leaflet/',
  // host:true binds the dev server to the LAN interface (not just
  // localhost), so it's reachable from a phone on the same Wi-Fi.
  server: { host: true },
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
