import { adminBlogListQuerySchema, type AdminBlogList } from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { BlogImport } from '@/components/admin/BlogImport';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminBlogTitle'), robots: { index: false, follow: false } };
}

export default async function AdminBlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const parsed = adminBlogListQuerySchema.safeParse({
    page: typeof raw.page === 'string' ? raw.page : undefined,
  });
  const page = parsed.success ? parsed.data.page : 1;

  await requireAdmin(locale, page > 1 ? `/admin/blog?page=${page}` : '/admin/blog');
  const list = await serverApi<AdminBlogList>(`/admin/blog/posts?page=${page}`);

  const t = await getTranslations();
  const format = await getFormatter();
  const pageHref = (n: number) => (n > 1 ? `/admin/blog?page=${n}` : '/admin/blog');

  return (
    <Container className="flex flex-col gap-10 pt-8 pb-8 md:pt-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Link
            href="/admin"
            className="self-start text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
          >
            {t('admin.blog.backToAdmin')}
          </Link>
          <h1 className="font-display text-title">{t('admin.blog.title')}</h1>
          <p className="text-lead text-fg-muted">{t('admin.blog.lead')}</p>
        </div>
        <ButtonLink href="/admin/blog/new">{t('admin.blog.newPost')}</ButtonLink>
      </div>

      <section aria-labelledby="import-title" className="flex flex-col gap-5">
        <h2 id="import-title" className="text-heading font-semibold">
          {t('admin.blog.import.title')}
        </h2>
        <BlogImport defaultLanguage={locale} />
      </section>

      <section aria-labelledby="posts-title" className="flex flex-col gap-5">
        <h2 id="posts-title" className="text-heading font-semibold">
          {t('admin.blog.posts')}
          <span className="ml-2 text-base font-normal text-fg-muted">
            {t('admin.blog.count', { count: list.total })}
          </span>
        </h2>

        {list.items.length === 0 ? (
          <p className="rounded-panel border border-line p-6 text-fg-muted">
            {t('admin.blog.empty')}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line/60 rounded-panel border border-line">
            {list.items.map((post) => (
              <li
                key={post.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={`/admin/blog/${post.id}`}
                    className="font-semibold break-words underline-offset-4 hover:underline"
                  >
                    {post.title}
                  </Link>
                  <p className="text-sm text-fg-muted">
                    {t('blog.by', { author: post.authorName })}
                    {' · '}
                    {format.dateTime(new Date(post.publishedAt ?? post.createdAt), {
                      dateStyle: 'medium',
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {post.source !== 'native' ? (
                    <Badge tone="accent">{t(`blog.sources.${post.source}`)}</Badge>
                  ) : null}
                  <Badge>{t(`blog.languages.${post.language}`)}</Badge>
                  <Badge tone={post.status === 'published' ? 'accent' : 'neutral'}>
                    {t(`admin.blog.statuses.${post.status}`)}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}

        {list.totalPages > 1 ? (
          <nav
            aria-label={t('admin.members.pagination')}
            className="flex items-center justify-between gap-4"
          >
            {list.page > 1 ? (
              <Link
                href={pageHref(list.page - 1)}
                className={buttonClasses({ variant: 'secondary' })}
              >
                {t('admin.members.previous')}
              </Link>
            ) : (
              <span />
            )}
            <p className="text-sm text-fg-muted">
              {t('admin.members.page', { page: list.page, total: list.totalPages })}
            </p>
            {list.page < list.totalPages ? (
              <Link
                href={pageHref(list.page + 1)}
                className={buttonClasses({ variant: 'secondary' })}
              >
                {t('admin.members.next')}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </section>
    </Container>
  );
}
