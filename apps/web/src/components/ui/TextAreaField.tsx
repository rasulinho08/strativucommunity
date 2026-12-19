import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

type TextAreaFieldProps = Omit<ComponentProps<'textarea'>, 'id'> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  optionalLabel?: string;
};

/** Labelled multi-line input with the same hint / error wiring as TextField. */
export function TextAreaField({
  label,
  hint,
  error,
  optionalLabel,
  className,
  ...props
}: TextAreaFieldProps) {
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
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={cn(
          'min-h-32 w-full rounded-control border bg-canvas px-4 py-3 text-base text-fg',
          'placeholder:text-fg-muted transition-colors duration-150',
          'hover:border-fg-muted focus-visible:border-accent',
          error ? 'border-danger' : 'border-field',
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
