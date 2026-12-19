import { HttpStatus, Injectable } from '@nestjs/common';
import type { LoginDto, SignupDto, UserRole } from '@strativu/shared';
import { ApiException } from '#/common/api.exception.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { MembersService } from '#/members/members.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';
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
  ) {}

  /** Register a member with credentials and sign them in. */
  async signup(input: SignupDto, userAgent?: string): Promise<AuthResult> {
    const { password, ...memberInput } = input;
    const member = await this.members.create({
      ...memberInput,
      passwordHash: await this.passwords.hash(password),
      role: this.roleFor(memberInput.email),
    });
    const session = await this.sessions.create(member.id, userAgent);
    return { member, ...session };
  }

  async login(input: LoginDto, userAgent?: string): Promise<AuthResult> {
    const found = await this.members.findByEmail(input.email);
    // Always verify (against a dummy hash if needed) so response time doesn't reveal accounts.
    const valid = await this.passwords.verify(found?.passwordHash, input.password);
    if (!found || !valid) {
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
    const session = await this.sessions.create(member.id, userAgent);
    return { member, ...session };
  }

  logout(token: string): Promise<void> {
    return this.sessions.revoke(token);
  }

  private roleFor(email: string): UserRole {
    return this.config.get('ADMIN_EMAILS').includes(email.toLowerCase()) ? 'admin' : 'member';
  }
}
