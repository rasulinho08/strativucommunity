'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { recordBooking } from '@/lib/api';
import { track } from '@/lib/track';
import { visitSource } from './source';

type Props = { calendlyUrl: string; mentorHandle: string; mentorName: string };

/**
 * Step 1: the visitor writes what they want to discuss. Step 2: the Calendly widget opens with
 * that topic prefilled (first custom question) plus name/email when signed in. When Calendly
 * reports "event scheduled" we record the booking so the programme stays measurable.
 */
export function CalendlyBooking({ calendlyUrl, mentorHandle, mentorName }: Props) {
  const t = useTranslations('mentorship.booking');
  const { state } = useAuth();
  const [topic, setTopic] = useState('');
  const [step, setStep] = useState<'topic' | 'calendar' | 'done'>('topic');
  const [error, setError] = useState<string | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (step !== 'calendar') return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== 'https://calendly.com') return;
      const data = e.data as {
        event?: string;
        payload?: { event?: { uri?: string }; invitee?: { uri?: string } };
      };
      if (data?.event !== 'calendly.event_scheduled') return;
      setStep('done');
      track('mentorship_booked', { mentor: mentorHandle });
      void recordBooking({
        mentorHandle,
        topic,
        eventUri: data.payload?.event?.uri ?? null,
        inviteeUri: data.payload?.invitee?.uri ?? null,
        source: visitSource(),
      }).catch(() => undefined);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [step, mentorHandle, topic]);

  const src = (() => {
    const url = new URL(calendlyUrl);
    url.searchParams.set('embed_type', 'Inline');
    url.searchParams.set('hide_gdpr_banner', '1');
    if (typeof window !== 'undefined') url.searchParams.set('embed_domain', window.location.host);
    url.searchParams.set('a1', topic);
    url.searchParams.set('utm_source', 'strativu-community');
    if (state.status === 'signed-in') {
      url.searchParams.set('name', state.user.name);
      url.searchParams.set('email', state.user.email);
    }
    return url.toString();
  })();

  if (step === 'done') {
    return (
      <FormAlert tone="success">
        <p className="font-semibold">{t('doneTitle')}</p>
        <p>{t('doneBody', { name: mentorName })}</p>
      </FormAlert>
    );
  }

  if (step === 'calendar') {
    return (
      <div className="flex flex-col gap-3" ref={frameRef}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-fg-muted">
            {t('topicLabel')}: <span className="font-semibold text-fg">{topic}</span>
          </p>
          <button
            type="button"
            onClick={() => setStep('topic')}
            className="min-h-9 rounded-full px-3 text-accent hover:bg-surface-2"
          >
            {t('changeTopic')}
          </button>
        </div>
        <iframe
          title={t('frameTitle', { name: mentorName })}
          src={src}
          className="h-[44rem] w-full rounded-panel border border-line bg-surface"
          loading="lazy"
        />
        <p className="text-xs text-fg-subtle">
          {t('fallback')}{' '}
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline-offset-4 hover:underline"
          >
            {t('openCalendly')}
          </a>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (topic.trim().length < 10) {
          setError(t('topicTooShort'));
          return;
        }
        setError(null);
        track('mentorship_pick_time', { mentor: mentorHandle });
        setStep('calendar');
        requestAnimationFrame(() =>
          frameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        );
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      {error ? (
        <FormAlert tone="error">
          <p>{error}</p>
        </FormAlert>
      ) : null}
      <TextAreaField
        label={t('topicLabel')}
        hint={t('topicHint')}
        value={topic}
        rows={4}
        maxLength={500}
        onChange={(e) => setTopic(e.target.value)}
        required
      />
      <Button type="submit" size="lg" className="self-start">
        {t('pickTime')}
      </Button>
      <p className="text-xs text-fg-subtle">{t('afterBooking')}</p>
    </form>
  );
}
