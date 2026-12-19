import { Injectable } from '@nestjs/common';
import {
  SETTING_KEYS,
  SETTING_SCHEMAS,
  type SettingKey,
  type SiteSettings,
} from '@strativu/shared';
import type { Prisma } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const CACHE_MS = 30_000;

/** Admin-editable settings. Stored values are re-validated on read so defaults fill new fields. */
@Injectable()
export class SettingsService {
  private cache: { at: number; value: SiteSettings } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async all(): Promise<SiteSettings> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.value;
    const rows = await this.prisma.siteSetting.findMany();
    const stored = new Map(rows.map((row) => [row.key, row.value]));
    const value = Object.fromEntries(
      SETTING_KEYS.map((key) => {
        const parsed = SETTING_SCHEMAS[key].safeParse(stored.get(key) ?? {});
        return [key, parsed.success ? parsed.data : SETTING_SCHEMAS[key].parse({})];
      }),
    ) as unknown as SiteSettings;
    this.cache = { at: Date.now(), value };
    return value;
  }

  async get<K extends SettingKey>(key: K): Promise<SiteSettings[K]> {
    return (await this.all())[key];
  }

  /** `value` is already validated by the controller with the key's schema. */
  async update<K extends SettingKey>(key: K, value: SiteSettings[K]): Promise<SiteSettings[K]> {
    const json = value as unknown as Prisma.InputJsonValue;
    await this.prisma.siteSetting.upsert({
      where: { key },
      create: { key, value: json },
      update: { value: json },
    });
    this.cache = null;
    return this.get(key);
  }
}
