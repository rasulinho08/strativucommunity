import { describe, expect, it } from 'vitest';
import { parseApplications } from './applications.js';

const HEAD =
  'Timestamp,Adınız və soyadınız,E-mail ünvanınız,Telefon nömrəniz,LinkedIn,"Sual, ""bir"""';

describe('parseApplications', () => {
  it('reads CSV with quotes, commas and line breaks', () => {
    const { rows, invalid } = parseApplications(
      `${HEAD}\r\n12/21/2026 21:14:36,Test Şəxs,Test@Example.com,050,www.linkedin.com/in/x,"a, b\nc ""d"""\r\n`,
    );
    expect(invalid).toEqual([]);
    expect(rows).toEqual([
      {
        submittedAt: '2026-12-21T17:14:36.000Z',
        name: 'Test Şəxs',
        email: 'test@example.com',
        phone: '050',
        linkedin: 'www.linkedin.com/in/x',
        answers: [{ q: 'Sual, "bir"', a: 'a, b\nc "d"' }],
      },
    ]);
  });
  it('reads cells pasted from the sheet, day-first dates, and reports bad rows', () => {
    const { rows, invalid } = parseApplications(
      'Timestamp\tAd və soyad\tE-mail\n23.12.2026 0:56:28\tA B\ta@b.co\n23.12.2026 1:00:00\tC D\tnope',
    );
    expect(rows.map((r) => r.submittedAt)).toEqual(['2026-12-22T20:56:28.000Z']);
    expect(invalid).toEqual([3]);
  });
  it('refuses a table without the expected columns', () => {
    expect(parseApplications('a,b\n1,2').recognised).toBe(false);
  });
});
