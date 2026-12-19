import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { Markdown } from '@/components/blog/Markdown';
import { ShareButtons } from '@/components/community/ShareButtons';
import { publicEnv } from '@/lib/env';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { fetchBlogPost } from '@/lib/blog';

type Params = Promise<{ locale: Locale; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await fetchBlogPost(slug).catch(() => null);
  if (!post) return { robots: { index: false } };
  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: { canonical: `/${locale}/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt || undefined,
      publishedTime: post.publishedAt ?? undefined,
      authors: [post.authorName],
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = await fetchBlogPost(slug);
  if (!post) notFound();

  const t = await getTranslations('blog');
  const format = await getFormatter();
  const date = post.publishedAt
    ? format.dateTime(new Date(post.publishedAt), { dateStyle: 'long' })
    : null;
  const external = post.externalUrl;
  const sourceName = post.source === 'native' ? null : t(`sources.${post.source}`);

  return (
    <Container as="article" className="flex flex-col gap-8 pt-8 pb-8 md:pt-12">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <Link
          href="/blog"
          className="inline-flex min-h-11 items-center gap-2 self-start text-fg-muted underline-offset-4 hover:text-fg hover:underline"
        >
          <Icon name="arrowLeft" className="size-4" />
          {t('backToBlog')}
        </Link>

        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {sourceName ? <Badge tone="accent">{sourceName}</Badge> : null}
            {post.language !== locale ? <Badge>{t(`languages.${post.language}`)}</Badge> : null}
          </div>
          <h1 className="font-display text-title text-balance">{post.title}</h1>
          <p className="text-fg-muted">
            {t('by', { author: post.authorName })}
            {date ? (
              <>
                {' · '}
                <time dateTime={post.publishedAt ?? undefined}>{date}</time>
              </>
            ) : null}
          </p>
        </header>

        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="aspect-[16/9] w-full rounded-panel object-cover"
          />
        ) : null}

        {post.source === 'linkedin' || post.content.trim() === '' ? (
          // LinkedIn text stays on LinkedIn: show the excerpt and send readers there.
          <div className="flex flex-col gap-6">
            {post.excerpt ? <p className="text-lead">{post.excerpt}</p> : null}
            {external && sourceName ? (
              <a
                href={external}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ size: 'lg', className: 'self-start' })}
              >
                {t('readOn', { source: sourceName })}
                <span className="sr-only"> {t('opensInNewTab')}</span>
              </a>
            ) : null}
          </div>
        ) : (
          <>
            <Markdown>{post.content}</Markdown>
            {external && sourceName ? (
              <p className="border-t border-line/60 pt-6 text-fg-muted">
                {t('originallyOn', { source: sourceName })}{' '}
                <a
                  href={external}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline underline-offset-4"
                >
                  {t('openOriginal')}
                  <span className="sr-only"> {t('opensInNewTab')}</span>
                </a>
              </p>
            ) : null}
          </>
        )}

        <ShareButtons
          url={`${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/blog/${post.slug}`}
          title={post.title}
        />

        <ButtonLink href="/blog" variant="secondary" className="self-start">
          {t('backToBlog')}
        </ButtonLink>
      </div>
    </Container>
  );
}
