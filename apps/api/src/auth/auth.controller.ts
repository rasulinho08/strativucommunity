import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@strativu/shared';
import type { Request, Response } from 'express';
import { Client, type ClientContext } from '#/common/client-context.js';
import { StrictThrottle } from '#/common/throttle.js';
import { AppConfigService } from '#/config/app-config.service.js';
import type { Member } from '#/generated/prisma/client.js';
import { toSessionUser } from '#/members/members.service.js';
import { Authenticated, CurrentMember, readSessionToken } from './auth.guard.js';
import { LoginBody, SignupBody } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { clearSessionCookie, setSessionCookie } from './session-cookie.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: AppConfigService,
  ) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @StrictThrottle()
  @ApiOperation({ summary: 'Register as a member and sign in (sets the session cookie)' })
  @ApiBody({ schema: SignupBody.jsonSchema })
  @ApiResponse({ status: 201, description: 'Member created and signed in' })
  @ApiResponse({ status: 409, description: 'MEMBER_EMAIL_EXISTS' })
  async signup(
    @Body() body: SignupBody,
    @Client() client: ClientContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const result = await this.auth.signup(body, client);
    setSessionCookie(res, this.config, result.token, result.expiresAt);
    return toSessionUser(result.member);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @StrictThrottle()
  @ApiOperation({ summary: 'Sign in with email and password (sets the session cookie)' })
  @ApiBody({ schema: LoginBody.jsonSchema })
  @ApiResponse({ status: 200, description: 'Signed in' })
  @ApiResponse({ status: 401, description: 'INVALID_CREDENTIALS' })
  async login(
    @Body() body: LoginBody,
    @Client() client: ClientContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SessionUser> {
    const result = await this.auth.login(body, client);
    setSessionCookie(res, this.config, result.token, result.expiresAt);
    return toSessionUser(result.member);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign out of this browser' })
  async logout(
    @Req() req: Request,
    @Client() client: ClientContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const token = readSessionToken(req);
    if (token) await this.auth.logout(token, client);
    clearSessionCookie(res, this.config);
  }

  @Get('me')
  @Authenticated()
  @ApiOperation({ summary: 'The signed-in member' })
  @ApiResponse({ status: 401, description: 'UNAUTHENTICATED' })
  me(@CurrentMember() member: Member): SessionUser {
    return toSessionUser(member);
  }
}
