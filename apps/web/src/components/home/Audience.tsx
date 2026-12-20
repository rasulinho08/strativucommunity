import { getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { cn } from '@/lib/cn';

const AUDIENCES = [
  {
    key: 'student',
    tone: 'text-tone-blue bg-tone-blue/10 ring-tone-blue/25',
    path: 'M3 9l9-5 9 5-9 5-9-5zM7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5M21 9v5',
  },
  {
    key: 'developer',
    tone: 'text-tone-emerald bg-tone-emerald/10 ring-tone-emerald/25',
    path: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14',
  },
  {
    key: 'cybersecurity',
    tone: 'text-tone-rose bg-tone-rose/10 ring-tone-rose/25',
    path: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9.5 12l2 2 3.5-3.5',
  },
  {
    key: 'product_builder',
    tone: 'text-tone-violet bg-tone-violet/10 ring-tone-violet/25',
    path: 'M12 3l8 4.5-8 4.5-8-4.5L12 3zM4 12l8 4.5 8-4.5M4 16.5L12 21l8-4.5',
  },
  {
    key: 'founder',
    tone: 'text-tone-amber bg-tone-amber/10 ring-tone-amber/25',
    path: 'M14 4c3.5 0 6 2.5 6 6-2 0-4 1-6 3l-3-3c2-2 3-4 3-6zM11 10l-5 1-2 3 4 1M14 13l-1 5-3 2-1-4M7 17l-3 3',
  },
  {
    key: 'mentor',
    tone: 'text-primary bg-primary/10 ring-primary/25',
    path: 'M4 5h16v11H9l-5 4V5zM8 9h8M8 12.5h5',
  },
] as const;

/** "Who it's for": six tiles with their own colour, a soft glow on hover, no boxes-in-boxes. */
export async function Audience() {
  const t = await getTranslations('home.audience');
  return (
    <section aria-labelledby="audience-title">
      <Container className="flex flex-col gap-12 py-24 md:py-28">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="font-mono text-xs tracking-[0.18em] text-fg-subtle uppercase">
            {t('eyebrow')}
          </p>
          <h2
            id="audience-title"
            className="max-w-[18ch] text-[clamp(2rem,1.4rem+2vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance"
          >
            {t('title')}
          </h2>
          <p className="max-w-[48ch] text-lg text-fg-muted">{t('lead')}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCES.map((item, i) => (
            <li
              key={item.key}
              className="group relative overflow-hidden rounded-2xl border border-line bg-surface/60 p-7 transition-colors duration-300 hover:border-line-strong hover:bg-surface"
            >
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute -top-24 -right-24 size-56 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100',
                  item.tone.split(' ')[1],
                )}
              />
              <div className="relative flex items-start justify-between">
                <span
                  className={cn(
                    'flex size-11 items-center justify-center rounded-xl ring-1',
                    item.tone,
                  )}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={item.path} />
                  </svg>
                </span>
                <span aria-hidden="true" className="font-mono text-xs text-fg-subtle">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="relative mt-8 text-lg font-semibold tracking-[-0.01em]">
                {t(`${item.key}.title`)}
              </h3>
              <p className="relative mt-2 text-fg-muted">{t(`${item.key}.body`)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
