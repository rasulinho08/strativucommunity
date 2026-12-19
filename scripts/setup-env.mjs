#!/usr/bin/env node
// Runs after `pnpm install`: creates local env files from their examples if they don't exist yet.
// Never overwrites an existing file. Only meant for local development defaults.
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pairs = [
  ['.env.example', '.env'],
  ['apps/api/.env.example', 'apps/api/.env'],
  ['apps/web/.env.example', 'apps/web/.env.local'],
];

if (process.env.CI) process.exit(0);

for (const [example, target] of pairs) {
  if (existsSync(root + example) && !existsSync(root + target)) {
    copyFileSync(root + example, root + target);
    console.log(`Created ${target} from ${example}`);
  }
}
