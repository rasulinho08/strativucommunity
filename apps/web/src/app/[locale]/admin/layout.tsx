import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AdminNav } from '@/components/admin/AdminNav';
import { Container } from '@/components/ui/Container';
import { getSessionUser } from '@/lib/auth/session';

/**
 * Admin shell with the section menu. Access is still checked by every page (requireAdmin);
 * for anyone else this layout renders the page alone, so the menu is never shown to them.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser().catch(() => null);
  if (user?.role !== 'admin') return children;
  const t = await getTranslations('admin.nav');

  return (
    <Container className="grid grid-cols-1 gap-6 pt-6 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10 lg:pt-10">
      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <p className="eyebrow mb-3 hidden lg:block">{t('title')}</p>
        <AdminNav />
      </aside>
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
