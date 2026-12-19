import { HttpStatus, Injectable } from '@nestjs/common';
import {
  BLOG_PAGE_SIZE,
  type AdminBlogList,
  type AdminBlogPost,
  type BlogList,
  type BlogPost,
  type BlogStatus,
  type adminBlogPostInputSchema,
  type adminBlogPostUpdateSchema,
  type memberPostSchema,
  type MemberPostSummary,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { Prisma, type BlogPost as BlogPostRow, type Member } from '#/generated/prisma/client.js';
import { PointsService } from '#/gamification/points.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { toAdminPost, toAdminSummary, toPost, toSummary } from './blog.mapper.js';
import { slugify, uniqueSlug } from './slug.js';

const UNIQUE_VIOLATION = 'P2002';
const ADMIN_PAGE_SIZE = 25;

export type NewBlogPost = z.output<typeof adminBlogPostInputSchema> & {
  /** Dedupes imports. Null for posts written here. */
  externalId?: string | null;
  publishedAt?: Date | null;
};
export type BlogPostChanges = z.output<typeof adminBlogPostUpdateSchema>;

function pages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

function isUniqueViolation(error: unknown, field: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code !== UNIQUE_VIOLATION) return false;
  const target = (error.meta as { target?: unknown } | undefined)?.target;
  // SQLite / PostgreSQL report either the column names or the index name.
  return Array.isArray(target)
    ? target.some((t) => String(t).includes(field))
    : String(target).includes(field);
}

@Injectable()
export class BlogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly points: PointsService,
  ) {}

  // --- public -----------------------------------------------------------------------------

  async listPublished(page: number): Promise<BlogList> {
    const where = { status: 'published' as const };
    const [total, rows] = await Promise.all([
      this.prisma.blogPost.count({ where }),
      this.prisma.blogPost.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * BLOG_PAGE_SIZE,
        take: BLOG_PAGE_SIZE,
      }),
    ]);
    return {
      items: rows.map(toSummary),
      page,
      pageSize: BLOG_PAGE_SIZE,
      total,
      totalPages: pages(total, BLOG_PAGE_SIZE),
    };
  }

  async getPublished(slug: string): Promise<BlogPost> {
    const row = await this.prisma.blogPost.findFirst({ where: { slug, status: 'published' } });
    if (!row) throw notFound();
    return toPost(row);
  }

  // --- admin ------------------------------------------------------------------------------

  async listAll(page: number, status?: BlogStatus): Promise<AdminBlogList> {
    const where = status ? { status } : {};
    const [total, rows] = await Promise.all([
      this.prisma.blogPost.count({ where }),
      this.prisma.blogPost.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip: (page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
      }),
    ]);
    return {
      items: rows.map(toAdminSummary),
      page,
      pageSize: ADMIN_PAGE_SIZE,
      total,
      totalPages: pages(total, ADMIN_PAGE_SIZE),
    };
  }

  async get(id: string): Promise<AdminBlogPost> {
    return toAdminPost(await this.find(id));
  }

  async create(input: NewBlogPost): Promise<AdminBlogPost> {
    const externalId = input.externalId ?? (input.source === 'native' ? null : input.externalUrl);
    const slug = input.slug ?? (await this.freeSlug(input.title));
    const publishedAt = input.publishedAt ?? (input.status === 'published' ? new Date() : null);
    try {
      const row = await this.prisma.blogPost.create({
        data: {
          slug,
          title: input.title,
          excerpt: input.excerpt,
          content: input.content,
          coverImageUrl: input.coverImageUrl,
          language: input.language,
          source: input.source,
          externalUrl: input.externalUrl,
          externalId,
          authorName: input.authorName,
          status: input.status,
          publishedAt,
        },
      });
      return toAdminPost(row);
    } catch (error) {
      throw this.translate(error);
    }
  }

  async update(id: string, changes: BlogPostChanges): Promise<AdminBlogPost> {
    const current = await this.find(id);
    const status = changes.status ?? current.status;
    const data: Prisma.BlogPostUpdateInput = {};
    if (changes.title !== undefined) data.title = changes.title;
    if (changes.slug !== undefined) data.slug = changes.slug;
    if (changes.excerpt !== undefined) data.excerpt = changes.excerpt;
    if (changes.content !== undefined) data.content = changes.content;
    if (changes.coverImageUrl !== undefined) data.coverImageUrl = changes.coverImageUrl;
    if (changes.language !== undefined) data.language = changes.language;
    if (changes.authorName !== undefined) data.authorName = changes.authorName;
    if (changes.externalUrl !== undefined) data.externalUrl = changes.externalUrl;
    if (changes.status !== undefined) data.status = changes.status;
    // The first time a post goes live it gets its publication date.
    if (status === 'published' && current.publishedAt === null) data.publishedAt = new Date();

    const nextContent = changes.content ?? current.content;
    const nextExternalUrl =
      changes.externalUrl === undefined ? current.externalUrl : changes.externalUrl;
    if (current.source === 'native' && nextContent.trim() === '') {
      throw new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', 'Write the post text.', {
        fieldErrors: [{ path: 'content', message: 'Write the post text.', code: 'custom' }],
      });
    }
    if (current.source !== 'native' && nextExternalUrl === null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', 'A link is required.', {
        fieldErrors: [{ path: 'externalUrl', message: 'A link is required.', code: 'custom' }],
      });
    }

    try {
      const updated = await this.prisma.blogPost.update({ where: { id }, data });
      if (updated.status === 'published' && updated.authorId) {
        await this.points.award(updated.authorId, 'post_published', updated.id);
      }
      return toAdminPost(updated);
    } catch (error) {
      throw this.translate(error);
    }
  }

  async remove(id: string): Promise<void> {
    await this.find(id);
    await this.prisma.blogPost.delete({ where: { id } });
  }

  // --- member submissions ----------------------------------------------------------------

  /** A member sends a post; it waits as "pending" until an admin publishes it. */
  async submit(
    member: Member,
    input: z.output<typeof memberPostSchema>,
  ): Promise<MemberPostSummary> {
    const row = await this.prisma.blogPost.create({
      data: {
        slug: await this.freeSlug(input.title),
        title: input.title,
        excerpt: input.excerpt,
        content: input.content,
        coverImageUrl: input.coverImageUrl,
        language: input.language,
        authorName: member.name.slice(0, 100),
        authorId: member.id,
        status: 'pending',
        source: 'native',
      },
    });
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async submissions(member: Member): Promise<MemberPostSummary[]> {
    const rows = await this.prisma.blogPost.findMany({
      where: { authorId: member.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  // --- helpers used by imports --------------------------------------------------------------

  /** Which of these `externalId`s are already stored. */
  async existingExternalIds(ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const rows = await this.prisma.blogPost.findMany({
      where: { externalId: { in: ids } },
      select: { externalId: true },
    });
    return new Set(rows.flatMap((row) => (row.externalId ? [row.externalId] : [])));
  }

  /** A slug from the title that no other post uses yet. */
  async freeSlug(title: string): Promise<string> {
    const base = slugify(title);
    const rows = await this.prisma.blogPost.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    });
    return uniqueSlug(base, new Set(rows.map((row) => row.slug)));
  }

  private async find(id: string): Promise<BlogPostRow> {
    const row = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!row) throw notFound();
    return row;
  }

  private translate(error: unknown): unknown {
    if (isUniqueViolation(error, 'slug')) {
      return new ApiException(HttpStatus.CONFLICT, 'BLOG_SLUG_EXISTS', 'That address is taken.');
    }
    if (isUniqueViolation(error, 'external_id') || isUniqueViolation(error, 'externalId')) {
      return new ApiException(
        HttpStatus.CONFLICT,
        'BLOG_ALREADY_IMPORTED',
        'This link has already been added.',
      );
    }
    return error;
  }
}

function notFound(): ApiException {
  return new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Post not found.');
}
