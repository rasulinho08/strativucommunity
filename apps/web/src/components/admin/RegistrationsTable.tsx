'use client';

import type { EventRegistrationItem, RegistrationStatus } from '@strativu/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { TextField } from '@/components/ui/TextField';
import { adminSetRegistration } from '@/lib/api';
import { cn } from '@/lib/cn';

const TONE: Record<RegistrationStatus, string> = {
  registered: 'bg-primary-soft text-accent',
  waitlisted: 'bg-surface-3 text-fg-muted',
  attended: 'bg-success-soft text-success',
  cancelled: 'bg-surface-3 text-fg-subtle line-through',
  no_show: 'bg-danger-soft text-danger',
};

/** Door list: search by name/email and check people in with one tap. */
export function RegistrationsTable({
  eventId,
  initial,
}: {
  eventId: string;
  initial: EventRegistrationItem[];
}) {
  const t = useTranslations('admin.events.registrations');
  const tStatus = useTranslations('admin.events.registrationStatuses');
  const format = useFormatter();
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle
      ? rows.filter((r) => `${r.member.name} ${r.member.email}`.toLowerCase().includes(needle))
      : rows;
  }, [rows, q]);

  const setStatus = async (id: string, status: RegistrationStatus) => {
    setBusy(id);
    try {
      const updated = await adminSetRegistration(eventId, id, status);
      setRows((list) => list.map((r) => (r.id === id ? updated : r)));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label={t('search')}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-sm"
      />
      <div className="overflow-x-auto rounded-panel border border-line">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-surface-2 text-left text-fg-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('member')}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('status')}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('registeredAt')}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">{t('actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{r.member.name}</p>
                  <p className="text-fg-muted">{r.member.email}</p>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      TONE[r.status],
                    )}
                  >
                    {tStatus(r.status)}
                  </span>
                  {r.checkedInAt ? (
                    <p className="mt-1 text-xs text-fg-subtle">
                      {format.dateTime(new Date(r.checkedInAt), {
                        timeStyle: 'short',
                        timeZone: 'Asia/Baku',
                      })}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  {format.dateTime(new Date(r.createdAt), {
                    dateStyle: 'medium',
                    timeZone: 'Asia/Baku',
                  })}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    {r.status !== 'attended' && r.status !== 'cancelled' ? (
                      <button
                        type="button"
                        disabled={busy === r.id}
                        onClick={() => void setStatus(r.id, 'attended')}
                        className="min-h-9 rounded-full bg-success px-3 text-xs font-semibold text-canvas disabled:opacity-60"
                      >
                        {t('checkIn')}
                      </button>
                    ) : null}
                    {r.status === 'registered' ? (
                      <button
                        type="button"
                        disabled={busy === r.id}
                        onClick={() => void setStatus(r.id, 'no_show')}
                        className="min-h-9 rounded-full border border-line-strong px-3 text-xs disabled:opacity-60"
                      >
                        {t('noShow')}
                      </button>
                    ) : null}
                    {r.status === 'waitlisted' ? (
                      <button
                        type="button"
                        disabled={busy === r.id}
                        onClick={() => void setStatus(r.id, 'registered')}
                        className="min-h-9 rounded-full border border-line-strong px-3 text-xs disabled:opacity-60"
                      >
                        {t('promote')}
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 ? <p className="p-6 text-center text-fg-muted">{t('empty')}</p> : null}
      </div>
    </div>
  );
}
