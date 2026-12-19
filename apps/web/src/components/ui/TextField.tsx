import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  optionalLabel?: string;
  /** Control rendered inside the right edge of the input (e.g. a show-password toggle). */
  trailing?: (inputId: string) => ReactNode;
};

/**
 * Labelled text input. Hint and error are linked with aria-describedby; the error is
 * announced because it is rendered inside the described element when it appears.
 */
export function TextField({
  label,
  hint,
  error,
  optionalLabel,
  trailing,
  className,
  ref,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optionalLabel ? (
          <span className="font-normal text-fg-muted"> ({optionalLabel})</span>
        ) : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-sm text-fg-muted">
          {hint}
        </p>
      ) : null}
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
          className={cn(
            'min-h-12 w-full rounded-control border bg-canvas px-4 text-base text-fg',
            'placeholder:text-fg-muted transition-colors duration-150',
            'hover:border-fg-muted focus-visible:border-accent',
            error ? 'border-danger' : 'border-field',
            trailing && 'pr-14',
          )}
          {...inputProps}
        />
        {trailing ? (
          <div className="absolute inset-y-0 right-1 flex items-center">{trailing(id)}</div>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
