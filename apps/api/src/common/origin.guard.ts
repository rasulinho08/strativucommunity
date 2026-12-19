import { type CanActivate, type ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AppConfigService } from '#/config/app-config.service.js';
import { ApiException } from './api.exception.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in depth (on top of SameSite=Lax cookies): browsers send an Origin header on
 * state-changing requests, and it must be one of CORS_ORIGINS. Requests without an Origin
 * (server-to-server, curl, tests) are allowed; they cannot carry a victim's cookies.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: AppConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(request.method)) return true;

    const origin = request.headers.origin;
    if (!origin || this.config.get('CORS_ORIGINS').includes(origin)) return true;

    throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Request origin is not allowed.');
  }
}
