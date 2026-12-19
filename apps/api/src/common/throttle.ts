import { type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { ThrottlerModuleOptions } from '@nestjs/throttler';
import type { AppConfigService } from '#/config/app-config.service.js';

const STRICT_THROTTLE_KEY = 'strativu:strict-throttle';

/**
 * Opt a route into the stricter "strict" rate limit (e.g. public write endpoints like
 * POST /members). The general "default" limit still applies too.
 */
export const StrictThrottle = () => SetMetadata(STRICT_THROTTLE_KEY, true);

function isStrictRoute(context: ExecutionContext): boolean {
  return Reflect.getMetadata(STRICT_THROTTLE_KEY, context.getHandler()) === true;
}

export function throttlerOptions(config: AppConfigService): ThrottlerModuleOptions {
  const ttl = config.get('THROTTLE_TTL_MS');
  return {
    throttlers: [
      { name: 'default', ttl, limit: config.get('THROTTLE_LIMIT') },
      {
        name: 'strict',
        ttl,
        limit: config.get('MEMBERS_CREATE_LIMIT'),
        skipIf: (context) => !isStrictRoute(context),
      },
    ],
  };
}
