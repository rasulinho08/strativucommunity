/** Where the visitor came from: utm_source, else the referring social network, else "direct". */
export function visitSource(): string {
  if (typeof window === 'undefined') return '';
  const utm = new URLSearchParams(window.location.search).get('utm_source');
  if (utm) return utm.slice(0, 40);
  const host = (() => {
    try {
      return document.referrer ? new URL(document.referrer).hostname : '';
    } catch {
      return '';
    }
  })();
  const known: [RegExp, string][] = [
    [/linkedin|lnkd\.in/, 'linkedin'],
    [/instagram/, 'instagram'],
    [/(^|\.)x\.com|twitter|t\.co$/, 'x'],
    [/facebook|fb\.com/, 'facebook'],
    [/whatsapp|wa\.me/, 'whatsapp'],
    [/t\.me|telegram/, 'telegram'],
    [/google\./, 'google'],
  ];
  for (const [pattern, name] of known) if (pattern.test(host)) return name;
  if (host && host !== window.location.hostname) return host.slice(0, 40);
  return 'direct';
}
