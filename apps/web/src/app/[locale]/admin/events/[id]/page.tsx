import type { AdminEvent, EventRegistrationItem } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EventForm } from '@/components/admin/EventForm';
import { RegistrationsTable } from '@/components/admin/RegistrationsTable';
import { buttonClasses } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
import { requireAdmin } from '@/lib/auth/session';
import { serverApi } from '@/lib/api/server';
import type { EventCategory } from '@strativu/shared';
import { API_PATH } from '@/lib/env';

type Params = Promise<{ locale: Locale; id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.events' });
  return { title: t('edit'), robots: { index: false, follow: false } };
}

export default async function AdminEventPage({ params }: { params: Params }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, `/admin/events/${id}`);
  let event: AdminEvent;
  try {
    event = await serverApi<AdminEvent>(`/admin/events/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 404 || error.status === 400))
      notFound();
    throw error;
  }
  const [registrations, t, categories] = await Promise.all([
    serverApi<EventRegistrationItem[]>(`/admin/events/${event.id}/registrations`),
    getTranslations('admin.events'),
    serverApi<EventCategory[]>('/admin/event-categories'),
  ]);
  const showUp =
    event.registered + event.attended > 0
      ? Math.round((event.attended / (event.registered + event.attended)) * 100)
      : null;
  const stats = [
    { label: t('stats.registered'), value: event.registered },
    { label: t('stats.waitlisted'), value: event.waitlisted },
    { label: t('stats.attended'), value: event.attended },
    { label: t('stats.cancelled'), value: event.cancelled },
    { label: t('stats.showUp'), value: showUp === null ? '—' : `${showUp}%` },
    {
      label: t('stats.rating'),
      value: event.rating === null ? '—' : `${event.rating} (${event.reviews})`,
    },
  ];

  return (
    <div className="flex flex-col gap-10 pb-8">
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/events"
          className="text-sm text-fg-muted underline-offset-4 hover:underline"
        >
          ← {t('title')}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-title">{event.title}</h1>
          <Link href={`/events/${event.slug}`} className={buttonClasses({ variant: 'secondary' })}>
            {t('viewPublic')}
          </Link>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-panel border border-line bg-surface p-4">
            <dt className="text-sm text-fg-muted">{s.label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="regs" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="regs" className="text-heading font-semibold">
            {t('registrations.title')}
          </h2>
          <a
            href={`${API_PATH}/admin/events/${event.id}/registrations.csv`}
            className={buttonClasses({ variant: 'secondary' })}
          >
            <Icon name="download" />
            {t('registrations.csv')}
          </a>
        </div>
        <RegistrationsTable eventId={event.id} initial={registrations} />
      </section>
      <section aria-labelledby="edit" className="flex max-w-3xl flex-col gap-4">
        <h2 id="edit" className="text-heading font-semibold">
          {t('edit')}
        </h2>
        <EventForm event={event} categories={categories} />
      </section>
    </div>
  );
}
