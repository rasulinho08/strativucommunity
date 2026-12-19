import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BlogCard } from '@/components/blog/BlogCard';
import { buttonClasses } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { fetchBlogList } from '@/lib/blog';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    title: t('blogTitle'),
    description: t('blogDescription'),
    alternates: { canonical: `/${locale}/blog` },
  };
}

export default async function BlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = Number((await searchParams).page);
  const page = Number.isInteger(raw) && raw >= 1 && raw <= 10_000 ? raw : 1;

  const [t, list] = await Promise.all([getTranslations('blog'), fetchBlogList(page)]);

  return (
    <Container className="flex flex-col gap-10 pt-10 pb-8 md:pt-16">
      <header className="flex max-w-3xl flex-col gap-4">
        <h1 className="font-display text-display text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </header>

      {list === null ? (
        <p role="status" className="rounded-panel border border-line p-6 text-fg-muted">
          {t('unavailable')}
        </p>
      ) : list.items.length === 0 ? (
        <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>
      ) : (
        <>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.items.map((post) => (
              <li key={post.id} className="flex">
                <div className="flex w-full flex-col [&>article]:flex-1">
                  <BlogCard post={post} />
                </div>
              </li>
            ))}
          </ul>

          {list.totalPages > 1 ? (
            <nav aria-label={t('pagination')} className="flex items-center justify-between gap-4">
              {list.page > 1 ? (
                <Link
                  href={list.page === 2 ? '/blog' : `/blog?page=${list.page - 1}`}
                  className={buttonClasses({ variant: 'secondary' })}
                >
                  {t('previous')}
                </Link>
              ) : (
                <span />
              )}
              <p className="text-sm text-fg-muted">
                {t('page', { page: list.page, total: list.totalPages })}
              </p>
              {list.page < list.totalPages ? (
                <Link
                  href={`/blog?page=${list.page + 1}`}
                  className={buttonClasses({ variant: 'secondary' })}
                >
                  {t('next')}
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </>
      )}
    </Container>
  );
}
