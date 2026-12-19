import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Constellation } from '@/components/brand/Constellation';
import { ChangePasswordForm } from '@/components/profile/ChangePasswordForm';
import { DeleteAccountForm } from '@/components/profile/DeleteAccountForm';
import { LogoutButton } from '@/components/profile/LogoutButton';
import { ProfileDetailsForm } from '@/components/profile/ProfileDetailsForm';
import { PublicProfileForm } from '@/components/community/PublicProfileForm';
import type { OwnPublicProfile } from '@strativu/shared';
import { serverApi } from '@/lib/api/server';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon, type IconName } from '@/components/ui/Icon';
import { CONTACT_EMAIL } from '@/config/channels';
import type { Locale } from '@/i18n/routing';
import { requireUser } from '@/lib/auth/session';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('profileTitle'), robots: { index: false, follow: false } };
}

const SECTIONS: {
  id: string;
  icon: IconName;
  key: 'public' | 'details' | 'security' | 'account';
}[] = [
  { id: 'public', icon: 'users', key: 'public' },
  { id: 'details', icon: 'user', key: 'details' },
  { id: 'security', icon: 'shield', key: 'security' },
  { id: 'account', icon: 'settings', key: 'account' },
];

/** One settings block: heading + description on the left (lg), content on the right. */
function SettingsSection({
  id,
  title,
  description,
  danger,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        'scroll-mt-28 rounded-panel border bg-surface/70 p-5 sm:p-8',
        danger ? 'border-danger/40' : 'border-line',
      )}
    >
      <div className="mb-6 flex flex-col gap-2">
        <h2 id={`${id}-title`} className="text-heading font-semibold">
          {title}
        </h2>
        <div className="max-w-[60ch] text-sm text-fg-muted">{description}</div>
      </div>
      {children}
    </section>
  );
}

export default async function ProfilePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale, '/profile');
  const t = await getTranslations();
  const format = await getFormatter();
  const publicProfile = await serverApi<OwnPublicProfile>('/account/profile').catch(() => null);

  return (
    <Container className="flex flex-col gap-8 pt-6 pb-8 md:pt-10">
      {/* Cover + identity */}
      <div className="overflow-hidden rounded-panel border border-line bg-surface/50">
        <div
          aria-hidden="true"
          className="relative h-28 overflow-hidden bg-[radial-gradient(90%_140%_at_10%_0%,color-mix(in_oklab,var(--color-accent)_35%,transparent),transparent_55%),radial-gradient(80%_120%_at_90%_100%,color-mix(in_oklab,var(--color-primary)_55%,transparent),transparent_60%)] bg-surface sm:h-36 md:h-44"
        >
          <Constellation className="absolute top-1/2 right-[2%] h-[170%] w-auto -translate-y-1/2" />
        </div>
        <div className="flex flex-col gap-5 px-5 pb-6 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-end md:gap-5">
            <Avatar name={user.name} size="lg" className="relative z-10 -mt-[1.45em]" />
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="font-display text-title leading-tight break-words">{user.name}</h1>
              <p className="break-all text-fg-muted">{user.email}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge>
                  {t('profile.stage', { stage: t(`options.journeyStages.${user.journeyStage}`) })}
                </Badge>
                {user.role === 'admin' ? (
                  <Badge tone="accent">{t('profile.adminBadge')}</Badge>
                ) : null}
                <span className="text-sm text-fg-muted">
                  {t('profile.memberSince', {
                    date: format.dateTime(new Date(user.createdAt), { dateStyle: 'long' }),
                  })}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:shrink-0">
            {user.role === 'admin' ? (
              <ButtonLink href="/admin" variant="secondary">
                {t('profile.adminCta')}
              </ButtonLink>
            ) : null}
            <LogoutButton />
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        {/* Section navigation: sticky side menu on desktop, scrollable tab bar on phones. */}
        <nav aria-label={t('profile.nav.label')} className="lg:sticky lg:top-28">
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:flex-col lg:gap-1">
            {SECTIONS.map((section) => (
              <li key={section.id} className="min-w-0">
                <a
                  href={`#${section.id}`}
                  className="flex min-h-11 items-center justify-center gap-3 rounded-control border border-line px-2 text-center text-sm font-semibold text-fg-muted transition-colors hover:border-accent hover:text-fg sm:px-4 lg:justify-start lg:border-transparent lg:text-left lg:hover:border-line lg:hover:bg-surface/60"
                >
                  <Icon name={section.icon} className="hidden sm:block" />
                  {t(`profile.nav.${section.key}`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:items-start">
          {publicProfile ? (
            <div className="xl:col-span-2">
              <SettingsSection
                id="public"
                title={t('profile.public.title')}
                description={t('profile.public.lead')}
              >
                <PublicProfileForm initial={publicProfile} />
              </SettingsSection>
            </div>
          ) : null}
          <SettingsSection
            id="details"
            title={t('profile.details.title')}
            description={t.rich('profile.details.emailNote', {
              email: user.email,
              address: CONTACT_EMAIL,
              link: (chunks) => (
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-accent underline decoration-1 hover:decoration-2"
                >
                  {chunks}
                </a>
              ),
            })}
          >
            <ProfileDetailsForm user={user} />
          </SettingsSection>

          <div className="flex min-w-0 flex-col gap-8">
            <SettingsSection
              id="security"
              title={t('profile.password.title')}
              description={t('profile.password.lead')}
            >
              <div className="max-w-xl">
                <ChangePasswordForm />
              </div>
            </SettingsSection>

            <SettingsSection
              id="account"
              title={t('profile.delete.title')}
              description={t('profile.delete.body')}
              danger
            >
              <div className="max-w-xl">
                <DeleteAccountForm />
              </div>
            </SettingsSection>
          </div>
        </div>
      </div>
    </Container>
  );
}
