'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { ButtonLink } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { usePathname } from '@/i18n/navigation';
import { ApiClientError, requestMentorship } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';
import { track } from '@/lib/track';

export function MentorshipRequestForm({
  mentorId,
  accepting,
}: {
  mentorId: string;
  accepting: boolean;
}) {
  const t = useTranslations('mentors.request');
  const tErrors = useTranslations('errors');
  const { state } = useAuth();
  const pathname = usePathname();
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  if (!accepting) return <p className="text-sm text-fg-muted">{t('notAccepting')}</p>;
  if (state.status === 'signed-out') {
    return (
      <ButtonLink href={{ pathname: '/login', query: { next: pathname } }} className="w-full">
        {t('login')}
      </ButtonLink>
    );
  }
  if (state.status === 'signed-in' && state.user.id === mentorId) return null;
  if (alert?.tone === 'success')
    return (
      <FormAlert tone="success" ref={ref}>
        <p>{alert.message}</p>
      </FormAlert>
    );

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setAlert(null);
        track('mentor_request_click', { mentorId });
        try {
          await requestMentorship({ mentorId, topic, message });
          setAlert({ tone: 'success', message: t('sent') });
        } catch (caught) {
          const code = caught instanceof ApiClientError ? caught.code : null;
          setAlert({
            tone: 'error',
            message:
              code === 'MENTOR_UNAVAILABLE'
                ? t('notAccepting')
                : code === 'MENTORSHIP_ACTION_INVALID'
                  ? t('alreadyOpen')
                  : code === 'VALIDATION_FAILED'
                    ? t('invalid')
                    : commonApiErrorMessage(caught, tErrors),
          });
        } finally {
          setBusy(false);
          focusSoon(ref);
        }
      }}
      className="flex flex-col gap-4"
    >
      {alert ? (
        <FormAlert tone={alert.tone} ref={ref}>
          <p>{alert.message}</p>
        </FormAlert>
      ) : null}
      <TextField
        label={t('topic')}
        value={topic}
        maxLength={120}
        onChange={(e) => setTopic(e.target.value)}
        required
      />
      <TextAreaField
        label={t('message')}
        hint={t('messageHint')}
        value={message}
        rows={4}
        maxLength={1500}
        onChange={(e) => setMessage(e.target.value)}
        required
      />
      <SubmitButton busy={busy} busyLabel={t('sending')} size="md">
        {t('submit')}
      </SubmitButton>
    </form>
  );
}
