import type {
  EventSummary,
  MemberCard as MemberCardData,
  MentorCard as MentorCardData,
} from '@strativu/shared';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/Avatar';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Stars } from './Stars';

const card =
  'group relative flex flex-col rounded-panel border border-line bg-surface shadow-1 transition-[border-color,box-shadow,transform] duration-200 focus-within:border-accent hover:-translate-y-0.5 hover:border-line-strong hover:shadow-2 motion-reduce:hover:translate-y-0';
const stretched = "rounded-md after:absolute after:inset-0 after:rounded-panel after:content-['']";

/** Date block in the corner of event cards: "19 DEK". */
function DateBlock({ iso }: { iso: string }) {
  const format = useFormatter();
  const d = new Date(iso);
  return (
    <div className="flex w-14 shrink-0 flex-col items-center self-start rounded-control border border-line bg-canvas py-1.5 text-center">
      <span className="font-mono text-[0.6875rem] tracking-wider text-accent uppercase">
        {format.dateTime(d, { month: 'short', timeZone: 'Asia/Baku' })}
      </span>
      <span className="text-xl leading-none font-semibold tabular-nums">
        {format.dateTime(d, { day: 'numeric', timeZone: 'Asia/Baku' })}
      </span>
    </div>
  );
}

export function EventCard({ event }: { event: EventSummary }) {
  const t = useTranslations('events');
  const format = useFormatter();
  const locale = useLocale() as 'az' | 'en';
  const full = event.capacity !== null && event.registered >= event.capacity;
  const seatsLeft = event.capacity !== null ? Math.max(0, event.capacity - event.registered) : null;
  return (
    <article className={cn(card, 'overflow-hidden')}>
      {event.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.coverImageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="aspect-[2/1] w-full object-cover"
        />
      ) : null}
      <div className="flex flex-1 gap-4 p-5">
        <DateBlock iso={event.startsAt} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="eyebrow">
            {event.typeName[locale]} · {t(`formats.${event.format}`)}
          </p>
          <h3 className="text-lg leading-snug font-semibold text-balance">
            <Link href={`/events/${event.slug}`} className={stretched}>
              {event.title}
            </Link>
          </h3>
          <p className="text-sm text-fg-muted">
            {format.dateTime(new Date(event.startsAt), {
              weekday: 'short',
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Baku',
            })}
            {event.location ? ` · ${event.location}` : ''}
          </p>
          {event.summary ? (
            <p className="line-clamp-2 text-sm text-fg-muted">{event.summary}</p>
          ) : null}
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-xs">
            {event.status === 'cancelled' ? (
              <span className="rounded-full bg-danger-soft px-2.5 py-0.5 font-semibold text-danger">
                {t('cancelled')}
              </span>
            ) : full ? (
              <span className="rounded-full bg-surface-3 px-2.5 py-0.5 font-semibold text-fg-muted">
                {t('waitlistOnly')}
              </span>
            ) : seatsLeft !== null && seatsLeft <= 10 ? (
              <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-semibold text-accent">
                {t('seatsLeft', { count: seatsLeft })}
              </span>
            ) : null}
            <span className="text-fg-subtle">{t('going', { count: event.registered })}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function MemberCard({ member }: { member: MemberCardData }) {
  const t = useTranslations();
  return (
    <article className={cn(card, 'gap-4 p-5')}>
      <div className="flex items-center gap-3">
        <Avatar name={member.name} size="md" />
        <div className="min-w-0">
          <h3 className="truncate font-semibold">
            <Link href={`/members/${member.handle}`} className={stretched}>
              {member.name}
            </Link>
          </h3>
          <p className="truncate text-sm text-fg-muted">
            {member.headline || t(`options.segments.${member.segment}`)}
          </p>
        </div>
      </div>
      {member.skills.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={t('members.skills')}>
          {member.skills.slice(0, 4).map((skill) => (
            <li
              key={skill}
              className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-fg-muted"
            >
              {skill}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-auto flex items-center justify-between text-xs text-fg-subtle">
        <span>
          {t('gamification.level', { level: member.level })} ·{' '}
          {t('gamification.points', { count: member.points })}
        </span>
        {member.isMentor ? (
          <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-accent">
            {t('mentors.badge')}
          </span>
        ) : null}
      </div>
    </article>
  );
}

export function MentorCard({ mentor }: { mentor: MentorCardData }) {
  const t = useTranslations('mentors');
  const m = mentor.mentor;
  return (
    <article className={cn(card, 'gap-4 p-5')}>
      <div className="flex items-start gap-3">
        <Avatar name={mentor.name} size="md" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">
            <Link href={`/members/${mentor.handle}`} className={stretched}>
              {mentor.name}
            </Link>
          </h3>
          <p className="text-sm text-fg-muted">
            {[m.role, m.company].filter(Boolean).join(t('at')) || mentor.headline}
          </p>
        </div>
        {m.acceptingRequests ? (
          <span className="flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-success">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            {t('available')}
          </span>
        ) : null}
      </div>
      <ul className="flex flex-wrap gap-1.5" aria-label={t('expertise')}>
        {m.expertise.slice(0, 5).map((tag) => (
          <li
            key={tag}
            className="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-muted"
          >
            {tag}
          </li>
        ))}
      </ul>
      <dl className="mt-auto grid grid-cols-3 gap-2 rounded-control bg-surface-2 p-3 text-center">
        <div>
          <dt className="text-[0.6875rem] text-fg-subtle">{t('experience')}</dt>
          <dd className="text-sm font-semibold">{t('years', { count: m.yearsExperience })}</dd>
        </div>
        <div>
          <dt className="text-[0.6875rem] text-fg-subtle">{t('sessions')}</dt>
          <dd className="text-sm font-semibold tabular-nums">{m.sessionsCompleted}</dd>
        </div>
        <div>
          <dt className="text-[0.6875rem] text-fg-subtle">{t('rating')}</dt>
          <dd className="flex items-center justify-center gap-1 text-sm font-semibold">
            {m.rating === null ? (
              '—'
            ) : (
              <>
                <Stars
                  value={m.rating}
                  label={t('ratingLabel', { rating: m.rating })}
                  className="[&_svg]:size-3"
                />
                {m.rating}
              </>
            )}
          </dd>
        </div>
      </dl>
    </article>
  );
}
