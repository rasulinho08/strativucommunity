import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import type { AppConfigService } from '#/config/app-config.service.js';
import { clientContextMiddleware } from './client-context.js';

const SECRET = 'p'.repeat(64);

function run(
  secret: string | undefined,
  headers: Record<string, string>,
  path = '/api/v1/auth/me',
) {
  const config = { get: () => secret } as unknown as AppConfigService;
  const request = { headers, ip: '10.0.0.9', path, originalUrl: path } as unknown as Request;
  const json = vi.fn();
  const response = { status: vi.fn(() => ({ json })) } as unknown as Response;
  const next = vi.fn() as NextFunction;
  clientContextMiddleware(config)(request, response, next);
  return { request, response, next, json };
}

describe('clientContextMiddleware', () => {
  it('without PROXY_SECRET uses req.ip and ignores X-Client-IP', () => {
    const { request, next } = run(undefined, { 'x-client-ip': '1.2.3.4', 'user-agent': 'curl/8' });
    expect(next).toHaveBeenCalled();
    expect(request.client).toMatchObject({
      ip: '10.0.0.9',
      ipMasked: '10.0.0.0',
      viaProxy: false,
      device: 'bot',
    });
  });

  it('trusts the proxy headers only with the right secret', () => {
    const { request } = run(SECRET, {
      'x-strativu-proxy': SECRET,
      'x-client-ip': '85.132.10.77',
      'x-client-country': 'az',
    });
    expect(request.client).toMatchObject({
      ip: '85.132.10.77',
      ipMasked: '85.132.10.0',
      country: 'AZ',
      viaProxy: true,
    });
  });

  it('refuses direct calls when a secret is configured, except the health check', () => {
    const denied = run(SECRET, { 'x-strativu-proxy': 'wrong', 'x-client-ip': '1.2.3.4' });
    expect(denied.next).not.toHaveBeenCalled();
    expect(denied.response.status).toHaveBeenCalledWith(403);
    const health = run(SECRET, {}, '/api/v1/health');
    expect(health.next).toHaveBeenCalled();
  });

  it('ignores a malformed client IP from the proxy', () => {
    const { request } = run(SECRET, { 'x-strativu-proxy': SECRET, 'x-client-ip': 'evil' });
    expect(request.client?.ip).toBe('10.0.0.9');
  });
});
