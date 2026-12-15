import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    testTimeout: 20_000,
    // The first run downloads a MongoDB binary for the in-memory database.
    hookTimeout: 300_000,
  },
});
