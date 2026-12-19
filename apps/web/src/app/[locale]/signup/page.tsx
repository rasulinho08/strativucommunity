import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AuthShell } from '@/components/auth/AuthShell';
import { SignupForm } from '@/components/auth/SignupForm';
import { Icon } from '@/components/ui/Icon';
import { CONTACT_EMAIL } from '@/config/channels';
import { redirect } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { getSessionUser } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    title: t('signupTitle'),
    description: t('signupDescription'),
    alternates: { canonical: `/${locale}/signup` },
  };
}

const STEPS = ['step1', 'step2', 'step3'] as const;

export default async function SignupPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getSessionUser()) redirect({ href: '/profile', locale });
  const t = await getTranslations('signup');

  return (
    <AuthShell
      intro={
        <>
          <h1 className="font-display text-title text-balance">{t('title')}</h1>
          <p className="max-w-[46ch] text-lead text-fg-muted">{t('lead')}</p>
        </>
      }
      aside={
        <>
          <section aria-labelledby="next-title" className="flex flex-col gap-4">
            <h2 id="next-title" className="text-lg font-semibold">
              {t('next.title')}
            </h2>
            {/* A real sequence, so numbered. */}
            <ol className="flex flex-col gap-4">
              {STEPS.map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-[1.9em] shrink-0 items-center justify-center rounded-full border border-accent/50 bg-canvas/60 text-sm font-semibold text-accent"
                  >
                    {index + 1}
                  </span>
                  <span className="pt-0.5 text-fg-muted">{t(`next.${step}`)}</span>
                </li>
              ))}
            </ol>
          </section>
          <p className="flex max-w-[46ch] gap-3 rounded-control border border-line bg-canvas/50 p-4 text-sm text-fg-muted">
            <Icon name="shield" className="mt-0.5 text-accent" />
            <span>
              {t.rich('privacy', {
                address: CONTACT_EMAIL,
                email: (chunks) => (
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-accent underline decoration-1 hover:decoration-2"
                  >
                    {chunks}
                  </a>
                ),
              })}
            </span>
          </p>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
