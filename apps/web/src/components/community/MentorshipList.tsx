'use client';

import type { MentorshipRequest } from '@strativu/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { actOnMentorship } from '@/lib/api';
import { cn } from '@/lib/cn';
import { FeedbackForm } from './FeedbackForm';

const TONE: Record<string, string> = {
  pending: 'bg-primary-soft text-accent',
  accepted: 'bg-success-soft text-success',
  completed: 'bg-surface-3 text-fg',
  declined: 'bg-danger-soft text-danger',
  cancelled: 'bg-surface-3 text-fg-muted',
};

/** Mentorship requests with the actions each side may take, and feedback once completed. */
export function MentorshipList({
  items,
  role,
}: {
  items: MentorshipRequest[];
  role: 'mentor' | 'mentee';
}) {
  const t = useTranslations('dashboard.mentorship');
  const format = useFormatter();
  const [rows, setRows] = useState(items);
  const [busy, setBusy] = useState<string | null>(null);
  const [rating, setRating] = useState<string | null>(null);

  const act = async (id: string, action: 'accept' | 'decline' | 'complete' | 'cancel') => {
    setBusy(id);
    try {
      const updated = await actOnMentorship(id, { action });
      setRows((list) => list.map((r) => (r.id === id ? updated : r)));
    } finally {
      setBusy(null);
    }
  };

  if (!rows.length)
    return (
      <p className="text-sm text-fg-muted">
        {role === 'mentor' ? t('emptyMentor') : t('emptyMentee')}
      </p>
    );
  return (
    <ul className="flex flex-col divide-y divide-line">
      {rows.map((r) => {
        const other = role === 'mentor' ? r.mentee : r.mentor;
        return (
          <li key={r.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold">{r.topic}</p>
                <p className="text-sm text-fg-muted">
                  <Link
                    href={`/members/${other.handle}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {other.name}
                  </Link>
                  {' · '}
                  {format.dateTime(new Date(r.createdAt), { dateStyle: 'medium' })}
                </p>
              </div>
              <span
                className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', TONE[r.status])}
              >
                {t(`status.${r.status}`)}
              </span>
            </div>
            {role === 'mentor' && r.status === 'pending' ? (
              <p className="text-sm whitespace-pre-line text-fg-muted">{r.message}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {role === 'mentor' && r.status === 'pending' ? (
                <>
                  <Button
                    size="sm"
                    disabled={busy === r.id}
                    onClick={() => void act(r.id, 'accept')}
                  >
                    {t('accept')}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy === r.id}
                    onClick={() => void act(r.id, 'decline')}
                  >
                    {t('decline')}
                  </Button>
                </>
              ) : null}
              {r.status === 'accepted' ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy === r.id}
                  onClick={() => void act(r.id, 'complete')}
                >
                  {t('complete')}
                </Button>
              ) : null}
              {role === 'mentee' && (r.status === 'pending' || r.status === 'accepted') ? (
                <Button
                  size="sm"
                  variant="quiet"
                  disabled={busy === r.id}
                  onClick={() => void act(r.id, 'cancel')}
                >
                  {t('cancel')}
                </Button>
              ) : null}
              {r.status === 'completed' && !r.myFeedbackGiven && rating !== r.id ? (
                <Button size="sm" onClick={() => setRating(r.id)}>
                  {role === 'mentee' ? t('rateMentor') : t('rateMentee')}
                </Button>
              ) : null}
            </div>
            {rating === r.id ? (
              <FeedbackForm
                kind={role === 'mentee' ? 'mentor' : 'mentee'}
                targetId={r.id}
                compact
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
