import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^plugin[/]/,
        replacement: join(process.env.HSQ_PLUGIN_DIR ?? import.meta.dirname, 'dist') + '/',
      },
    ],
  },
  test: { include: ['test/*.test.ts'], testTimeout: 16_000 },
});
