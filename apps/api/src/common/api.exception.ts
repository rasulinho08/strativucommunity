import { HttpException } from '@nestjs/common';
import type { ApiErrorCode, ApiFieldError } from '@strativu/shared';

/** Throw this from services/pipes to return a specific shared error code. */
export class ApiException extends HttpException {
  constructor(
    statusCode: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly extra: { fieldErrors?: ApiFieldError[] } = {},
  ) {
    super(message, statusCode);
  }
}
