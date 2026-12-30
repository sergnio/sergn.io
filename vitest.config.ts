import { defineConfig } from 'vitest/config'

// Node reads this when a test worker starts, then sends requests to the proxy instead of MSW.
delete process.env.NODE_USE_ENV_PROXY

export default defineConfig({
  test: {
    environment: 'node',
    // Unit tests render against the committed fixtures, so image URLs resolve
    // without reaching for the real project's env vars.
    env: { VITE_CONTENT_SOURCE: 'fixtures' },
    // Starts the MSW server that answers outbound requests. See src/test/msw.ts.
    setupFiles: ['src/test/setup.ts'],
    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
      'studio/**/*.test.ts',
      'netlify/**/*.test.ts',
      'scripts/**/*.test.mjs',
    ],
  },
})
