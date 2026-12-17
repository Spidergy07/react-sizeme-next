import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{js,jsx}'],
    exclude: ['**/node_modules/**', 'test/dist.test.*'],
    setupFiles: ['test/setup.js'],
    // Leave requestAnimationFrame to the test setup's own frame queue.
    fakeTimers: { toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] },
    restoreMocks: true,
  },
});
