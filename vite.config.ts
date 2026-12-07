import { unlinkSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function omitMockServiceWorker() {
  return {
    name: 'omit-mock-service-worker',
    apply: 'build' as const,
    closeBundle: {
      sequential: true,
      order: 'post' as const,
      handler() {
        const worker = path.resolve('dist', 'mockServiceWorker.js')
        try {
          unlinkSync(worker)
        } catch {
          // Ausente quando o build nao copiou public/ (ok).
        }
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), omitMockServiceWorker()],
  build: { manifest: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    testTimeout: 20000,
    hookTimeout: 20000,
    maxWorkers: 2,
  },
})
