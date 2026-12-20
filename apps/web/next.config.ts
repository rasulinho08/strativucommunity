import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/**
 * Production security headers. Scripts and styles stay on our own origin ('unsafe-inline' is
 * needed for Next.js' inline bootstrap and the no-flash theme script); images may come from any
 * https host because imported blog posts embed Medium / LinkedIn images. Fonts are self-hosted.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  // Scroll-story videos: our own files or an https host set in Admin → Site.
  "media-src 'self' https: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  // Calendly booking widget on mentor pages.
  'frame-src https://calendly.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  // Self-contained server bundle in .next/standalone, ready for a container image later.
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  // Fonts read from disk by the Open Graph image routes.
  outputFileTracingIncludes: { '/**/opengraph-image*': ['./assets/og/**'] },
  // The shared package ships compiled ESM/CJS, so no transpilePackages entry is needed.

  // Dev only: chunk URLs stay the same when their content changes, and by default the browser may
  // store them. A reopened or restored tab can then reuse an old stylesheet without revalidating,
  // so the page looks half-styled until a refresh. `no-store` prevents that. Production keeps
  // Next.js's own headers (content-hashed URLs, cached as immutable).
  async headers() {
    if (process.env.NODE_ENV === 'development') {
      return [
        {
          source: '/_next/static/chunks/:path*',
          headers: [{ key: 'Cache-Control', value: 'no-store, must-revalidate' }],
        },
      ];
    }
    return [{ source: '/:path*', headers: securityHeaders }];
  },

  // /api/v1/* is proxied to the API by app/api/v1/[...path]/route.ts (not a rewrite), so the
  // visitor's IP and country can be forwarded to the API with a shared secret.
};

export default withNextIntl(nextConfig);
