import { createHash } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import {
  MAX_MEDIA_BYTES,
  MEDIA_MIME_TYPES,
  SPOTLIGHT_TONES,
  type AdminSpotlightItem,
  type MediaAsset,
  type MediaMimeType,
  type SpotlightItem,
  type SpotlightTone,
  type spotlightInputSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import type { SpotlightItem as SpotlightRow } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

type SpotlightInput = z.output<typeof spotlightInputSchema>;

export const mediaUrl = (id: string) => `/api/v1/media/${id}`;

const isLive = (row: SpotlightRow, now: Date) =>
  row.active && (!row.startsAt || row.startsAt <= now) && (!row.endsAt || row.endsAt > now);

const extraIds = (row: SpotlightRow): string[] =>
  Array.isArray(row.extraMediaIds)
    ? row.extraMediaIds.filter((v): v is string => typeof v === 'string')
    : [];

const toItem = (row: SpotlightRow): SpotlightItem => {
  const image = row.mediaId ? mediaUrl(row.mediaId) : row.imageUrl || null;
  return {
    id: row.id,
    kicker: { az: row.kickerAz, en: row.kickerEn },
    title: { az: row.titleAz, en: row.titleEn },
    body: { az: row.bodyAz, en: row.bodyEn },
    cta: { az: row.ctaAz, en: row.ctaEn },
    href: row.href,
    image,
    images: [...(image ? [image] : []), ...extraIds(row).map(mediaUrl)],
    tone: (SPOTLIGHT_TONES as readonly string[]).includes(row.tone)
      ? (row.tone as SpotlightTone)
      : 'blue',
    endsAt: row.endsAt?.toISOString() ?? null,
  };
};

const toAdmin = (row: SpotlightRow, now = new Date()): AdminSpotlightItem => ({
  ...toItem(row),
  mediaId: row.mediaId,
  extraMediaIds: extraIds(row),
  imageUrl: row.imageUrl,
  startsAt: row.startsAt?.toISOString() ?? null,
  active: row.active,
  sortOrder: row.sortOrder,
  live: isLive(row, now),
});

/** Checks the file's first bytes so a renamed file can't pass as an image. */
function sniff(data: Buffer): MediaMimeType | null {
  if (data.length < 12) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return 'image/png';
  if (
    data.subarray(0, 4).toString('ascii') === 'RIFF' &&
    data.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return 'image/webp';
  if (data.subarray(0, 4).toString('ascii') === 'GIF8') return 'image/gif';
  if (data.subarray(4, 12).toString('ascii').startsWith('ftypavi')) return 'image/avif';
  return null;
}

@Injectable()
export class SpotlightService {
  constructor(private readonly prisma: PrismaService) {}

  async live(): Promise<SpotlightItem[]> {
    const now = new Date();
    const rows = await this.prisma.spotlightItem.findMany({
      where: {
        active: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: 8,
    });
    return rows.map(toItem);
  }

  async list(): Promise<AdminSpotlightItem[]> {
    const rows = await this.prisma.spotlightItem.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    const now = new Date();
    return rows.map((row) => toAdmin(row, now));
  }

  private async assertMedia(mediaId: string | null): Promise<void> {
    if (!mediaId) return;
    const exists = await this.prisma.media.findUnique({
      where: { id: mediaId },
      select: { id: true },
    });
    if (!exists)
      throw new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', 'Unknown image.');
  }

  async create(input: SpotlightInput): Promise<AdminSpotlightItem> {
    await this.assertMedia(input.mediaId);
    for (const id of input.extraMediaIds) await this.assertMedia(id);
    return toAdmin(await this.prisma.spotlightItem.create({ data: input }));
  }

  async update(id: string, input: SpotlightInput): Promise<AdminSpotlightItem> {
    await this.findOrThrow(id);
    await this.assertMedia(input.mediaId);
    for (const extra of input.extraMediaIds) await this.assertMedia(extra);
    return toAdmin(await this.prisma.spotlightItem.update({ where: { id }, data: input }));
  }

  async remove(id: string): Promise<SpotlightRow> {
    const row = await this.findOrThrow(id);
    await this.prisma.spotlightItem.delete({ where: { id } });
    if (row.mediaId) {
      const stillUsed = await this.prisma.spotlightItem.count({ where: { mediaId: row.mediaId } });
      if (stillUsed === 0)
        await this.prisma.media.delete({ where: { id: row.mediaId } }).catch(() => undefined);
    }
    // Extra images belong to this item alone (each is uploaded for it), so they go with it.
    const extras = extraIds(row);
    if (extras.length)
      await this.prisma.media.deleteMany({ where: { id: { in: extras } } }).catch(() => undefined);
    return row;
  }

  private async findOrThrow(id: string): Promise<SpotlightRow> {
    const row = await this.prisma.spotlightItem.findUnique({ where: { id } });
    if (!row)
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Spotlight item not found.');
    return row;
  }

  async upload(body: unknown, declared: string | undefined): Promise<MediaAsset> {
    if (!Buffer.isBuffer(body) || body.length === 0) {
      throw new ApiException(
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        'UNSUPPORTED_MEDIA_TYPE',
        `Send the image as the request body with an image content type (${MEDIA_MIME_TYPES.join(', ')}).`,
      );
    }
    if (body.length > MAX_MEDIA_BYTES) {
      throw new ApiException(
        HttpStatus.PAYLOAD_TOO_LARGE,
        'PAYLOAD_TOO_LARGE',
        'Image is too large.',
      );
    }
    const mime = sniff(body);
    if (!mime || (declared && !declared.startsWith(mime.split('/')[0] ?? 'image'))) {
      throw new ApiException(
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        'UNSUPPORTED_MEDIA_TYPE',
        'Only JPEG, PNG, WebP, GIF or AVIF images.',
      );
    }
    const row = await this.prisma.media.create({
      data: { mime, size: body.length, data: new Uint8Array(body) },
      select: { id: true, mime: true, size: true },
    });
    return { id: row.id, mime: row.mime as MediaMimeType, size: row.size, url: mediaUrl(row.id) };
  }

  async file(id: string): Promise<{ mime: string; data: Buffer; etag: string }> {
    const row = await this.prisma.media.findUnique({ where: { id } });
    if (!row) throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Image not found.');
    const data = Buffer.from(row.data);
    return {
      mime: row.mime,
      data,
      etag: `"${createHash('sha1').update(data).digest('hex').slice(0, 20)}"`,
    };
  }
}
