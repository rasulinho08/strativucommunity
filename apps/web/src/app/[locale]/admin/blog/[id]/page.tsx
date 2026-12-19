import type { AdminBlogPost } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BlogPostForm } from '@/components/admin/BlogPostForm';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ locale: Locale; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const me = await requireAdmin(locale, `/admin/blog/${id}`);
  if (!UUID.test(id)) notFound();

  let post: AdminBlogPost;
  try {
    post = await serverApi<AdminBlogPost>(`/admin/blog/posts/${id}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
  const t = await getTranslations('admin.blog');

  return (
    <Container className="flex flex-col gap-8 pt-8 pb-8 md:pt-12">
      <div className="flex max-w-3xl flex-col gap-2">
        <Link
          href="/admin/blog"
          className="self-start text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
        >
          {t('backToBlog')}
        </Link>
        <h1 className="font-display text-title text-balance">{t('form.editTitle')}</h1>
      </div>
      <div className="max-w-3xl">
        <BlogPostForm post={post} defaultAuthor={me.name} defaultLanguage={locale} />
      </div>
    </Container>
  );
}
