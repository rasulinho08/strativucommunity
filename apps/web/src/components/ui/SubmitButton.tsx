import type { ReactNode } from 'react';
import { Button, type ButtonVariant } from './Button';

/** Submit button with a busy state (spinner + label) that can't be pressed twice. */
export function SubmitButton({
  busy,
  busyLabel,
  children,
  variant = 'primary',
  size = 'lg',
  className,
}: {
  busy: boolean;
  busyLabel: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  className?: string;
}) {
  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      disabled={busy}
      aria-disabled={busy}
      className={className}
    >
      {busy ? (
        <>
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-fg/40 border-t-fg"
          />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
