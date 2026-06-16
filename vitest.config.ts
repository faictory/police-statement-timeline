import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    exclude: ['**/*.spec.ts', '**/e2e/**', 'node_modules'],
  },
})
