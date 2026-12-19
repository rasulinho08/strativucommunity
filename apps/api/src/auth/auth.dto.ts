import { loginSchema, signupSchema } from '@strativu/shared';
import { createZodDto } from '#/common/zod-validation.pipe.js';

export class SignupBody extends createZodDto(signupSchema) {}
export class LoginBody extends createZodDto(loginSchema) {}
