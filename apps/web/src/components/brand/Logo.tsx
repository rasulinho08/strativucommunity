import Image from 'next/image';
import { cn } from '@/lib/cn';
import lockup from '../../../public/brand/logo-lockup.png';
import mark from '../../../public/brand/logo-mark.png';

interface LogoProps {
  /** Rendered height in px; width follows the aspect ratio. */
  height?: number;
  className?: string;
  priority?: boolean;
  /** lockup: mark + wordmark (default); mark: the tent symbol alone. */
  variant?: 'lockup' | 'mark';
}

/**
 * The only place the Strativu logo is rendered.
 *
 * TEMPORARY: the source is a JPEG with an opaque black background
 * (public/brand/strativu-logo.jpg). scripts/generate-brand-assets.mjs turns that background
 * transparent in logo-lockup.png. When a transparent SVG arrives, replace the <Image> below.
 *
 * Decorative by default (alt=""): wrap it in a link with its own accessible name.
 */
export function Logo({ height = 32, className, priority = false, variant = 'lockup' }: LogoProps) {
  const src = variant === 'mark' ? mark : lockup;
  const width = Math.round((src.width / src.height) * height);
  return (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      priority={priority}
      className={cn('select-none', className)}
      // Height may be overridden by CSS per breakpoint; keep the aspect ratio.
      style={{ width: 'auto' }}
      draggable={false}
    />
  );
}
