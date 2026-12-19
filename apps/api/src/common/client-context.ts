import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { createParamDecorator, type ExecutionContext, HttpStatus } from '@nestjs/common';
import type { ClientSummary } from '@strativu/shared';
import type { NextFunction, Request, Response } from 'express';
import type { AppConfigService } from '#/config/app-config.service.js';
import { parseUserAgent } from './user-agent.js';

export const PROXY_SECRET_HEADER = 'x-strativu-proxy';
export const CLIENT_IP_HEADER = 'x-client-ip';
export const CLIENT_COUNTRY_HEADER = 'x-client-country';

/** Who is calling, as far as the API can tell. Attached to every request. */
export interface ClientContext extends ClientSummary {
  ip: string | null;
  /** IPv4 with the last octet zeroed, IPv6 cut to /48. Safe to store. */
  ipMasked: string | null;
  /** ISO 3166-1 alpha-2, upper case, when the edge (Vercel / Cloudflare) told us. */
  country: string | null;
  userAgent: string | null;
  /** The request came through our own web proxy (valid PROXY_SECRET). */
  viaProxy: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Express' own extension point
  namespace Express {
    interface Request {
      client?: ClientContext;
    }
  }
}

export function maskIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const clean = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  const version = isIP(clean);
  if (version === 4) return clean.replace(/\.\d+$/, '.0');
  if (version === 6) {
    const parts = clean.split(':');
    return `${parts.slice(0, 3).join(':')}::`;
  }
  return null;
}

function header(request: Request, name: string): string | undefined {
  const value = request.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function secretMatches(given: string | undefined, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function countryFrom(value: string | undefined): string | null {
  return value && /^[A-Za-z]{2}$/.test(value) && value.toUpperCase() !== 'XX'
    ? value.toUpperCase()
    : null;
}

/**
 * Works out the client's IP and country. Behind our web proxy (valid PROXY_SECRET header)
 * the proxy's X-Client-IP / X-Client-Country are trusted; otherwise Express' req.ip (which
 * honours TRUST_PROXY). With PROXY_SECRET set, requests without it are refused, so nobody can
 * call the API directly or fake their IP.
 */
export function clientContextMiddleware(config: AppConfigService) {
  const secret = config.get('PROXY_SECRET');
  return (request: Request, response: Response, next: NextFunction): void => {
    const viaProxy = secret ? secretMatches(header(request, PROXY_SECRET_HEADER), secret) : false;

    if (secret && !viaProxy && !request.path.endsWith('/health')) {
      response.status(HttpStatus.FORBIDDEN).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Direct access to the API is not allowed.',
          statusCode: HttpStatus.FORBIDDEN,
        },
        timestamp: new Date().toISOString(),
        path: request.originalUrl,
      });
      return;
    }

    const forwardedIp = viaProxy ? header(request, CLIENT_IP_HEADER)?.trim() : undefined;
    const ip = forwardedIp && isIP(forwardedIp) ? forwardedIp : (request.ip ?? null);
    const userAgent = header(request, 'user-agent')?.slice(0, 500) ?? null;
    request.client = {
      ip,
      ipMasked: maskIp(ip),
      country: countryFrom(
        viaProxy ? header(request, CLIENT_COUNTRY_HEADER) : header(request, 'cf-ipcountry'),
      ),
      userAgent,
      viaProxy,
      ...parseUserAgent(userAgent ?? undefined),
    };
    next();
  };
}

const EMPTY: ClientContext = {
  ip: null,
  ipMasked: null,
  country: null,
  userAgent: null,
  viaProxy: false,
  device: 'unknown',
  browser: null,
  os: null,
};

/** The caller's ClientContext (IP, country, parsed User-Agent). */
export const Client = createParamDecorator(
  (_: unknown, context: ExecutionContext): ClientContext =>
    context.switchToHttp().getRequest<Request>().client ?? EMPTY,
);
