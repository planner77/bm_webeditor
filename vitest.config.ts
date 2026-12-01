import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { include: ['tests/unit/**/*.test.ts', 'tests/unit/verify/**/*.test.mjs', 'tests/unit/feedback/**/*.test.mjs', 'tests/unit/exchange/**/*.test.mjs'], environment: 'node' } })
