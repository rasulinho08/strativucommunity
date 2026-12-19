import { fileURLToPath } from 'node:url';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC compiles decorators with metadata, which Nest's dependency injection needs.
const plugins = [swc.vite({ module: { type: 'es6' } })];

// "#/x.js" (package.json "imports") points at dist/ at runtime; tests run from src/.
const srcDir = fileURLToPath(new URL('./src/', import.meta.url));

export default defineConfig({
  resolve: {
    alias: [{ find: /^#\/(.*)\.js$/, replacement: `${srcDir}$1.ts` }],
  },
  test: {
    globals: true,
    projects: [
      {
        plugins,
        test: {
          name: 'unit',
          include: ['src/**/*.spec.ts'],
          environment: 'node',
        },
      },
      {
        plugins,
        test: {
          name: 'e2e',
          include: ['test/**/*.e2e-spec.ts'],
          environment: 'node',
          // e2e tests share one real database, so run files one at a time.
          fileParallelism: false,
          // Set before modules load: ConfigModule validates env at import time.
          env: {
            MEMBERS_CREATE_LIMIT: '12',
            THROTTLE_LIMIT: '1000',
            ADMIN_EMAILS: 'admin@e2e.strativu.test',
            CORS_ORIGINS: 'http://localhost:3000',
          },
          testTimeout: 20_000,
        },
      },
    ],
  },
});
