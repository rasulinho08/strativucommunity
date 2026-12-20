'use client';

import { useTranslations } from 'next-intl';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { FloatingDock } from '@/components/ui/floating-dock';
import { channels } from '@/config/channels';

/**
 * Our official channels as a floating dock: bottom centre from md up, bottom right on phones.
 * The wrapper does the fixed positioning and ignores the pointer, so only the dock is
 * clickable. `data-channel-dock` makes the footer leave room for it (globals.css).
 */
export function ChannelDock() {
  const t = useTranslations();
  const items = channels.map((channel) => ({
    title: t(`channels.${channel.id}.name`),
    href: channel.url,
    icon: (
      <ChannelLogo
        id={channel.id}
        className="h-full w-full text-neutral-500 dark:text-neutral-300"
      />
    ),
  }));

  return (
    <nav
      data-channel-dock
      aria-label={t('footer.channelsHeading') + ' · ' + t('home.dock.label')}
      className="pointer-events-none fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex justify-end [&>*]:pointer-events-auto"
    >
      <FloatingDock
        items={items}
        desktopClassName="scale-90 origin-bottom-right shadow-[0_16px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-line"
        mobileClassName="[&_a]:ring-1 [&_a]:ring-line [&>button]:shadow-lg [&>button]:ring-1 [&>button]:ring-line"
        toggleLabel={t('home.dock.toggle')}
        linkSuffix={t('common.opensInNewTab')}
      />
    </nav>
  );
}
