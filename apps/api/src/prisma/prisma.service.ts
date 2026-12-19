import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppConfigService } from '#/config/app-config.service.js';
import type { DatabaseProvider } from '#/config/env.schema.js';
import { PrismaClient } from '#/generated/prisma/client.js';

type DriverAdapter = NonNullable<
  NonNullable<ConstructorParameters<typeof PrismaClient>[0]>['adapter']
>;

/** apps/api: two levels up from src/prisma (dev, tests) or dist/prisma (built). */
const API_ROOT = fileURLToPath(new URL('../../', import.meta.url));

/**
 * Relative SQLite paths ("file:./prisma/dev.db") are resolved against apps/api, the same
 * directory the Prisma CLI runs in, so the API and migrations always use the same file
 * no matter where the process was started from.
 */
export function resolveSqliteUrl(url: string, root = API_ROOT): string {
  const path = url.slice('file:'.length);
  return isAbsolute(path) ? url : `file:${resolve(root, path)}`;
}

/** Driver adapter for the configured provider. The generated client must match it. */
export function createAdapter(provider: DatabaseProvider, url: string): DriverAdapter {
  return provider === 'sqlite'
    ? new PrismaLibSql({ url: resolveSqliteUrl(url) })
    : new PrismaPg({ connectionString: url });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: AppConfigService) {
    super({ adapter: createAdapter(config.get('DATABASE_PROVIDER'), config.get('DATABASE_URL')) });
    this.logger.log(`Database provider: ${config.get('DATABASE_PROVIDER')}`);
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch (error) {
      // Do not crash on boot: /health reports the database as down until it is reachable.
      this.logger.error(`Could not connect to the database: ${(error as Error).message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
