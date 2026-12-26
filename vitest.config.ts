import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    globalSetup: ['./apps/api/test/setup.ts'],
    include: [
      'packages/shared/src/**/*.test.ts',
      'apps/api/**/*.test.ts',
      'apps/web/src/**/*.test.{ts,tsx}',
    ],
    environment: 'node',
    maxWorkers: 4,
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      include: ['packages/shared/src/domain/*.ts', 'apps/api/src/domain/*.ts'],
      exclude: ['**/*.test.*'],
      thresholds: { lines: 85, branches: 85, functions: 85, statements: 85 },
    },
  },
})
