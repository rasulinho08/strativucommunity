import type { ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap ' +
  'transition-[background-color,border-color,box-shadow,color,transform] duration-150 active:scale-[0.98] ' +
  'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed disabled:active:scale-100';

/** Pill buttons as on strativu.com: solid brand fill, outlined secondary. */
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary shadow-1 hover:bg-primary-hover disabled:opacity-60',
  secondary:
    'border border-line-strong bg-transparent text-fg hover:border-field hover:bg-surface-2 disabled:opacity-60',
  quiet: 'rounded-md text-accent underline decoration-1 hover:decoration-2',
  // Destructive confirmations only.
  danger: 'bg-danger text-canvas hover:opacity-90 disabled:opacity-60',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-4 text-sm',
  md: 'min-h-11 px-5 text-[0.9375rem]',
  lg: 'min-h-12 px-7 text-[0.96875rem]',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[variant], variant !== 'quiet' && sizes[size], className);
}

type ButtonProps = ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant, size, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize };

/** Internal, locale-aware link styled as a button. */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses({ variant, size, className })} {...props} />;
}
