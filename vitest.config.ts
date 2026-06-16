import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    exclude: ['**/tests/**/*.spec.ts', '**/e2e/**', 'node_modules'],
  },
})
