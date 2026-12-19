import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  BlogImportResult,
  AdminBlogPost,
  importLinkSchema,
  importMediumSchema,
} from '@strativu/shared';
import type { z } from 'zod';
import { ApiException } from '#/common/api.exception.js';
import { BlogService } from './blog.service.js';
import { fetchLinkPreview, linkId } from './link-preview.js';
import { fetchMediumArticles } from './medium-feed.js';
import { importFailed } from './safe-fetch.js';

@Injectable()
export class BlogImportService {
  constructor(private readonly blog: BlogService) {}

  /**
   * Copy the latest articles of a Medium author or publication (RSS shows the most recent
   * ones). Articles that were imported before are skipped, so running it again is safe.
   */
  async importMedium(
    input: z.output<typeof importMediumSchema>,
    defaultAuthor: string,
  ): Promise<BlogImportResult> {
    const articles = await fetchMediumArticles(input.source);
    if (articles.length === 0) throw importFailed('That feed has no articles.');

    const known = await this.blog.existingExternalIds(articles.map((article) => article.url));
    const posts: AdminBlogPost[] = [];
    let skipped = 0;
    // Oldest first, so the newest article gets the newest created date.
    for (const article of [...articles].reverse()) {
      if (known.has(article.url)) {
        skipped += 1;
        continue;
      }
      posts.unshift(
        await this.blog.create({
          title: article.title,
          slug: undefined,
          excerpt: article.excerpt,
          content: article.content,
          coverImageUrl: article.coverImageUrl,
          language: input.language,
          authorName: (article.author ?? defaultAuthor).slice(0, 100),
          status: input.publish ? 'published' : 'draft',
          source: 'medium',
          externalUrl: article.url,
          externalId: article.url,
          publishedAt: article.publishedAt ?? new Date(),
        }),
      );
    }
    return { created: posts.length, skipped, posts };
  }

  /**
   * Add a LinkedIn post or article as a link card. LinkedIn has no open API, so the text
   * stays on LinkedIn: we keep a title, a short excerpt and an image, and link out.
   */
  async importLink(
    input: z.output<typeof importLinkSchema>,
    defaultAuthor: string,
  ): Promise<AdminBlogPost> {
    const externalId = linkId(input.url);
    if ((await this.blog.existingExternalIds([externalId])).size > 0) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'BLOG_ALREADY_IMPORTED',
        'This link has already been added.',
      );
    }

    // Only ask LinkedIn when something is missing; what the admin typed always wins.
    const needsPreview = !input.title || !input.excerpt || !input.coverImageUrl;
    const preview = needsPreview ? await fetchLinkPreview(input.url) : null;
    const title = input.title ?? preview?.title?.slice(0, 200);
    if (!title || title.length < 3) {
      throw importFailed(
        'LinkedIn did not share a title for this link. Type the title yourself and try again.',
      );
    }

    return this.blog.create({
      title,
      slug: undefined,
      excerpt: (input.excerpt ?? preview?.description ?? '').slice(0, 500),
      content: '',
      coverImageUrl: input.coverImageUrl ?? preview?.image ?? null,
      language: input.language ?? 'az',
      authorName: input.authorName ?? defaultAuthor.slice(0, 100),
      status: input.publish ? 'published' : 'draft',
      source: 'linkedin',
      externalUrl: externalId,
      externalId,
    });
  }
}
