import { SESSION_COOKIE } from '@strativu/shared';
import type { CookieOptions, Response } from 'express';
import type { AppConfigService } from '#/config/app-config.service.js';

function cookieOptions(config: AppConfigService): CookieOptions {
  return {
    httpOnly: true,
    // Lax: sent on top-level navigations to the site, not on cross-site POSTs (CSRF).
    sameSite: 'lax',
    secure: config.get('COOKIE_SECURE') ?? config.isProduction,
    path: '/',
  };
}

export function setSessionCookie(
  res: Response,
  config: AppConfigService,
  token: string,
  expiresAt: Date,
): void {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(config), expires: expiresAt });
}

export function clearSessionCookie(res: Response, config: AppConfigService): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions(config));
}
