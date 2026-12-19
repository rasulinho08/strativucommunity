import { describe, expect, it } from 'vitest';
import { csvCell } from './admin.service.js';

describe('csvCell', () => {
  it('leaves plain values alone', () => {
    expect(csvCell('Aysel Məmmədova')).toBe('Aysel Məmmədova');
    expect(csvCell(null)).toBe('');
  });

  it('quotes commas, quotes and newlines (RFC 4180)', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"');
  });

  it('neutralises spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("http://evil")')).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('@cmd')).toBe("'@cmd");
  });
});
