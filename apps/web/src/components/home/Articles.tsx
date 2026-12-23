import type { BlogList } from '@strativu/shared';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { articles } from '@/config/articles';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api/public';
import { BlogCarousel, type CarouselPost } from './BlogCarousel';
import { BlogDrop } from './BlogDrop';
import { SharpTitle } from './SharpTitle';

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
      <Container className="flex flex-col gap-8 py-24 md:py-32 lg:gap-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SharpTitle id="articles-title" className="home-heading max-w-[12ch]">
            {t('title')}
          </SharpTitle>
          <Link href="/blog" className="home-cta-quiet">
            {t('all')}
          </Link>
        </div>
        <div className="hidden lg:block motion-reduce:hidden">
          <BlogDrop posts={posts.slice(0, 4)} opensInNewTab={tc('opensInNewTab')} />
        </div>
        {/* Small screens and reduced motion: the same posts in a row you swipe. */}
        <div className="lg:hidden motion-reduce:block">
          <BlogCarousel
            posts={posts}
            labels={{
              previous: t('previous'),
              next: t('next'),
              opensInNewTab: tc('opensInNewTab'),
              region: t('title'),
            }}
          />
        </div>
      </Container>
    </section>
  );
}
