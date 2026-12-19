import {
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandWhatsapp,
  IconBrandX,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type { ChannelId } from '@/config/channels';
import { cn } from '@/lib/cn';

const LOGOS: Record<ChannelId, TablerIcon> = {
  whatsapp: IconBrandWhatsapp,
  linkedin: IconBrandLinkedin,
  instagram: IconBrandInstagram,
  x: IconBrandX,
};

/** The platform's own logo for an official channel. Decorative: name the link with text. */
export function ChannelLogo({ id, className }: { id: ChannelId; className?: string }) {
  const Logo = LOGOS[id];
  return <Logo aria-hidden="true" focusable="false" className={cn('shrink-0', className)} />;
}
