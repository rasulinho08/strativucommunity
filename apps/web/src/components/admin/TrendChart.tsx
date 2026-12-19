import type { TimePoint } from '@strativu/shared';

type SeriesKey = 'views' | 'visitors' | 'signups';

interface Series {
  key: SeriesKey;
  label: string;
  /** CSS colour (a token variable). */
  color: string;
}

/**
 * Line chart of the period, drawn as server-rendered SVG (no chart library, works without
 * JavaScript). The same numbers are in a visually hidden table for screen readers.
 */
export function TrendChart({
  title,
  points,
  series,
  formatBucket,
  formatValue,
}: {
  title: string;
  points: TimePoint[];
  series: Series[];
  formatBucket: (iso: string) => string;
  formatValue: (value: number) => string;
}) {
  const width = 720;
  const height = 220;
  const padX = 8;
  const padTop = 12;
  const padBottom = 26;
  const max = Math.max(1, ...points.flatMap((point) => series.map((s) => point[s.key])));
  const niceMax = niceCeil(max);
  const x = (i: number) => padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
  const y = (v: number) => padTop + (1 - v / niceMax) * (height - padTop - padBottom);
  const ticks = [0, 0.5, 1].map((f) => Math.round(niceMax * f));
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="flex flex-wrap gap-4 text-sm text-fg-muted" aria-hidden="true">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-2">
              <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={title}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={padX}
              x2={width - padX}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--color-line)"
              strokeDasharray={tick === 0 ? undefined : '3 4'}
            />
            <text
              x={width - padX}
              y={y(tick) - 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--color-fg-subtle)"
            >
              {formatValue(tick)}
            </text>
          </g>
        ))}
        {series.map((s) => {
          const d = points
            .map(
              (point, i) =>
                `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(point[s.key]).toFixed(1)}`,
            )
            .join(' ');
          const area = `${d} L${x(points.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
          return (
            <g key={s.key}>
              {s.key === series[0]?.key ? <path d={area} fill={s.color} opacity="0.08" /> : null}
              <path
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          );
        })}
        {points.map((point, i) =>
          i % labelEvery === 0 || i === points.length - 1 ? (
            <text
              key={point.t}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
              fontSize="11"
              fill="var(--color-fg-subtle)"
            >
              {formatBucket(point.t)}
            </text>
          ) : null,
        )}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">—</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.t}>
              <th scope="row">{formatBucket(point.t)}</th>
              {series.map((s) => (
                <td key={s.key}>{formatValue(point[s.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function niceCeil(value: number): number {
  if (value <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const n = value / magnitude;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * magnitude;
}
