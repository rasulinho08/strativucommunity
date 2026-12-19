import type { Request } from 'express';
import type { Member } from '#/generated/prisma/client.js';

/** A request that passed AuthGuard. */
export interface AuthenticatedRequest extends Request {
  member: Member;
  sessionTokenHash: string;
}
