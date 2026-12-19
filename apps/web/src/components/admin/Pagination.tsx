import { getTranslations } from 'next-intl/server';
import { buttonClasses } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';

export async function Pagination({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const t = await getTranslations('admin.members');
  return (
    <nav aria-label={t('pagination')} className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={href(page - 1)} className={buttonClasses({ variant: 'secondary' })}>
          {t('previous')}
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-fg-muted">{t('page', { page, total: totalPages })}</p>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={buttonClasses({ variant: 'secondary' })}>
          {t('next')}
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
