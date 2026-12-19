import { HttpStatus, Injectable } from '@nestjs/common';
import type { LoginDto, SignupDto, UserRole } from '@strativu/shared';
import { ActivityService } from '#/activity/activity.service.js';
import { ApiException } from '#/common/api.exception.js';
import type { ClientContext } from '#/common/client-context.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { MembersService } from '#/members/members.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';
import { PointsService } from '#/gamification/points.service.js';
import { freeHandle, handleFromName } from '#/profiles/handle.js';
import { PasswordService } from './password.service.js';
import { SessionsService } from './sessions.service.js';

export interface AuthResult {
  member: Member;
  token: string;
  expiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly members: MembersService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionsService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly activity: ActivityService,
    private readonly points: PointsService,
  ) {}

  /** Register a member with credentials and sign them in. */
  async signup(input: SignupDto, client?: ClientContext): Promise<AuthResult> {
    const { password, ...memberInput } = input;
    const created = await this.members.create({
      ...memberInput,
      passwordHash: await this.passwords.hash(password),
      role: this.roleFor(memberInput.email),
    });
    const member = await this.assignHandle(created);
    await this.points.award(member.id, 'signup');
    const session = await this.sessions.create(member.id, client);
    await this.activity.recordAuth('signup', client, { memberId: member.id, email: member.email });
    return { member, ...session };
  }

  async login(input: LoginDto, client?: ClientContext): Promise<AuthResult> {
    const found = await this.members.findByEmail(input.email);
    // Always verify (against a dummy hash if needed) so response time doesn't reveal accounts.
    const valid = await this.passwords.verify(found?.passwordHash, input.password);
    if (!found || !valid) {
      await this.activity.recordAuth('login_failed', client, {
        memberId: found?.id ?? null,
        email: input.email,
      });
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Email or password is incorrect.',
      );
    }

    const member = await this.prisma.member.update({
      where: { id: found.id },
      data: {
        lastLoginAt: new Date(),
        // ADMIN_EMAILS only ever promotes; demotion happens in the admin panel.
        ...(this.roleFor(found.email) === 'admin' && found.role !== 'admin'
          ? { role: 'admin' }
          : {}),
      },
    });
    const session = await this.sessions.create(member.id, client);
    await this.activity.recordAuth('login_success', client, {
      memberId: member.id,
      email: member.email,
    });
    return { member, ...session };
  }

  async logout(token: string, client?: ClientContext): Promise<void> {
    const owner = await this.sessions.revoke(token);
    if (owner) await this.activity.recordAuth('logout', client, owner);
  }

  /** Public profile handle from the name; a clash just gets a number appended. */
  private async assignHandle(member: Member): Promise<Member> {
    const base = handleFromName(member.name);
    const taken = await this.prisma.member.findMany({
      where: { handle: { startsWith: base } },
      select: { handle: true },
    });
    const handle = freeHandle(base, new Set(taken.flatMap((m) => (m.handle ? [m.handle] : []))));
    return this.prisma.member
      .update({ where: { id: member.id }, data: { handle } })
      .catch(() => member);
  }

  private roleFor(email: string): UserRole {
    return this.config.get('ADMIN_EMAILS').includes(email.toLowerCase()) ? 'admin' : 'member';
  }
}
