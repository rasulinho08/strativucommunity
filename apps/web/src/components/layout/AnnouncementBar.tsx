import { getLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getSettings } from '@/lib/settings';

/** Thin bar above the header, text and link set in Admin → Site. */
export async function AnnouncementBar() {
  const [{ announcement: a }, locale] = await Promise.all([getSettings(), getLocale()]);
  const text = locale === 'az' ? a.textAz : a.textEn;
  if (!a.enabled || !text) return null;
  const label = (locale === 'az' ? a.linkLabelAz : a.linkLabelEn) || '→';
  const linkClass = 'font-semibold underline underline-offset-4 hover:no-underline';
  return (
    <div className="relative z-30 bg-[image:var(--gradient-brand)] px-4 py-2 text-center text-sm text-on-primary">
      <p>
        {text}
        {a.href ? (
          <>
            {' '}
            {a.href.startsWith('/') ? (
              <Link href={a.href} className={linkClass}>
                {label}
              </Link>
            ) : (
              <a href={a.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {label}
              </a>
            )}
          </>
        ) : null}
      </p>
    </div>
  );
}
