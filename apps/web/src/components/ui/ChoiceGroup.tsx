import { type ReactNode, useId } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { cn } from '@/lib/cn';

interface ChoiceOption {
  value: string;
  label: string;
  /** Optional `lang` for options written in another language (e.g. endonyms). */
  lang?: string;
}

interface ChoiceGroupProps {
  type: 'radio' | 'checkbox';
  legend: string;
  hint?: string;
  error?: string;
  optionalLabel?: string;
  options: ChoiceOption[];
  registration: UseFormRegisterReturn;
  className?: string;
  children?: ReactNode;
}

/**
 * A fieldset of native radios/checkboxes rendered as pills. The native input stays in the
 * accessibility tree (visually hidden), so keyboard and screen reader behaviour is standard:
 * arrow keys move within radios, space toggles checkboxes.
 */
export function ChoiceGroup({
  type,
  legend,
  hint,
  error,
  optionalLabel,
  options,
  registration,
  className,
}: ChoiceGroupProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <fieldset
      className={cn('flex flex-col gap-3', className)}
      aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-1 text-sm font-semibold">
        {legend}
        {optionalLabel ? (
          <span className="font-normal text-fg-muted"> ({optionalLabel})</span>
        ) : null}
      </legend>
      {hint ? (
        <p id={hintId} className="-mt-1 text-sm text-fg-muted">
          {hint}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const optionId = `${id}-${option.value}`;
          return (
            <div key={option.value} className="relative">
              <input
                id={optionId}
                type={type}
                value={option.value}
                className="peer absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-full opacity-0"
                {...registration}
              />
              <label
                htmlFor={optionId}
                lang={option.lang}
                className={cn(
                  'pointer-events-none flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm',
                  'transition-colors duration-150',
                  error ? 'border-danger' : 'border-field',
                  'peer-hover:border-fg-muted',
                  'peer-checked:border-accent peer-checked:bg-primary-soft peer-checked:text-fg',
                  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent',
                  'text-fg-muted peer-checked:[&>span]:bg-accent peer-checked:[&>span]:border-accent',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2.5 shrink-0 border border-field transition-colors duration-150',
                    type === 'radio' ? 'rounded-full' : 'rounded-[3px]',
                  )}
                />
                {option.label}
              </label>
            </div>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
