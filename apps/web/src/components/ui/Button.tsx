import type { ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ButtonSize = 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap ' +
  'transition-[background-color,border-color,box-shadow,color] duration-150 ' +
  'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed';

const variants: Record<ButtonVariant, string> = {
  // Solid primary keeps fg text at 5:1. The cyan top edge echoes the logo gradient.
  primary:
    'bg-primary text-fg shadow-[inset_0_1px_0_0_rgb(34_197_255/0.55),0_8px_24px_-12px_rgb(11_98_214/0.9)] ' +
    'hover:bg-primary-hover disabled:opacity-70',
  secondary: 'border border-field text-fg hover:border-accent hover:bg-surface disabled:opacity-70',
  quiet: 'text-accent underline decoration-1 hover:decoration-2',
  // Destructive confirmations only. Dark text on danger red: 9.1:1.
  danger: 'bg-danger text-canvas hover:bg-danger/85 disabled:opacity-70',
};

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-6 text-base',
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
