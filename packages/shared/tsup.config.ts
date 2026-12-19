import { defineConfig } from 'tsup';

// Dual ESM + CJS output so any consumer (Next.js, NestJS, scripts, tests) can import it.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  target: 'es2023',
});
