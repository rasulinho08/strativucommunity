import { HttpStatus, Injectable } from '@nestjs/common';
import type {
  AdminMember,
  CreateMemberDto,
  SessionUser,
  UpdateProfileDto,
  UserRole,
} from '@strativu/shared';
import { ApiException } from '#/common/api.exception.js';
import { Prisma, type Member } from '#/generated/prisma/client.js';
import { PrismaService } from '#/prisma/prisma.service.js';

/** Prisma error code for a unique constraint violation. */
const UNIQUE_VIOLATION = 'P2002';

export interface NewMember extends CreateMemberDto {
  passwordHash: string;
  role: UserRole;
}

/** Data access for members. A row in `members` is the official definition of a member. */
@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: NewMember): Promise<Member> {
    try {
      return await this.prisma.member.create({
        data: {
          name: input.name,
          // The shared schema already lowercases; keep the invariant even if called directly.
          email: input.email.trim().toLowerCase(),
          segment: input.segment,
          interests: [...new Set(input.interests)],
          language: input.language,
          consentAt: new Date(),
          utmSource: input.utmSource ?? null,
          utmMedium: input.utmMedium ?? null,
          utmCampaign: input.utmCampaign ?? null,
          passwordHash: input.passwordHash,
          role: input.role,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'MEMBER_EMAIL_EXISTS',
          'A member with this email is already registered.',
        );
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<Member | null> {
    return this.prisma.member.findUnique({ where: { email: email.trim().toLowerCase() } });
  }

  updateProfile(id: string, input: UpdateProfileDto): Promise<Member> {
    return this.prisma.member.update({
      where: { id },
      data: {
        name: input.name,
        segment: input.segment,
        interests: [...new Set(input.interests)],
        language: input.language,
      },
    });
  }
}

/** `interests` is a JSON column (portable across SQLite and PostgreSQL); read it defensively. */
function toStringArray(value: Prisma.JsonValue): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

/** What the signed-in member sees about themselves. */
export function toSessionUser(member: Member): SessionUser {
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    segment: member.segment,
    interests: toStringArray(member.interests),
    language: member.language,
    journeyStage: member.journeyStage,
    role: member.role,
    createdAt: member.createdAt.toISOString(),
  };
}

/** Full record for admins. Never includes the password hash. */
export function toAdminMember(member: Member): AdminMember {
  return {
    ...toSessionUser(member),
    consentAt: member.consentAt.toISOString(),
    utmSource: member.utmSource,
    utmMedium: member.utmMedium,
    utmCampaign: member.utmCampaign,
    lastLoginAt: member.lastLoginAt?.toISOString() ?? null,
    hasPassword: member.passwordHash !== null,
    updatedAt: member.updatedAt.toISOString(),
  };
}
