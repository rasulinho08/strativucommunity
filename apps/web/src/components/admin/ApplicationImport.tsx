'use client';

import { parseApplications, type ApplicationRow, type ParsedApplications } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { useRouter } from '@/i18n/navigation';
import { adminImportApplications } from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

/** The API takes 50 KB a request, so long sheets go in several. */
const BATCH_BYTES = 40_000;

function batches(rows: ApplicationRow[]): ApplicationRow[][] {
  const out: ApplicationRow[][] = [];
  const encoder = new TextEncoder();
  let size = Infinity;
  for (const row of rows) {
    const bytes = encoder.encode(JSON.stringify(row)).length + 1;
    if (size + bytes > BATCH_BYTES || out.at(-1)!.length >= 100) {
      out.push([]);
      size = 0;
    }
    out.at(-1)!.push(row);
    size += bytes;
  }
  return out;
}

/**
 * Brings in the Google Form's responses: drop the CSV, or copy the cells in the sheet and paste
 * them. The sheet itself can stay private. Shows what was read before anything is saved.
 */
export function ApplicationImport({ open }: { open: boolean }) {
  const t = useTranslations('admin.mentorship.import');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const pasteId = useId();
  const [parsed, setParsed] = useState<ParsedApplications | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const alert = useRef<HTMLDivElement>(null);

  const read = (text: string) => {
    if (!text.trim()) return;
    const next = parseApplications(text);
    const usable = next.recognised && next.rows.length > 0;
    setParsed(usable ? next : null);
    setResult(
      usable ? null : { tone: 'error', message: t(next.recognised ? 'empty' : 'unrecognised') },
    );
    if (!usable) focusSoon(alert);
  };
  const readFile = async (file: File | undefined) => {
    if (file) read(await file.text());
  };

  const save = async () => {
    if (!parsed) return;
    setBusy(true);
    setResult(null);
    let created = 0;
    let skipped = 0;
    try {
      for (const rows of batches(parsed.rows)) {
        const done = await adminImportApplications({ rows });
        created += done.created;
        skipped += done.skipped;
      }
      setParsed(null);
      setResult({ tone: 'success', message: t('done', { created, skipped }) });
    } catch (error) {
      setResult({ tone: 'error', message: commonApiErrorMessage(error, tErrors) });
    } finally {
      setBusy(false);
      router.refresh();
      focusSoon(alert);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <details open={open} className="rounded-panel border border-line bg-surface">
        <summary className="flex min-h-12 cursor-pointer items-center px-5 font-semibold">
          {t('title')}
        </summary>
        <div className="flex flex-col gap-4 border-t border-line p-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                void readFile(e.dataTransfer.files[0]);
              }}
              className={cn(
                'flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border border-dashed p-5 text-center focus-within:outline-2 focus-within:outline-accent',
                over ? 'border-primary bg-primary-soft' : 'border-field hover:bg-surface-2',
              )}
            >
              <span className="font-semibold">{t('file')}</span>
              <span className="text-sm text-fg-muted">{t('fileHint')}</span>
              <input
                type="file"
                className="sr-only"
                onChange={(e) => {
                  void readFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            <div className="flex flex-col gap-2">
              <label htmlFor={pasteId} className="font-semibold">
                {t('paste')}
              </label>
              <textarea
                id={pasteId}
                value=""
                onChange={(e) => read(e.target.value)}
                placeholder={t('pasteHint')}
                className="min-h-24 flex-1 resize-none rounded-control border border-field bg-canvas p-3 focus-visible:border-accent"
              />
            </div>
          </div>
          {parsed ? (
            <div className="flex flex-col gap-3 rounded-control bg-surface-2 p-4">
              <p className="font-semibold">{t('found', { count: parsed.rows.length })}</p>
              <p className="text-sm text-fg-muted">{parsed.rows.map((r) => r.name).join(', ')}</p>
              {parsed.invalid.length ? (
                <p className="text-sm text-danger">
                  {t('invalid', { rows: parsed.invalid.join(', ') })}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={busy} onClick={() => void save()}>
                  {busy ? t('saving') : t('save', { count: parsed.rows.length })}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setParsed(null)}
                >
                  {t('cancel')}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </details>
      {result ? (
        <FormAlert tone={result.tone} ref={alert}>
          <p>{result.message}</p>
        </FormAlert>
      ) : null}
    </div>
  );
}
