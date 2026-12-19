import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  EventCategory,
  eventCategoryInputSchema,
  eventCategoryUpdateSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { Prisma, type EventCategory as CategoryRow } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

const toCategory = (row: CategoryRow, events?: number): EventCategory => ({
  id: row.id,
  slug: row.slug,
  nameAz: row.nameAz,
  nameEn: row.nameEn,
  description: row.description,
  active: row.active,
  sortOrder: row.sortOrder,
  ...(events === undefined ? {} : { events }),
});

/** Event types managed in the admin panel. Event.type stores the slug. */
@Injectable()
export class CategoriesService {
  private names = new Map<string, { az: string; en: string }>();
  private loadedAt = 0;

  constructor(private readonly prisma: PrismaService) {}

  /** Refreshes the slug → name cache (at most every 30 s). Call before nameOf(). */
  async load(force = false): Promise<void> {
    if (!force && Date.now() - this.loadedAt < 30_000) return;
    const rows = await this.prisma.eventCategory.findMany();
    this.names = new Map(rows.map((row) => [row.slug, { az: row.nameAz, en: row.nameEn }]));
    this.loadedAt = Date.now();
  }

  nameOf(slug: string): { az: string; en: string } {
    return this.names.get(slug) ?? { az: slug, en: slug };
  }

  async assertUsable(slug: string): Promise<void> {
    const row = await this.prisma.eventCategory.findUnique({ where: { slug } });
    if (!row || !row.active) {
      throw new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', 'Unknown event type.', {
        fieldErrors: [{ path: 'type', message: 'Unknown event type.', code: 'custom' }],
      });
    }
  }

  async list(includeInactive: boolean): Promise<EventCategory[]> {
    const rows = await this.prisma.eventCategory.findMany({
      where: includeInactive ? {} : { active: true },
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
    });
    if (!includeInactive) return rows.map((row) => toCategory(row));
    const usage = await this.prisma.event.groupBy({ by: ['type'], _count: { _all: true } });
    const counts = new Map(usage.map((u) => [u.type, u._count._all]));
    return rows.map((row) => toCategory(row, counts.get(row.slug) ?? 0));
  }

  async create(input: z.output<typeof eventCategoryInputSchema>): Promise<EventCategory> {
    try {
      const row = await this.prisma.eventCategory.create({ data: input });
      await this.load(true);
      return toCategory(row, 0);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiException(HttpStatus.CONFLICT, 'SLUG_TAKEN', 'This slug is already used.');
      }
      throw error;
    }
  }

  async update(
    id: string,
    input: z.output<typeof eventCategoryUpdateSchema>,
  ): Promise<EventCategory> {
    const exists = await this.prisma.eventCategory.findUnique({ where: { id } });
    if (!exists) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Event type not found.');
    const row = await this.prisma.eventCategory.update({ where: { id }, data: input });
    await this.load(true);
    return toCategory(row);
  }

  /** Types in use can't be deleted (deactivate them instead). Returns the slug for the audit log. */
  async remove(id: string): Promise<string> {
    const row = await this.prisma.eventCategory.findUnique({ where: { id } });
    if (!row) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Event type not found.');
    const used = await this.prisma.event.count({ where: { type: row.slug } });
    if (used > 0) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'CATEGORY_IN_USE',
        'Events use this type. Deactivate it instead.',
      );
    }
    await this.prisma.eventCategory.delete({ where: { id } });
    await this.load(true);
    return row.slug;
  }
}
