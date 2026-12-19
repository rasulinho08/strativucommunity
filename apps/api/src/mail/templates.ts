import type { Language } from '@strativu/shared';
import { Marked } from 'marked';

/** Escape text for HTML. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Raw HTML inside the Markdown is shown as text, never rendered; links must be http(s)/mailto.
const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens);
      if (!/^(https?:|mailto:)/i.test(href)) return label;
      return `<a href="${escapeHtml(href)}" style="color:#0a6fe0;text-decoration:underline">${label}</a>`;
    },
    image({ href, text }) {
      if (!/^https:\/\//i.test(href)) return '';
      return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}" style="max-width:100%;height:auto;border-radius:12px;display:block;margin:16px 0" />`;
    },
  },
});

export function markdownToEmailHtml(markdown: string): string {
  return marked.parse(markdown, { async: false });
}

/** Plain-text version of the Markdown, for the text/plain part. */
export function markdownToText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|\*|_|`)/g, '')
    .trim();
}

const COPY = {
  az: {
    footer: 'Bu məktubu Strativu Community bülleteninə abunə olduğunuz üçün alırsınız.',
    unsubscribe: 'Abunəlikdən çıxın',
    confirmSubject: 'Strativu Community bülletenə abunəliyinizi təsdiqləyin',
    confirmTitle: 'Abunəliyinizi təsdiqləyin',
    confirmBody:
      'Strativu Community bülletenə abunə olmaq istədiyinizi təsdiqləmək üçün düyməyə klikləyin. Bu siz deyilsinizsə, bu məktubu nəzərə almayın: abunə olmayacaqsınız.',
    confirmButton: 'Abunəliyi təsdiqlə',
    linkFallback: 'Düymə işləmirsə, bu keçidi brauzerdə açın:',
  },
  en: {
    footer: 'You are receiving this because you subscribed to the Strativu Community newsletter.',
    unsubscribe: 'Unsubscribe',
    confirmSubject: 'Confirm your Strativu Community newsletter subscription',
    confirmTitle: 'Confirm your subscription',
    confirmBody:
      "Click the button to confirm you want the Strativu Community newsletter. If this wasn't you, ignore this email: you won't be subscribed.",
    confirmButton: 'Confirm subscription',
    linkFallback: "If the button doesn't work, open this link in your browser:",
  },
} as const;

export function mailCopy(language: Language) {
  return COPY[language];
}

/**
 * Email-client-safe layout: tables, inline styles, light background, 600px column. The brand
 * colours match the website (strativu.com palette).
 */
export function emailLayout(options: {
  language: Language;
  siteUrl: string;
  preheader?: string;
  bodyHtml: string;
  unsubscribeUrl?: string;
}): string {
  const copy = COPY[options.language];
  const preheader = options.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(options.preheader)}</div>`
    : '';
  const unsubscribe = options.unsubscribeUrl
    ? `<p style="margin:8px 0 0"><a href="${escapeHtml(options.unsubscribeUrl)}" style="color:#4b566a;text-decoration:underline">${copy.unsubscribe}</a></p>`
    : '';
  return `<!doctype html>
<html lang="${options.language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Strativu Community</title></head>
<body style="margin:0;padding:0;background:#f2f5f9;font-family:Manrope,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0a0e16">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f9;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 8px 20px;font-size:18px;font-weight:700;letter-spacing:-0.01em">
<a href="${escapeHtml(options.siteUrl)}" style="color:#0a0e16;text-decoration:none">Strativu <span style="color:#0a6fe0">Community</span></a>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e2e7ef;border-radius:18px;padding:32px 28px;font-size:16px;line-height:1.65">
${options.bodyHtml}
</td></tr>
<tr><td style="padding:20px 8px 0;font-size:13px;line-height:1.6;color:#4b566a">
<p style="margin:0">${copy.footer}</p>
${unsubscribe}
<p style="margin:8px 0 0">Strativu · Bakı, Azərbaycan · <a href="mailto:contact@strativu.com" style="color:#4b566a">contact@strativu.com</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function buttonHtml(href: string, label: string): string {
  return `<p style="margin:28px 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#0a6fe0;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px">${escapeHtml(label)}</a></p>`;
}
