import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const title = STATUS_CODES[status] ?? 'Error';
    const requestId = response.getHeader('x-request-id');

    let detail = title;
    let errors: string[] | undefined;

    if (status >= 500) {
      detail = 'An internal server error occurred.';

      this.logger.error(
        `Request failed with HTTP ${status} | ${request.method} ${request.originalUrl.split('?')[0]} | Request ID: ${requestId ?? 'unknown'}`,
      );

      if (
        process.env.NODE_ENV === 'development' ||
        process.env.NODE_ENV === 'test'
      ) {
        if (exception instanceof Error) {
          this.logger.error(exception.message, exception.stack);
        } else {
          this.logger.error('Unknown exception occurred');
        }
      }
    } else if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        detail = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const body = exceptionResponse as {
          message?: string | string[];
        };

        if (Array.isArray(body.message)) {
          detail = 'Request validation failed.';
          errors = body.message;
        } else if (typeof body.message === 'string') {
          detail = body.message;
        }
      }
    }

    const problem = {
      type: 'about:blank',
      title,
      status,
      detail,
      instance: request.originalUrl.split('?')[0],

      ...(typeof requestId === 'string' ? { requestId } : {}),

      ...(errors ? { errors } : {}),
    };

    response.status(status).type('application/problem+json').json(problem);
  }
}
