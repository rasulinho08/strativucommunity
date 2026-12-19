import {
  applyDecorators,
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  HttpStatus,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiCookieAuth } from '@nestjs/swagger';
import { SESSION_COOKIE, type UserRole } from '@strativu/shared';
import type { Request } from 'express';
import { ApiException } from '#/common/api.exception.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { SessionsService } from './sessions.service.js';

const ROLES_KEY = 'strativu:roles';

export function readSessionToken(request: Request): string | undefined {
  const value = (request.cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/** Requires a valid session; with @Roles, also requires one of the roles. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionsService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = readSessionToken(request);
    const session = token ? await this.sessions.validate(token) : null;
    if (!session) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', 'Please log in.');
    }

    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (roles && !roles.includes(session.member.role)) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'You do not have access.');
    }

    request.member = session.member;
    request.sessionTokenHash = session.tokenHash;
    return true;
  }
}

/** Route or controller requires a signed-in member. */
export const Authenticated = () =>
  applyDecorators(UseGuards(AuthGuard), ApiCookieAuth(SESSION_COOKIE));

/** Route or controller requires a signed-in admin. */
export const AdminOnly = () =>
  applyDecorators(
    SetMetadata(ROLES_KEY, ['admin'] satisfies UserRole[]),
    UseGuards(AuthGuard),
    ApiCookieAuth(SESSION_COOKIE),
  );

/** The signed-in member (use only behind @Authenticated / @AdminOnly). */
export const CurrentMember = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().member,
);

/** Hash of the current session token (to keep it when revoking the others). */
export const CurrentSessionHash = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().sessionTokenHash,
);

/**
 * Lets anyone through, but attaches the member when a valid session cookie is present
 * (for pages that show more to signed-in members). Read it with @OptionalMember().
 */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly sessions: SessionsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Partial<AuthenticatedRequest> & Request>();
    const token = readSessionToken(request);
    const session = token ? await this.sessions.validate(token).catch(() => null) : null;
    if (session) {
      request.member = session.member;
      request.sessionTokenHash = session.tokenHash;
    }
    return true;
  }
}

export const OptionalAuth = () => applyDecorators(UseGuards(OptionalAuthGuard));

/** The signed-in member or null (behind @OptionalAuth). */
export const OptionalMember = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Partial<AuthenticatedRequest>>().member ?? null,
);
