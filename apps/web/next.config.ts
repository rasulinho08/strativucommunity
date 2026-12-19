import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** Where the Next.js server forwards /api/v1/* (the NestJS API). Server-side only. */
const apiInternalUrl = (process.env.API_INTERNAL_URL ?? 'http://localhost:4000').replace(/\/$/, '');

const nextConfig: NextConfig = {
  // Self-contained server bundle in .next/standalone, ready for a container image later.
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  // The shared package ships compiled ESM/CJS, so no transpilePackages entry is needed.

  // Dev only: chunk URLs stay the same when their content changes, and by default the browser may
  // store them. A reopened or restored tab can then reuse an old stylesheet without revalidating,
  // so the page looks half-styled until a refresh. `no-store` prevents that. Production keeps
  // Next.js's own headers (content-hashed URLs, cached as immutable).
  async headers() {
    if (process.env.NODE_ENV !== 'development') return [];
    return [
      {
        source: '/_next/static/chunks/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, must-revalidate' }],
      },
    ];
  },

  // Same-origin API: the browser calls /api/v1/... on this site and Next.js proxies it, so the
  // session cookie is first-party (SameSite=Lax works, no CORS, no third-party cookies).
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${apiInternalUrl}/api/v1/:path*` }];
  },
};

export default withNextIntl(nextConfig);
