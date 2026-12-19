import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'id'> & {
  label: ReactNode;
  error?: string;
};

/** Native checkbox restyled to the system (field border, primary fill + check mark), 24px. */
export function Checkbox({ label, error, className, ...props }: CheckboxProps) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-start gap-3">
        <span className="relative flex size-6 shrink-0">
          <input
            id={id}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            className={cn(
              'peer size-6 cursor-pointer appearance-none rounded-[6px] border bg-canvas',
              'transition-colors duration-150 checked:border-primary checked:bg-primary hover:border-fg-muted',
              error ? 'border-danger' : 'border-field',
            )}
            {...props}
          />
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-on-primary peer-checked:block"
          >
            <path
              d="M3.5 8.5l3 3 6-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <label htmlFor={id} className="cursor-pointer text-sm leading-relaxed">
          {label}
        </label>
      </div>
      {error ? (
        <p id={errorId} className="pl-9 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
