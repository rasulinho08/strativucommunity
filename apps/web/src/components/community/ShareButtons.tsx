'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { track } from '@/lib/track';

/** Plain share links (no third-party scripts) and copy-link. Clicks are measured first-party. */
export function ShareButtons({ url, title }: { url: string; title: string }) {
  const t = useTranslations('share');
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const targets = [
    { key: 'linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { key: 'x', href: `https://x.com/intent/post?url=${u}&text=${text}` },
    { key: 'whatsapp', href: `https://wa.me/?text=${text}%20${u}` },
    { key: 'telegram', href: `https://t.me/share/url?url=${u}&text=${text}` },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-fg-muted">{t('label')}</span>
      {targets.map((target) => (
        <a
          key={target.key}
          href={target.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('share_click', { target: target.key })}
          className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-3 text-sm text-fg-muted transition-colors hover:border-field hover:text-fg"
        >
          {t(target.key)}
          <span className="sr-only"> {t('newTab')}</span>
        </a>
      ))}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            track('share_click', { target: 'copy' });
            setTimeout(() => setCopied(false), 2000);
          } catch {
            // Clipboard blocked: nothing to do.
          }
        }}
        className="inline-flex min-h-9 items-center rounded-full border border-line-strong px-3 text-sm text-fg-muted transition-colors hover:border-field hover:text-fg"
      >
        <span aria-live="polite">{copied ? t('copied') : t('copy')}</span>
      </button>
    </div>
  );
}
