'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useRouter } from '@/i18n/navigation';
import { adminRevokeAllSessions, adminRevokeSession } from '@/lib/api';
import { commonApiErrorMessage } from '@/lib/forms';

/** Sign out one browser, or (with memberId) all of a member's browsers. Two-step. */
export function RevokeButton({
  sessionId,
  memberId,
  label,
}: {
  sessionId?: string;
  memberId?: string;
  label: string;
}) {
  const t = useTranslations('admin.sessions');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      if (sessionId) await adminRevokeSession(sessionId);
      else if (memberId) await adminRevokeAllSessions(memberId);
      router.refresh();
      setConfirming(false);
    } catch (caught) {
      setError(commonApiErrorMessage(caught, tErrors));
    } finally {
      setBusy(false);
    }
  };

  if (!confirming) {
    return (
      <Button
        variant="secondary"
        className="min-h-9 px-3 text-xs hover:border-danger"
        onClick={() => setConfirming(true)}
      >
        {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        variant="danger"
        className="min-h-9 px-3 text-xs"
        disabled={busy}
        aria-disabled={busy}
        onClick={() => void run()}
      >
        {busy ? t('revoking') : t('confirm')}
      </Button>
      <Button
        variant="secondary"
        className="min-h-9 px-3 text-xs"
        onClick={() => setConfirming(false)}
      >
        {t('cancel')}
      </Button>
      {error ? (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}
