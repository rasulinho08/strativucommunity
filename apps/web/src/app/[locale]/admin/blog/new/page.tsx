import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BlogPostForm } from '@/components/admin/BlogPostForm';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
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

export default async function NewBlogPostPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await requireAdmin(locale, '/admin/blog/new');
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
        <h1 className="font-display text-title">{t('form.createTitle')}</h1>
      </div>
      <div className="max-w-3xl">
        <BlogPostForm defaultAuthor={me.name} defaultLanguage={locale} />
      </div>
    </Container>
  );
}
