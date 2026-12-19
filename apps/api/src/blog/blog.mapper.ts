import type {
  AdminBlogPost,
  AdminBlogPostSummary,
  BlogPost,
  BlogPostSummary,
} from '@strativu/shared';
import type { BlogPost as BlogPostRow } from '#/generated/prisma/client.js';

export function toSummary(row: BlogPostRow): BlogPostSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverImageUrl: row.coverImageUrl,
    language: row.language,
    source: row.source,
    externalUrl: row.externalUrl,
    authorName: row.authorName,
    publishedAt: row.publishedAt?.toISOString() ?? null,
  };
}

export function toPost(row: BlogPostRow): BlogPost {
  return { ...toSummary(row), content: row.content };
}

export function toAdminSummary(row: BlogPostRow): AdminBlogPostSummary {
  return {
    ...toSummary(row),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toAdminPost(row: BlogPostRow): AdminBlogPost {
  return { ...toAdminSummary(row), content: row.content };
}
