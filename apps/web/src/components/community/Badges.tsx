import type { BadgeKey } from '@strativu/shared';
import { useTranslations } from 'next-intl';

const ICON: Record<BadgeKey, string> = {
  early_member: '🌱',
  profile_complete: '✅',
  first_event: '🎟️',
  regular: '🔁',
  writer: '✍️',
  mentor: '🧭',
  mentee: '🎓',
  helpful: '💬',
};

export function BadgeList({ badges }: { badges: BadgeKey[] }) {
  const t = useTranslations('gamification.badges');
  if (!badges.length) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label={t('label')}>
      {badges.map((badge) => (
        <li
          key={badge}
          title={t(`${badge}.hint`)}
          className="flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1 text-sm"
        >
          <span aria-hidden="true">{ICON[badge]}</span>
          {t(`${badge}.name`)}
        </li>
      ))}
    </ul>
  );
}

/** Progress to the next level as a bar with the numbers in text. */
export function LevelProgress({
  points,
  level,
}: {
  points: number;
  level: { level: number; current: number; next: number | null };
}) {
  const t = useTranslations('gamification');
  const pct =
    level.next === null ? 100 : ((points - level.current) / (level.next - level.current)) * 100;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">{t('level', { level: level.level })}</p>
        <p className="text-sm text-fg-muted tabular-nums">
          {level.next === null
            ? t('maxLevel')
            : t('toNext', { points: level.next - points, level: level.level + 1 })}
        </p>
      </div>
      <div
        className="h-2 rounded-full bg-surface-3"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label={t('progressLabel')}
      >
        <div
          className="h-full rounded-full bg-[image:var(--gradient-brand)]"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
    </div>
  );
}
