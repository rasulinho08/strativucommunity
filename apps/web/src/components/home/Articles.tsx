import type { BlogList } from '@strativu/shared';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { articles } from '@/config/articles';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api/public';
import { BlogCarousel, type CarouselPost } from './BlogCarousel';

/**
 * Community writing as a card row: published blog posts (incl. Medium/LinkedIn imports),
 * topped up with the curated articles in config/articles.ts while the blog is young.
 */
export async function Articles() {
  const [t, tc, format, list] = await Promise.all([
    getTranslations('home.articles'),
    getTranslations('common'),
    getFormatter(),
    publicApi<BlogList>('/blog/posts', 300),
  ]);

  const fromBlog: CarouselPost[] = (list?.items ?? []).slice(0, 12).map((post) => ({
    key: post.id,
    title: post.title,
    author: post.authorName,
    lang: post.language,
    source:
      post.source === 'medium' ? 'Medium' : post.source === 'linkedin' ? 'LinkedIn' : 'Strativu',
    sourceKind:
      post.source === 'medium' ? 'medium' : post.source === 'linkedin' ? 'linkedin' : 'native',
    cover: post.coverImageUrl,
    date: post.publishedAt
      ? format.dateTime(new Date(post.publishedAt), {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : null,
    href: post.source === 'linkedin' && post.externalUrl ? post.externalUrl : `/blog/${post.slug}`,
  }));
  const curated: CarouselPost[] = articles.map((article) => ({
    key: `${article.author}-${article.title}`,
    title: article.title,
    author: article.author,
    lang: article.lang,
    source: article.topic,
    sourceKind: 'native',
    cover: null,
    date: null,
    href: '/blog',
  }));
  const posts = fromBlog.length >= 4 ? fromBlog : [...fromBlog, ...curated].slice(0, 12);

  return (
    <section aria-labelledby="articles-title">
      <Container className="flex flex-col gap-8 py-24 md:py-28">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-4">
            <p className="font-mono text-xs tracking-[0.18em] text-fg-subtle uppercase">
              {t('eyebrow')}
            </p>
            <h2
              id="articles-title"
              className="max-w-[20ch] text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance"
            >
              {t('title')}
            </h2>
          </div>
          <Link
            href="/blog"
            className="text-sm font-semibold text-fg-muted underline-offset-4 hover:text-fg hover:underline"
          >
            {t('all')} →
          </Link>
        </div>
        <BlogCarousel
          posts={posts}
          labels={{
            previous: t('previous'),
            next: t('next'),
            opensInNewTab: tc('opensInNewTab'),
            region: t('title'),
          }}
        />
      </Container>
    </section>
  );
}
