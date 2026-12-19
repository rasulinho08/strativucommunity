import type { MetadataRoute } from 'next';
import { publicEnv } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  const site = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/az/admin',
          '/en/admin',
          '/az/profile',
          '/en/profile',
          '/az/newsletter',
          '/en/newsletter',
        ],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
