/**
 * Official Strativu Community channels. The single source for these links:
 * never hardcode a channel URL in a component.
 * Labels/descriptions are translated via messages: `channels.<id>.*`.
 */
export type ChannelId = 'linkedin' | 'whatsapp' | 'instagram' | 'x';

export interface Channel {
  id: ChannelId;
  url: string;
  /** Shown on the join success page as a next step. */
  featuredAfterJoin: boolean;
}

export const channels: readonly Channel[] = [
  {
    id: 'whatsapp',
    url: 'https://chat.whatsapp.com/HghF17ud0Fe8MPN3MMapHz',
    featuredAfterJoin: true,
  },
  {
    id: 'linkedin',
    url: 'https://www.linkedin.com/groups/40625423/',
    featuredAfterJoin: true,
  },
  {
    id: 'instagram',
    url: 'https://www.instagram.com/strativu.community/',
    featuredAfterJoin: true,
  },
  { id: 'x', url: 'https://x.com/strativucomm', featuredAfterJoin: true },
] as const;

export const CONTACT_EMAIL = 'contact@strativu.com';

/** Strativu's main site, linked as "by Strativu" next to the logo and in the footer. */
export const STRATIVU_URL = 'https://strativu.com';
