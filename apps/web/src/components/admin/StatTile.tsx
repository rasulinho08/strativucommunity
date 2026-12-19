import { Icon, type IconName } from '@/components/ui/Icon';

/**
 * Single headline number with its label (no chart needed for one value). Must be a direct
 * child of a <dl>: the <dt>/<dd> pair sits directly inside this wrapper <div>.
 * Compact on phones (three fit in one row), with an icon from sm up.
 */
export function StatTile({ label, value, icon }: { label: string; value: string; icon: IconName }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 rounded-panel border border-line bg-surface/70 p-3 sm:p-5">
      <dd className="col-start-2 row-start-1 font-display text-2xl leading-tight tabular-nums sm:text-[2rem]">
        {value}
      </dd>
      <dt className="col-start-2 row-start-2 text-xs leading-snug text-fg-muted sm:text-sm">
        {label}
      </dt>
      <Icon
        name={icon}
        className="col-start-1 row-span-2 row-start-1 hidden size-[2.75em] rounded-control border border-accent/30 bg-accent/10 p-[0.6em] text-accent sm:block"
      />
    </div>
  );
}
