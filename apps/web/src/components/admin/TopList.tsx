import type { CountRow } from '@strativu/shared';
import { BarList } from './BarList';

/** A "top N" breakdown inside a card, with an empty state. */
export function TopList({
  title,
  rows,
  label = (key) => key,
  emptyText,
  formatValue,
  formatShare,
}: {
  title: string;
  rows: CountRow[];
  label?: (key: string) => string;
  emptyText: string;
  formatValue: (value: number) => string;
  formatShare: (share: number) => string;
}) {
  return (
    <div className="rounded-panel border border-line bg-surface p-5 shadow-1">
      {rows.length === 0 ? (
        <>
          <p className="mb-2 font-semibold">{title}</p>
          <p className="text-sm text-fg-subtle">{emptyText}</p>
        </>
      ) : (
        <BarList
          title={title}
          rows={rows.map((row) => ({ label: label(row.key), value: row.count }))}
          formatValue={formatValue}
          formatShare={formatShare}
        />
      )}
    </div>
  );
}
