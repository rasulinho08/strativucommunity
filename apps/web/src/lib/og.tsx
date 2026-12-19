import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700; style: 'normal' }[]> | null =
  null;
function loadFonts() {
  fonts ??= Promise.all(
    (['latin-500', 'latin-700', 'latin-ext-500', 'latin-ext-700'] as const).map(async (file) => ({
      // Separate family names so satori falls back to the latin-ext file for ə, ş, ğ, ı.
      name: file.startsWith('latin-ext') ? 'ManropeExt' : 'Manrope',
      data: await readFile(join(process.cwd(), 'assets/og', `manrope-${file}-normal.woff`)),
      weight: (file.endsWith('700') ? 700 : 500) as 500 | 700,
      style: 'normal' as const,
    })),
  );
  return fonts;
}

type Card = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  chips?: string[];
  badge?: string;
  initials?: string;
};

/** Branded 1200×630 share card for LinkedIn, X, Instagram stories and WhatsApp previews. */
export async function ogCard({ eyebrow, title, subtitle, chips = [], badge, initials }: Card) {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        fontFamily: 'Manrope, ManropeExt',
        color: '#0b1220',
        background:
          'radial-gradient(80% 90% at 100% 0%, rgba(10,111,224,0.28), transparent 60%), radial-gradient(70% 80% at 0% 100%, rgba(0,180,216,0.22), transparent 60%), #f7f9fc',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            fontSize: 30,
            fontWeight: 700,
            color: '#0a6fe0',
          }}
        >
          Strativu Community
        </div>
        {badge ? (
          <div
            style={{
              display: 'flex',
              fontSize: 24,
              fontWeight: 700,
              color: '#0b7a4b',
              background: '#e2f5ec',
              padding: '10px 22px',
              borderRadius: 999,
            }}
          >
            {badge}
          </div>
        ) : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
        {initials ? (
          <div
            style={{
              display: 'flex',
              width: 168,
              height: 168,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #0a6fe0, #00b4d8)',
              color: 'white',
              fontSize: 64,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: 4,
              color: '#0a6fe0',
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: title.length > 40 ? 58 : 72,
              fontWeight: 700,
              lineHeight: 1.08,
              maxWidth: initials ? 820 : 1000,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                display: 'flex',
                fontSize: 30,
                fontWeight: 500,
                color: '#475569',
                maxWidth: 960,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 12 }}>
          {chips.slice(0, 4).map((chip) => (
            <div
              key={chip}
              style={{
                display: 'flex',
                fontSize: 24,
                fontWeight: 500,
                padding: '8px 20px',
                borderRadius: 999,
                border: '2px solid #cbd5e1',
                background: 'white',
              }}
            >
              {chip}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', fontSize: 24, fontWeight: 500, color: '#64748b' }}>
          community.strativu.com
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toLocaleUpperCase('az'))
    .join('');
