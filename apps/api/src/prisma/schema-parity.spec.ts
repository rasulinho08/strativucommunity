import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { resolveSqliteUrl } from './prisma.service.js';

const prismaDir = fileURLToPath(new URL('../../prisma/', import.meta.url));

/**
 * Models and enums of a schema with everything provider-specific removed:
 * comments, the datasource block and native column types (@db.*).
 */
function portableModel(provider: 'sqlite' | 'postgresql'): string {
  return readFileSync(`${prismaDir}${provider}/schema.prisma`, 'utf8')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/datasource db \{[^}]*\}/, '')
    .replace(/\s@db\.\w+(\([^)]*\))?/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +$/gm, '')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

describe('Prisma schemas', () => {
  it('define the same models for SQLite and PostgreSQL', () => {
    // If this fails, apply the same model change to both prisma/sqlite and prisma/postgresql
    // (and create a migration for each provider).
    expect(portableModel('sqlite')).toBe(portableModel('postgresql'));
  });
});

describe('resolveSqliteUrl', () => {
  it('resolves relative paths against the API root', () => {
    expect(resolveSqliteUrl('file:./prisma/dev.db', '/srv/api')).toBe(
      'file:/srv/api/prisma/dev.db',
    );
  });

  it('keeps absolute paths as they are', () => {
    expect(resolveSqliteUrl('file:/data/strativu.db', '/srv/api')).toBe('file:/data/strativu.db');
  });
});
