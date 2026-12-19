'use client';

import { LANGUAGES, type Language, type NewsletterCampaign } from '@strativu/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Markdown } from '@/components/blog/Markdown';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import {
  adminCreateCampaign,
  adminDeleteCampaign,
  adminFetchCampaign,
  adminSendCampaign,
  adminTestCampaign,
  adminUpdateCampaign,
  ApiClientError,
} from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

type Alert = { tone: 'success' | 'error'; message: string } | null;

/** Write a campaign (Markdown with live preview), send a test, then send to everyone. */
export function CampaignEditor({
  campaign: initial,
  recipients,
  mailConfigured,
  adminEmail,
}: {
  campaign?: NewsletterCampaign;
  /** Confirmed subscribers per language, for the "will be sent to N people" line. */
  recipients: Record<Language | 'all', number>;
  mailConfigured: boolean;
  adminEmail: string;
}) {
  const t = useTranslations('admin.newsletter.editor');
  const tAll = useTranslations();
  const tErrors = useTranslations('errors');
  const format = useFormatter();
  const router = useRouter();

  const [campaign, setCampaign] = useState(initial);
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [preheader, setPreheader] = useState(initial?.preheader ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [language, setLanguage] = useState<Language | ''>(initial?.language ?? '');
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<Alert>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const [testEmail, setTestEmail] = useState(adminEmail);
  const [testing, setTesting] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const editable = !campaign || campaign.status === 'draft';
  const audience = recipients[language || 'all'];
  const dirty =
    !!campaign &&
    (subject !== campaign.subject ||
      preheader !== campaign.preheader ||
      content !== campaign.content ||
      (language || null) !== campaign.language);

  // While sending, poll the counters.
  useEffect(() => {
    if (campaign?.status !== 'sending') return;
    const id = window.setInterval(async () => {
      try {
        setCampaign(await adminFetchCampaign(campaign.id));
      } catch {
        // Keep the last numbers; the next tick retries.
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [campaign?.status, campaign?.id]);

  const show = (next: Alert) => {
    setAlert(next);
    focusSoon(alertRef);
  };
  const errorMessage = (error: unknown) => {
    if (error instanceof ApiClientError) {
      if (error.code === 'MAIL_NOT_CONFIGURED') return t('mailNotConfigured');
      if (error.code === 'CAMPAIGN_NOT_EDITABLE') return t('notEditable');
    }
    return commonApiErrorMessage(error, tErrors);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
      const body = { subject, preheader, content, language: language || null };
      if (campaign) {
        setCampaign(await adminUpdateCampaign(campaign.id, body));
        show({ tone: 'success', message: t('saved') });
        router.refresh();
      } else {
        const created = await adminCreateCampaign(body);
        router.replace(`/admin/newsletter/campaigns/${created.id}`);
      }
    } catch (error) {
      show({ tone: 'error', message: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    if (!campaign) return;
    setTesting(true);
    try {
      await adminTestCampaign(campaign.id, testEmail);
      show({ tone: 'success', message: t('testSent', { email: testEmail }) });
    } catch (error) {
      show({ tone: 'error', message: errorMessage(error) });
    } finally {
      setTesting(false);
    }
  };

  const sendAll = async () => {
    if (!campaign) return;
    setSending(true);
    try {
      setCampaign(await adminSendCampaign(campaign.id));
      setConfirmSend(false);
      show({ tone: 'success', message: t('sendStarted') });
    } catch (error) {
      show({ tone: 'error', message: errorMessage(error) });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {alert ? (
        <FormAlert tone={alert.tone} ref={alertRef}>
          <p>{alert.message}</p>
        </FormAlert>
      ) : null}

      {!mailConfigured ? (
        <p
          role="status"
          className="rounded-control border border-danger/50 bg-danger-soft p-4 text-sm text-danger"
        >
          {t('mailNotConfigured')}
        </p>
      ) : null}

      {campaign && campaign.status !== 'draft' ? (
        <section
          aria-labelledby="send-status"
          className="rounded-panel border border-line bg-surface p-5 shadow-1"
        >
          <h2 id="send-status" className="mb-3 font-semibold">
            {t(`status.${campaign.status}`)}
          </h2>
          <div
            className="h-2 rounded-full bg-surface-3"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={campaign.recipients}
            aria-valuenow={campaign.sent + campaign.failed}
            aria-label={t('progress')}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{
                width: `${campaign.recipients ? ((campaign.sent + campaign.failed) / campaign.recipients) * 100 : 100}%`,
              }}
            />
          </div>
          <p className="mt-3 text-sm text-fg-muted" aria-live="polite">
            {t('counts', {
              sent: campaign.sent,
              failed: campaign.failed,
              total: campaign.recipients,
            })}
            {campaign.sentAt
              ? ` · ${format.dateTime(new Date(campaign.sentAt), { dateStyle: 'medium', timeStyle: 'short' })}`
              : ''}
          </p>
          {campaign.lastError ? (
            <p className="mt-2 font-mono text-xs break-words text-danger">{campaign.lastError}</p>
          ) : null}
        </section>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-2">
        <form
          noValidate
          onSubmit={(event) => void save(event)}
          aria-label={t('formLabel')}
          className="flex flex-col gap-5"
        >
          <TextField
            label={t('subject')}
            value={subject}
            maxLength={150}
            required
            disabled={!editable}
            onChange={(e) => setSubject(e.target.value)}
          />
          <TextField
            label={t('preheader')}
            optionalLabel={tAll('common.optional')}
            hint={t('preheaderHint')}
            value={preheader}
            maxLength={150}
            disabled={!editable}
            onChange={(e) => setPreheader(e.target.value)}
          />
          <SelectField
            label={t('audience')}
            value={language}
            disabled={!editable}
            onChange={(e) => setLanguage(e.target.value as Language | '')}
            options={[
              { value: '', label: t('audienceAll', { count: recipients.all }) },
              ...LANGUAGES.map((value) => ({
                value,
                label: t('audienceLanguage', {
                  language: tAll(`blog.languages.${value}`),
                  count: recipients[value],
                }),
              })),
            ]}
          />
          <TextAreaField
            label={t('content')}
            hint={t('contentHint')}
            value={content}
            rows={18}
            disabled={!editable}
            className="[&_textarea]:font-mono [&_textarea]:text-sm"
            onChange={(e) => setContent(e.target.value)}
          />
          {editable ? (
            <SubmitButton
              busy={saving}
              busyLabel={tAll('common.saving')}
              size="md"
              className="self-start"
            >
              {campaign ? tAll('common.save') : t('create')}
            </SubmitButton>
          ) : null}
        </form>

        <section aria-labelledby="preview-title" className="flex flex-col gap-3">
          <h2 id="preview-title" className="font-semibold">
            {t('preview')}
          </h2>
          <div className="rounded-panel border border-line bg-canvas-2 p-4 sm:p-6">
            <p className="mb-1 text-xs text-fg-subtle">{t('previewFrom')}</p>
            <p className="font-semibold">{subject || t('subjectPlaceholder')}</p>
            {preheader ? <p className="text-sm text-fg-muted">{preheader}</p> : null}
            <div className="mt-4 rounded-panel border border-line bg-surface p-5 text-base">
              {content.trim() ? (
                <Markdown>{content}</Markdown>
              ) : (
                <p className="text-fg-subtle">{t('previewEmpty')}</p>
              )}
            </div>
          </div>
        </section>
      </div>

      {campaign && campaign.status === 'draft' ? (
        <section
          aria-labelledby="send-title"
          className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-5 shadow-1 sm:p-6"
        >
          <h2 id="send-title" className="text-heading font-semibold">
            {t('sendTitle')}
          </h2>
          {dirty ? <p className="text-sm text-danger">{t('saveFirst')}</p> : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <TextField
              className="sm:w-80"
              label={t('testEmail')}
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
            />
            <Button
              variant="secondary"
              disabled={testing || dirty || !mailConfigured}
              onClick={() => void sendTest()}
            >
              {testing ? t('testSending') : t('sendTest')}
            </Button>
          </div>
          <div className="flex flex-col gap-3 border-t border-line pt-5">
            <p className="text-fg-muted">{t('sendBody', { count: audience })}</p>
            {confirmSend ? (
              <div className="flex flex-wrap gap-3">
                <Button disabled={sending} onClick={() => void sendAll()}>
                  {sending ? t('sending') : t('sendConfirm', { count: audience })}
                </Button>
                <Button variant="secondary" onClick={() => setConfirmSend(false)}>
                  {tAll('common.cancel')}
                </Button>
              </div>
            ) : (
              <Button
                className="self-start"
                disabled={dirty || !mailConfigured || audience === 0}
                onClick={() => setConfirmSend(true)}
              >
                {t('sendAll')}
              </Button>
            )}
          </div>
        </section>
      ) : null}

      {campaign && campaign.status !== 'sending' ? (
        <section className="flex flex-col items-start gap-3 border-t border-line pt-6">
          {confirmDelete ? (
            <div className="flex flex-wrap gap-3">
              <Button
                variant="danger"
                onClick={async () => {
                  try {
                    await adminDeleteCampaign(campaign.id);
                    router.replace('/admin/newsletter');
                  } catch (error) {
                    show({ tone: 'error', message: errorMessage(error) });
                  }
                }}
              >
                {t('deleteConfirm')}
              </Button>
              <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                {tAll('common.cancel')}
              </Button>
            </div>
          ) : (
            <Button
              variant="secondary"
              className="hover:border-danger"
              onClick={() => setConfirmDelete(true)}
            >
              {t('delete')}
            </Button>
          )}
        </section>
      ) : null}
    </div>
  );
}
