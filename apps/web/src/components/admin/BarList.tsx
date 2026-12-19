interface BarListProps {
  title: string;
  rows: { label: string; value: number }[];
  /** Formats a count, e.g. "12". */
  formatValue: (value: number) => string;
  /** Formats a share for the hover tooltip, e.g. "40%". */
  formatShare: (share: number) => string;
}

/**
 * Single-series horizontal bars (one hue, no legend: the title names the series).
 * Built as a real table, so the values are readable without the bars and by screen readers.
 * Every value is printed next to its bar; the hover tooltip adds the share of the total.
 */
export function BarList({ title, rows, formatValue, formatShare }: BarListProps) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <table className="w-full border-separate border-spacing-y-2 text-sm">
      <caption className="mb-2 text-left text-base font-semibold">{title}</caption>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.label}
            title={`${row.label}: ${formatValue(row.value)} (${formatShare(total ? row.value / total : 0)})`}
            className="group"
          >
            <th
              scope="row"
              className="w-[42%] max-w-0 truncate pr-3 text-left font-normal text-fg-muted group-hover:text-fg"
            >
              {row.label}
            </th>
            <td className="w-full">
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 rounded-full bg-surface-3" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-primary transition-opacity group-hover:opacity-80"
                    style={{ width: `${(row.value / max) * 100}%`, minWidth: row.value ? 4 : 0 }}
                  />
                </div>
                <span className="min-w-8 text-right font-semibold tabular-nums">
                  {formatValue(row.value)}
                </span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
