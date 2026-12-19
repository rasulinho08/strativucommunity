import { type ComponentProps, useId } from 'react';
import { cn } from '@/lib/cn';

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {
  label: string;
  options: { value: string; label: string }[];
  /** Visually hide the label (it stays available to screen readers). */
  hideLabel?: boolean;
};

/** Native <select> styled to the system: keyboard and screen-reader behaviour stay standard. */
export function SelectField({ label, options, hideLabel, className, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={cn('text-sm font-semibold', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={cn(
            'min-h-12 w-full appearance-none rounded-control border border-field bg-canvas py-2 pr-10 pl-4',
            'text-base text-fg transition-colors duration-150 hover:border-fg-muted focus-visible:border-accent',
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-fg-muted"
        >
          <path
            d="m4 6 4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
