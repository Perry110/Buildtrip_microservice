import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AppError } from '../../common/errors/app.error';

/**
 * Global Exception Filter
 *
 * Centralises all error responses into the same envelope shape that
 * {@link ResponseCommon} uses for success responses. Frontend axios callers
 * can therefore read `error.response.data.message` / `.code` consistently.
 *
 * Catch order:
 *  1. {@link HttpException} thrown manually with a `ResponseCommon`-shaped body
 *     → pass it through, only attach `path` + `timestamp`.
 *  2. {@link HttpException} with `ValidationPipe` body (`{ message, error }`)
 *     or a plain string body → unify into the standard envelope.
 *  3. Project-level {@link AppError} (domain / app errors) → unify.
 *  4. Anything else (unexpected runtime error) → 500, log full stack,
 *     never leak stack traces to the client.
 *
 * Standard error envelope:
 * ```json
 * {
 *   "code": 409,
 *   "isSuccess": false,
 *   "success": false,
 *   "message": "trip_item_time_overlap",
 *   "data": null,
 *   "errorMessage": "Conflict",
 *   "path": "/api/trips/.../items",
 *   "timestamp": "2026-05-13T10:24:01.123Z"
 * }
 * ```
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let errorTitle = 'Internal Server Error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const responseBody = exception.getResponse();

      if (this.isResponseCommonShape(responseBody)) {
        const body = responseBody as Record<string, unknown>;
        this.logError(statusCode, request, body.message ?? exception.message, exception);
        response.status(statusCode).json({
          ...body,
          path: request.url,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (typeof responseBody === 'string') {
        message = responseBody;
        errorTitle = exception.message;
      } else if (typeof responseBody === 'object' && responseBody !== null) {
        const body = responseBody as Record<string, unknown>;
        message = (body.message as string | string[]) ?? exception.message;
        errorTitle = (body.error as string) ?? exception.message;
      } else {
        message = exception.message;
        errorTitle = exception.message;
      }
    } else if (exception instanceof AppError) {
      statusCode = exception.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
      message = exception.message;
      errorTitle = exception.error || errorTitle;
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url}: ${exception.message}`,
        exception.stack,
      );
    } else {
      this.logger.error(
        `Unknown exception on ${request.method} ${request.url}`,
        String(exception),
      );
    }

    this.logError(statusCode, request, message, exception);

    response.status(statusCode).json({
      code: statusCode,
      isSuccess: false,
      success: false,
      message,
      data: null,
      errorMessage: errorTitle,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  /** Detect `ResponseCommon`-shaped body so we don't re-wrap it. */
  private isResponseCommonShape(body: unknown): boolean {
    if (!body || typeof body !== 'object') return false;
    const obj = body as Record<string, unknown>;
    return (
      ('isSuccess' in obj || 'success' in obj) &&
      'code' in obj &&
      'message' in obj
    );
  }

  private logError(
    statusCode: number,
    request: Request,
    message: unknown,
    exception: unknown,
  ): void {
    const summary = `[${statusCode}] ${request.method} ${request.url} — ${JSON.stringify(message)}`;
    if (statusCode >= 500) {
      this.logger.error(summary, exception instanceof Error ? exception.stack : undefined);
    } else {
      this.logger.warn(summary);
    }
  }
}
