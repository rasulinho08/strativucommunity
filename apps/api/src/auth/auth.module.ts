import { Global, Module } from '@nestjs/common';
import { MembersModule } from '#/members/members.module.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard, OptionalAuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { SessionsService } from './sessions.service.js';

/** Global so any feature can use @Authenticated() / @AdminOnly() without importing it. */
@Global()
@Module({
  imports: [MembersModule],
  controllers: [AuthController],
  providers: [AuthService, PasswordService, SessionsService, AuthGuard, OptionalAuthGuard],
  exports: [PasswordService, SessionsService, AuthGuard, OptionalAuthGuard],
})
export class AuthModule {}
