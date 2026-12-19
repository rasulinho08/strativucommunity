import type { MentorCard } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/Avatar';
import { Link } from '@/i18n/navigation';

/** Larger, calmer mentor card for the programme page (ADPList-like facts, one clear action). */
export function ProgramMentorCard({ mentor }: { mentor: MentorCard }) {
  const t = useTranslations('mentorship');
  const m = mentor.mentor;
  return (
    <article className="group relative flex h-full flex-col gap-5 overflow-hidden rounded-panel border border-line bg-surface p-6 shadow-1 transition-[border-color,box-shadow,transform] duration-200 focus-within:border-accent hover:-translate-y-0.5 hover:border-line-strong hover:shadow-2 motion-reduce:hover:translate-y-0">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-[image:var(--gradient-brand)] opacity-0 transition-opacity group-hover:opacity-100"
      />
      <div className="flex items-start gap-4">
        <Avatar name={mentor.name} size="lg" />
        <div className="min-w-0 flex-1">
          {m.featured ? <p className="eyebrow mb-1">{t('featured')}</p> : null}
          <h3 className="text-lg leading-snug font-semibold">
            <Link href={`/mentorship/${mentor.handle}`} className="after:absolute after:inset-0">
              {mentor.name}
            </Link>
          </h3>
          <p className="text-sm text-fg-muted">
            {[m.role, m.company].filter(Boolean).join(' · ') || mentor.headline}
          </p>
        </div>
      </div>
      <p className="line-clamp-3 text-sm text-fg-muted">{m.topics}</p>
      <ul className="flex flex-wrap gap-1.5" aria-label={t('expertise')}>
        {m.expertise.slice(0, 4).map((tag) => (
          <li key={tag} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs">
            {tag}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <span className="text-fg-muted">
          {t('years', { count: m.yearsExperience })} · {t('minutes', { count: m.sessionMinutes })}
        </span>
        <span
          aria-hidden="true"
          className="font-semibold text-accent transition-transform group-hover:translate-x-0.5"
        >
          {t('pickTimeShort')} →
        </span>
      </div>
    </article>
  );
}
