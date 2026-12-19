import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { ApiErrorCode, ApiErrorResponse } from '@strativu/shared';
import type { Request, Response } from 'express';
import { ApiException } from './api.exception.js';

const STATUS_TO_CODE: Partial<Record<number, ApiErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

/** Turns every thrown error into the shared `ApiErrorResponse` shape. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    const body = this.toBody(exception, request);

    if (body.error.statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${body.error.statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(body.error.statusCode).json(body);
  }

  private toBody(exception: unknown, request: Request): ApiErrorResponse {
    const base = { timestamp: new Date().toISOString(), path: request.url };

    if (exception instanceof ApiException) {
      return {
        ...base,
        error: {
          code: exception.code,
          message: exception.message,
          statusCode: exception.getStatus(),
          ...exception.extra,
        },
      };
    }

    if (exception instanceof ThrottlerException) {
      return {
        ...base,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again later.',
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
        },
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      return {
        ...base,
        error: {
          code:
            STATUS_TO_CODE[statusCode] ?? (statusCode >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
          message: exception.message,
          statusCode,
        },
      };
    }

    return {
      ...base,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side.',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    };
  }
}
