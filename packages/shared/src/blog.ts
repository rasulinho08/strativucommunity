import { z } from 'zod';
import type { Paginated } from './admin.js';
import { languageSchema, type Language } from './enums.js';

export const BLOG_PAGE_SIZE = 12;

/** Where a post comes from. `linkedin` posts are link cards: the text stays on LinkedIn. */
export const BLOG_SOURCES = ['native', 'medium', 'linkedin'] as const;
export const blogSourceSchema = z.enum(BLOG_SOURCES);
export type BlogSource = z.infer<typeof blogSourceSchema>;

/** `pending`: written by a member and waiting for an admin to review it. */
export const BLOG_STATUSES = ['draft', 'pending', 'published'] as const;
export const blogStatusSchema = z.enum(BLOG_STATUSES);
export type BlogStatus = z.infer<typeof blogStatusSchema>;

export const blogSlugSchema = z
  .string()
  .trim()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** Public image / link URLs must be https so they can't mix content or smuggle other schemes. */
const httpsUrl = z
  .url()
  .max(500)
  .refine((value) => value.startsWith('https://'), { message: 'Must start with https://' });

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;
const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

/** Empty string from a form field means "not set". */
const urlOrNull = z.preprocess(emptyToNull, httpsUrl.nullable());

const titleField = z.string().trim().min(3).max(200);
const excerptField = z.string().trim().max(500);
/** Markdown. Raw HTML in it is never rendered. */
const contentField = z.string().max(100_000);
const authorField = z.string().trim().min(2).max(100);
/** Optional: generated from the title when omitted. */
const slugField = z.preprocess(emptyToUndefined, blogSlugSchema.optional());

/** Body of POST /admin/blog/posts. */
export const adminBlogPostInputSchema = z
  .object({
    title: titleField,
    slug: slugField,
    excerpt: excerptField.default(''),
    content: contentField.default(''),
    coverImageUrl: urlOrNull.default(null),
    language: languageSchema,
    authorName: authorField,
    status: blogStatusSchema.default('draft'),
    source: blogSourceSchema.default('native'),
    externalUrl: urlOrNull.default(null),
  })
  .superRefine((post, ctx) => {
    if (post.source === 'native' && post.content.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['content'], message: 'Write the post text.' });
    }
    if (post.source !== 'native' && post.externalUrl === null) {
      ctx.addIssue({ code: 'custom', path: ['externalUrl'], message: 'A link is required.' });
    }
  });
export type AdminBlogPostInput = z.input<typeof adminBlogPostInputSchema>;

/**
 * Body of PATCH /admin/blog/posts/:id. Deliberately has no defaults: a field that is absent
 * stays as it is. `source` cannot be changed after creation.
 */
export const adminBlogPostUpdateSchema = z
  .object({
    title: titleField.optional(),
    slug: slugField,
    excerpt: excerptField.optional(),
    content: contentField.optional(),
    coverImageUrl: urlOrNull.optional(),
    language: languageSchema.optional(),
    authorName: authorField.optional(),
    status: blogStatusSchema.optional(),
    externalUrl: urlOrNull.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Nothing to update.',
  });
export type AdminBlogPostUpdate = z.input<typeof adminBlogPostUpdateSchema>;

/** Query string of GET /blog/posts. */
export const blogListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

/** Query string of GET /admin/blog/posts. */
export const adminBlogListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  status: blogStatusSchema.optional(),
});

/**
 * Body of POST /admin/blog/import/medium. `source` is a Medium handle ("@name"), a profile or
 * publication URL, or a feed URL.
 */
export const importMediumSchema = z.object({
  source: z.string().trim().min(2).max(300),
  /** Language the imported articles are written in (Medium doesn't say). */
  language: languageSchema.default('az'),
  /** Publish the imported posts right away. Off by default: imports arrive as drafts. */
  publish: z.boolean().default(false),
});
export type ImportMediumInput = z.input<typeof importMediumSchema>;

/** Body of POST /admin/blog/import/link (a LinkedIn post or article shown as a link card). */
export const importLinkSchema = z.object({
  url: httpsUrl,
  /** Fill these when the page can't be read automatically (LinkedIn often blocks it). */
  title: z.preprocess(emptyToUndefined, titleField.optional()),
  excerpt: excerptField.optional(),
  coverImageUrl: urlOrNull.default(null),
  authorName: z.preprocess(emptyToUndefined, authorField.optional()),
  language: languageSchema.optional(),
  publish: z.boolean().default(false),
});
export type ImportLinkInput = z.input<typeof importLinkSchema>;

/** A post as shown in lists and cards. */
export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  language: Language;
  source: BlogSource;
  /** Original article (Medium) or the LinkedIn post. Null for posts written here. */
  externalUrl: string | null;
  authorName: string;
  publishedAt: string | null;
}

export interface BlogPost extends BlogPostSummary {
  /** Markdown. */
  content: string;
}

export interface AdminBlogPostSummary extends BlogPostSummary {
  status: BlogStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBlogPost extends AdminBlogPostSummary {
  content: string;
}

export type BlogList = Paginated<BlogPostSummary>;
export type AdminBlogList = Paginated<AdminBlogPostSummary>;

export interface BlogImportResult {
  created: number;
  /** Posts that were already imported earlier. */
  skipped: number;
  posts: AdminBlogPostSummary[];
}

/** Body of POST /blog/submissions: a member sends a post for review. */
export const memberPostSchema = z.object({
  title: z.string().trim().min(5).max(200),
  excerpt: z.string().trim().max(500).default(''),
  content: z.string().trim().min(200).max(100_000),
  coverImageUrl: z
    .preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
      z
        .url()
        .max(500)
        .refine((value) => value.startsWith('https://'), { message: 'Must start with https://' })
        .nullable(),
    )
    .default(null),
  language: languageSchema,
});
export type MemberPostInput = z.input<typeof memberPostSchema>;

export interface MemberPostSummary {
  id: string;
  title: string;
  slug: string;
  status: BlogStatus;
  createdAt: string;
}
