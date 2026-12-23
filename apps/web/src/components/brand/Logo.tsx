import Image from 'next/image';
import { cn } from '@/lib/cn';
import communityMark from '../../../public/brand/community-mark.png';
import strativuMark from '../../../public/brand/strativu-mark.png';

interface LogoProps {
  /** Rendered height in px of the mark; the wordmark scales with it. */
  height?: number;
  className?: string;
  priority?: boolean;
  /**
   * lockup: community mark + "Strativu Community" (default); mark: the community mark alone;
   * strativu: the parent Strativu tent mark (for "by Strativu").
   */
  variant?: 'lockup' | 'mark' | 'strativu';
  /** lockup only: hide the wordmark on phones (below the sm breakpoint). */
  compact?: boolean;
  /** lockup only: "Strativu" without "Community" (site header). */
  short?: boolean;
}

/**
 * The only place the logos are rendered.
 *
 * The community mark is a PNG made transparent from the source JPEG
 * (public/brand/community-logo.jpg → scripts/generate-brand-assets.mjs). When a transparent
 * SVG arrives, replace the <Image> sources here. The wordmark is live text (brand name, not
 * translated).
 *
 * Decorative (alt="", wordmark aria-hidden): wrap it in a link with its own accessible name.
 */
export function Logo({
  height = 32,
  className,
  priority = false,
  variant = 'lockup',
  compact = false,
  short = false,
}: LogoProps) {
  const src = variant === 'strativu' ? strativuMark : communityMark;
  const width = Math.round((src.width / src.height) * height);
  const img = (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      priority={priority}
      className={cn('shrink-0 select-none', variant !== 'lockup' && className)}
      style={variant === 'lockup' ? { width: height, height } : { width: 'auto' }}
      draggable={false}
    />
  );
  if (variant !== 'lockup') return img;
  return (
    <span className={cn('inline-flex items-center gap-2', className)} style={{ height }}>
      {img}
      <span
        aria-hidden="true"
        className={cn(
          'leading-none font-semibold tracking-[-0.02em] whitespace-nowrap text-fg',
          compact && 'hidden sm:inline',
        )}
        style={{ fontSize: Math.round(height * 0.62) }}
      >
        Strativu{short ? null : <span className="text-accent"> Community</span>}
      </span>
    </span>
  );
}
