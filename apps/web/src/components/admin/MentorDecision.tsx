'use client';

import type { MentorStatus } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useRouter } from '@/i18n/navigation';
import { adminDecideMentor } from '@/lib/api';

export function MentorDecision({ memberId, status }: { memberId: string; status: MentorStatus }) {
  const t = useTranslations('admin.mentors');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const decide = async (next: 'approved' | 'rejected' | 'paused') => {
    setBusy(true);
    try {
      await adminDecideMentor(memberId, next);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      {status !== 'approved' ? (
        <Button size="sm" disabled={busy} onClick={() => void decide('approved')}>
          {t('approve')}
        </Button>
      ) : null}
      {status === 'pending' ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => void decide('rejected')}
        >
          {t('reject')}
        </Button>
      ) : null}
      {status === 'approved' ? (
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void decide('paused')}>
          {t('pause')}
        </Button>
      ) : null}
    </div>
  );
}
