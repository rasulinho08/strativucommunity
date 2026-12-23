import { z } from 'zod';
import type { Paginated } from './admin.js';

/** Where an application to the mentorship programme stands. */
export const APPLICATION_STAGES = ['new', 'shortlisted', 'accepted', 'declined'] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

const cell = (max: number) => z.string().trim().max(max);

/** One response from the Google Form; `answers` keeps every question in the form's order. */
export const applicationRowSchema = z.object({
  submittedAt: z.iso.datetime(),
  name: cell(120).min(1),
  email: z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(254)),
  phone: cell(60),
  linkedin: cell(500),
  answers: z.array(z.object({ q: cell(300), a: cell(3000) })).max(40),
});
export type ApplicationRow = z.output<typeof applicationRowSchema>;

export const importApplicationsSchema = z.object({
  rows: z.array(applicationRowSchema).min(1).max(100),
});
export type ImportApplicationsInput = z.input<typeof importApplicationsSchema>;
export interface ImportApplicationsResult {
  created: number;
  /** Already imported earlier (same email and time); their stage and note are kept. */
  skipped: number;
}

export const updateApplicationSchema = z.object({
  stage: z.enum(APPLICATION_STAGES).optional(),
  note: cell(1000).optional(),
});
export type UpdateApplicationInput = z.input<typeof updateApplicationSchema>;

export const applicationListQuerySchema = z.object({
  stage: z.enum(APPLICATION_STAGES).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export interface ApplicationItem extends ApplicationRow {
  id: string;
  stage: ApplicationStage;
  note: string;
  /** Set when someone with this email already has an account. */
  memberId: string | null;
}
export type ApplicationList = Paginated<ApplicationItem> & {
  counts: Record<ApplicationStage, number>;
};

/** Splits CSV (downloaded) or tab-separated text (copied from the sheet), quotes included. */
export function parseTable(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.slice(0, src.search(/[\r\n]|$/));
  const sep = firstLine.includes('\t') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c !== '"') value += c;
      else if (src[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && value === '') quoted = true;
    else if (c === sep) {
      row.push(value);
      value = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else value += c;
  }
  if (value || row.length) rows.push([...row, value]);
  return rows.filter((r) => r.some((v) => v.trim()));
}

/** Google writes 12/21/2026 21:14:36 (US) or 21.12.2026 21:14:36; the form runs on Baku time. */
function parseTimestamp(raw: string): string | null {
  const m =
    /^(\d{1,2})([./])(\d{1,2})[./](\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AP])M)?$/i.exec(
      raw.trim(),
    );
  if (!m) return null;
  const [first, second] = [Number(m[1]), Number(m[3])];
  const dayFirst = m[2] === '.' || first > 12;
  const [day, month] = dayFirst ? [first, second] : [second, first];
  let hour = Number(m[5]);
  if (m[8]) hour = (hour % 12) + (m[8].toUpperCase() === 'P' ? 12 : 0);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) return null;
  const utc = Date.UTC(Number(m[4]), month - 1, day, hour - 4, Number(m[6]), Number(m[7] ?? 0));
  return new Date(utc).toISOString();
}

export interface ParsedApplications {
  rows: ApplicationRow[];
  /** Sheet row numbers that lack a valid name, email or time. */
  invalid: number[];
  /** False when the name, email or timestamp column is missing. */
  recognised: boolean;
}

/** Reads the responses sheet by its headings, so reordered or added questions still work. */
export function parseApplications(text: string): ParsedApplications {
  const [head, ...body] = parseTable(text);
  const titles = (head ?? []).map((h) => h.replace(/\s+/g, ' ').trim());
  const find = (re: RegExp) => titles.findIndex((h) => re.test(h));
  const at = {
    time: find(/^(timestamp|vaxt|tarix)/i),
    name: find(/soyad|full name|^name/i),
    email: find(/e-?mail|e-?po[çc]t/i),
    phone: find(/telefon|phone/i),
    linkedin: find(/linkedin/i),
  };
  if (at.time < 0 || at.name < 0 || at.email < 0)
    return { rows: [], invalid: [], recognised: false };
  const own = new Set(Object.values(at));
  const rows: ApplicationRow[] = [];
  const invalid: number[] = [];
  body.forEach((cells, i) => {
    const get = (n: number, max: number) => (n < 0 ? '' : (cells[n] ?? '').trim().slice(0, max));
    const parsed = applicationRowSchema.safeParse({
      submittedAt: parseTimestamp(get(at.time, 40)) ?? '',
      name: get(at.name, 120),
      email: get(at.email, 254),
      phone: get(at.phone, 60),
      linkedin: get(at.linkedin, 500),
      answers: titles
        .map((q, n) => ({ q: q.slice(0, 300), a: get(n, 3000), n }))
        .filter((x) => !own.has(x.n) && x.q && x.a)
        .slice(0, 40)
        .map(({ q, a }) => ({ q, a })),
    });
    if (parsed.success) rows.push(parsed.data);
    else invalid.push(i + 2);
  });
  return { rows, invalid, recognised: true };
}
