'use client';

import type { EventDetail } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button, ButtonLink, buttonClasses } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { usePathname } from '@/i18n/navigation';
import { ApiClientError, cancelEventRegistration, registerForEvent } from '@/lib/api';
import { API_PATH } from '@/lib/env';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';
import { track } from '@/lib/track';

/** Register / waitlist / cancel, add to calendar, and the online link once registered. */
export function EventActions({ initial }: { initial: EventDetail }) {
  const t = useTranslations('events');
  const tErrors = useTranslations('errors');
  const { state } = useAuth();
  const pathname = usePathname();
  const [event, setEvent] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const ended = new Date(event.endsAt) <= new Date();
  const status = event.myRegistration?.status;
  const going = status === 'registered' || status === 'attended';
  const full = event.capacity !== null && event.registered >= event.capacity;

  const run = async (action: 'register' | 'cancel') => {
    setBusy(true);
    setError(null);
    try {
      if (action === 'register') track('event_register_click', { slug: event.slug });
      setEvent(
        action === 'register'
          ? await registerForEvent(event.slug)
          : await cancelEventRegistration(event.slug),
      );
    } catch (caught) {
      setError(
        caught instanceof ApiClientError && caught.code === 'EVENT_CLOSED'
          ? t('closed')
          : commonApiErrorMessage(caught, tErrors),
      );
      focusSoon(ref);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <FormAlert tone="error" ref={ref}>
          <p>{error}</p>
        </FormAlert>
      ) : null}

      <div aria-live="polite">
        {going ? (
          <p className="flex items-center gap-2 font-semibold text-success">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {status === 'attended' ? t('youAttended') : t('youAreGoing')}
          </p>
        ) : status === 'waitlisted' ? (
          <p className="font-semibold text-accent">{t('youAreWaitlisted')}</p>
        ) : null}
      </div>

      {event.status === 'cancelled' ? (
        <p className="rounded-control bg-danger-soft p-3 text-sm text-danger">
          {t('cancelledNotice')}
        </p>
      ) : ended ? (
        <p className="text-sm text-fg-muted">{t('ended')}</p>
      ) : state.status === 'signed-out' ? (
        <ButtonLink
          href={{ pathname: '/login', query: { next: pathname } }}
          size="lg"
          className="w-full"
        >
          {t('loginToRegister')}
        </ButtonLink>
      ) : going || status === 'waitlisted' ? (
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => void run('cancel')}
          className="w-full"
        >
          {busy
            ? t('working')
            : status === 'waitlisted'
              ? t('leaveWaitlist')
              : t('cancelRegistration')}
        </Button>
      ) : event.registrationOpen ? (
        <Button
          size="lg"
          disabled={busy || state.status === 'loading'}
          onClick={() => void run('register')}
          className="w-full"
        >
          {busy ? t('working') : full ? t('joinWaitlist') : t('register')}
        </Button>
      ) : (
        <p className="text-sm text-fg-muted">{t('closed')}</p>
      )}

      {going && event.onlineUrl && !ended ? (
        <a
          href={event.onlineUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({ variant: 'secondary', className: 'w-full' })}
        >
          {t('joinOnline')}
        </a>
      ) : null}
      {!ended && event.status === 'published' ? (
        <a
          href={`${API_PATH}/events/${event.slug}/calendar.ics`}
          className="text-center text-sm text-accent underline-offset-4 hover:underline"
        >
          {t('addToCalendar')}
        </a>
      ) : null}
    </div>
  );
}
