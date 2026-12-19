import { Body, Controller, Delete, HttpCode, HttpStatus, Patch, Post, Res } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
  type SessionUser,
} from '@strativu/shared';
import type { Response } from 'express';
import { Authenticated, CurrentMember, CurrentSessionHash } from '#/auth/auth.guard.js';
import { clearSessionCookie } from '#/auth/session-cookie.js';
import { Client, type ClientContext } from '#/common/client-context.js';
import { createZodDto } from '#/common/zod-validation.pipe.js';
import { StrictThrottle } from '#/common/throttle.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { toSessionUser } from '#/members/members.service.js';
import { AccountService } from './account.service.js';

class UpdateProfileBody extends createZodDto(updateProfileSchema) {}
class ChangePasswordBody extends createZodDto(changePasswordSchema) {}
class DeleteAccountBody extends createZodDto(deleteAccountSchema) {}

/** The signed-in member managing their own account. Reading it is GET /auth/me. */
@ApiTags('account')
@Controller('account')
@Authenticated()
export class AccountController {
  constructor(
    private readonly account: AccountService,
    private readonly config: AppConfigService,
  ) {}

  @Patch()
  @ApiOperation({ summary: 'Update my profile' })
  @ApiBody({ schema: UpdateProfileBody.jsonSchema })
  async update(
    @CurrentMember() member: Member,
    @Body() body: UpdateProfileBody,
    @Client() client: ClientContext,
  ): Promise<SessionUser> {
    return toSessionUser(await this.account.updateProfile(member.id, body, client));
  }

  @Post('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @StrictThrottle()
  @ApiOperation({ summary: 'Change my password (signs out my other sessions)' })
  @ApiBody({ schema: ChangePasswordBody.jsonSchema })
  @ApiResponse({ status: 401, description: 'INVALID_CREDENTIALS (current password is wrong)' })
  changePassword(
    @CurrentMember() member: Member,
    @CurrentSessionHash() sessionHash: string,
    @Body() body: ChangePasswordBody,
    @Client() client: ClientContext,
  ): Promise<void> {
    return this.account.changePassword(member, sessionHash, body, client);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @StrictThrottle()
  @ApiOperation({ summary: 'Delete my account and all my data' })
  @ApiBody({ schema: DeleteAccountBody.jsonSchema })
  async remove(
    @CurrentMember() member: Member,
    @Body() body: DeleteAccountBody,
    @Client() client: ClientContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.account.deleteAccount(member, body.password, client);
    clearSessionCookie(res, this.config);
  }
}
