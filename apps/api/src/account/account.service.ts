import { HttpStatus, Injectable } from '@nestjs/common';
import type { ChangePasswordInput, UpdateProfileDto } from '@strativu/shared';
import { PasswordService } from '#/auth/password.service.js';
import { SessionsService } from '#/auth/sessions.service.js';
import { ApiException } from '#/common/api.exception.js';
import type { Member } from '#/generated/prisma/client.js';
import { MembersService } from '#/members/members.service.js';
import { PrismaService } from '#/prisma/prisma.service.js';

@Injectable()
export class AccountService {
  constructor(
    private readonly members: MembersService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionsService,
    private readonly prisma: PrismaService,
  ) {}

  updateProfile(memberId: string, input: UpdateProfileDto): Promise<Member> {
    return this.members.updateProfile(memberId, input);
  }

  async changePassword(
    member: Member,
    currentSessionHash: string,
    input: ChangePasswordInput,
  ): Promise<void> {
    await this.assertPassword(member, input.currentPassword);
    await this.prisma.member.update({
      where: { id: member.id },
      data: { passwordHash: await this.passwords.hash(input.newPassword) },
    });
    // Anyone else signed in with the old password is signed out; this browser stays in.
    await this.sessions.revokeAll(member.id, currentSessionHash);
  }

  async deleteAccount(member: Member, password: string): Promise<void> {
    await this.assertPassword(member, password);
    if (member.role === 'admin') {
      const admins = await this.prisma.member.count({ where: { role: 'admin' } });
      if (admins <= 1) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'LAST_ADMIN',
          'The last admin cannot delete their account. Make someone else an admin first.',
        );
      }
    }
    // Sessions are removed by the ON DELETE CASCADE relation.
    await this.prisma.member.delete({ where: { id: member.id } });
  }

  private async assertPassword(member: Member, password: string): Promise<void> {
    if (!(await this.passwords.verify(member.passwordHash, password))) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'The password is incorrect.',
      );
    }
  }
}
