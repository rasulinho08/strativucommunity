import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * The brand motif: the logo's three "people" nodes joined by arcs, extended into a small
 * network. Purely decorative line-art for hero, auth and profile backgrounds.
 */
export function Constellation({ className }: { className?: string }) {
  const id = useId();
  const stroke = `${id}-stroke`;
  const fade = `${id}-fade`;

  // Nodes: the logo triangle (apex + two sides) plus a few neighbours.
  const nodes: [number, number, number][] = [
    [300, 90, 14],
    [140, 300, 12],
    [460, 300, 12],
    [560, 150, 7],
    [60, 140, 6],
    [380, 430, 8],
    [210, 470, 6],
    [600, 380, 5],
  ];
  const arcs = [
    'M300 90 C 250 200, 200 260, 140 300',
    'M300 90 C 350 200, 400 260, 460 300',
    'M140 300 C 240 250, 360 250, 460 300',
    'M300 90 C 300 220, 220 330, 140 300',
    'M300 90 C 300 220, 380 330, 460 300',
    'M460 300 C 500 230, 530 190, 560 150',
    'M140 300 C 100 230, 80 180, 60 140',
    'M460 300 C 440 360, 410 400, 380 430',
    'M140 300 C 160 380, 185 430, 210 470',
    'M380 430 C 320 460, 260 470, 210 470',
    'M460 300 C 520 330, 570 350, 600 380',
  ];

  return (
    <svg
      viewBox="0 0 660 520"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none select-none', className)}
    >
      <defs>
        <linearGradient id={stroke} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-accent)" />
          <stop offset="1" stopColor="var(--color-primary)" />
        </linearGradient>
        <radialGradient id={fade} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="white" stopOpacity="1" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width="660" height="520" fill={`url(#${fade})`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-mask)`}>
        {arcs.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke={`url(#${stroke})`}
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        ))}
        {nodes.map(([cx, cy, r]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r * 2.4} fill="var(--color-accent)" opacity="0.08" />
            <circle cx={cx} cy={cy} r={r} fill={`url(#${stroke})`} />
          </g>
        ))}
      </g>
    </svg>
  );
}
