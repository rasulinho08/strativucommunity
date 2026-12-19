'use client';

import type { EventCategory } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextField } from '@/components/ui/TextField';
import {
  adminCreateCategory,
  adminDeleteCategory,
  adminUpdateCategory,
  ApiClientError,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize('NFKD')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .slice(0, 20);

export function EventTypesManager({ initial }: { initial: EventCategory[] }) {
  const t = useTranslations('admin.eventTypes');
  const tErrors = useTranslations('errors');
  const [rows, setRows] = useState(initial);
  const [nameAz, setNameAz] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slug, setSlug] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const fail = (caught: unknown) => {
    const code = caught instanceof ApiClientError ? caught.code : null;
    setAlert({
      tone: 'error',
      message:
        code === 'SLUG_TAKEN'
          ? t('slugTaken')
          : code === 'CATEGORY_IN_USE'
            ? t('inUse')
            : code === 'VALIDATION_FAILED'
              ? t('invalid')
              : commonApiErrorMessage(caught, tErrors),
    });
    focusSoon(ref);
  };

  const patch = async (row: EventCategory, change: Partial<EventCategory>) => {
    setBusy(row.id);
    try {
      const updated = await adminUpdateCategory(row.id, {
        nameAz: change.nameAz,
        nameEn: change.nameEn,
        active: change.active,
        sortOrder: change.sortOrder,
      });
      setRows((list) =>
        list.map((r) => (r.id === row.id ? { ...r, ...updated, events: r.events } : r)),
      );
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {alert ? (
        <FormAlert tone={alert.tone} ref={ref}>
          <p>{alert.message}</p>
        </FormAlert>
      ) : null}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy('new');
          setAlert(null);
          try {
            const created = await adminCreateCategory({
              slug: slug || slugify(nameEn || nameAz),
              nameAz,
              nameEn,
              sortOrder: rows.length,
            });
            setRows((list) => [...list, created]);
            setNameAz('');
            setNameEn('');
            setSlug('');
            setAlert({ tone: 'success', message: t('created') });
            focusSoon(ref);
          } catch (caught) {
            fail(caught);
          } finally {
            setBusy(null);
          }
        }}
        className="grid gap-4 rounded-panel border border-line bg-surface p-5 shadow-1 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end"
      >
        <TextField
          label={t('nameAz')}
          value={nameAz}
          minLength={2}
          maxLength={60}
          onChange={(e) => setNameAz(e.target.value)}
          required
        />
        <TextField
          label={t('nameEn')}
          value={nameEn}
          minLength={2}
          maxLength={60}
          onChange={(e) => setNameEn(e.target.value)}
          required
        />
        <TextField
          label={t('slug')}
          hint={t('slugHint')}
          value={slug}
          placeholder={slugify(nameEn || nameAz)}
          maxLength={20}
          onChange={(e) => setSlug(e.target.value.toLowerCase())}
        />
        <SubmitButton busy={busy === 'new'} busyLabel={t('adding')}>
          {t('add')}
        </SubmitButton>
      </form>

      <div className="overflow-x-auto rounded-panel border border-line">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-surface-2 text-left text-fg-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('nameAz')}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('nameEn')}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('slug')}
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                {t('events')}
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                {t('status')}
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">{t('actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id} className={cn(!row.active && 'opacity-60')}>
                <td className="px-4 py-2">
                  <input
                    aria-label={`${t('nameAz')}: ${row.slug}`}
                    defaultValue={row.nameAz}
                    onBlur={(e) =>
                      e.target.value !== row.nameAz &&
                      e.target.value.trim().length >= 2 &&
                      void patch(row, { nameAz: e.target.value })
                    }
                    className="min-h-10 w-full rounded-control border border-transparent bg-transparent px-2 hover:border-line focus:border-field"
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    aria-label={`${t('nameEn')}: ${row.slug}`}
                    defaultValue={row.nameEn}
                    onBlur={(e) =>
                      e.target.value !== row.nameEn &&
                      e.target.value.trim().length >= 2 &&
                      void patch(row, { nameEn: e.target.value })
                    }
                    className="min-h-10 w-full rounded-control border border-transparent bg-transparent px-2 hover:border-line focus:border-field"
                  />
                </td>
                <td className="px-4 py-2 font-mono text-xs text-fg-muted">{row.slug}</td>
                <td className="px-4 py-2 text-right tabular-nums">{row.events ?? 0}</td>
                <td className="px-4 py-2">{row.active ? t('active') : t('inactive')}</td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy === row.id}
                      onClick={() => void patch(row, { active: !row.active })}
                    >
                      {row.active ? t('deactivate') : t('activate')}
                    </Button>
                    {!row.events ? (
                      <Button
                        size="sm"
                        variant="quiet"
                        disabled={busy === row.id}
                        onClick={async () => {
                          if (!window.confirm(t('deleteConfirm', { name: row.nameAz }))) return;
                          try {
                            await adminDeleteCategory(row.id);
                            setRows((list) => list.filter((r) => r.id !== row.id));
                          } catch (caught) {
                            fail(caught);
                          }
                        }}
                      >
                        {t('delete')}
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-fg-muted">{t('note')}</p>
    </div>
  );
}
