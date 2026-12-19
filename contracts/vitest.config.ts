import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Pact mock servers bind ports per test file; serial execution keeps the logs readable.
    fileParallelism: false,
  },
});
