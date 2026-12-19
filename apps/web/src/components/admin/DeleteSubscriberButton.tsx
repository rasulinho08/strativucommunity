'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useRouter } from '@/i18n/navigation';
import { adminDeleteSubscriber } from '@/lib/api';

/** Erase a subscriber (two-step). */
export function DeleteSubscriberButton({ id, email }: { id: string; email: string }) {
  const t = useTranslations('admin.newsletter');
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!confirming) {
    return (
      <Button
        variant="secondary"
        className="min-h-9 px-3 text-xs hover:border-danger"
        aria-label={t('deleteLabel', { email })}
        onClick={() => setConfirming(true)}
      >
        {t('delete')}
      </Button>
    );
  }
  return (
    <span className="inline-flex gap-2">
      <Button
        variant="danger"
        className="min-h-9 px-3 text-xs"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await adminDeleteSubscriber(id);
            router.refresh();
          } finally {
            setBusy(false);
            setConfirming(false);
          }
        }}
      >
        {t('deleteConfirm')}
      </Button>
      <Button
        variant="secondary"
        className="min-h-9 px-3 text-xs"
        onClick={() => setConfirming(false)}
      >
        {t('cancel')}
      </Button>
    </span>
  );
}
