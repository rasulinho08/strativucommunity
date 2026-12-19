import Image from 'next/image';
import { cn } from '@/lib/cn';
import lockup from '../../../public/brand/logo-lockup.png';

interface LogoProps {
  /** Rendered height in px; width follows the aspect ratio. */
  height?: number;
  className?: string;
  priority?: boolean;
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
export function Logo({ height = 32, className, priority = false }: LogoProps) {
  const width = Math.round((lockup.width / lockup.height) * height);
  return (
    <Image
      src={lockup}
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
