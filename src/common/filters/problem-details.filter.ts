import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface ProblemDetails {
  type: 'about:blank';
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  traceId?: string;
  errors?: unknown[];
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    let status = 500;
    let title = 'Internal Server Error';
    let detail = 'An unexpected error occurred.';
    let code = 'INTERNAL_SERVER_ERROR';
    let errors: unknown[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const body =
        typeof exceptionResponse === 'object' && exceptionResponse !== null
          ? exceptionResponse
          : { message: exceptionResponse };
      const message = 'message' in body ? body.message : undefined;

      title =
        'error' in body && typeof body.error === 'string'
          ? body.error
          : 'Request Failed';
      code =
        'code' in body && typeof body.code === 'string'
          ? body.code
          : `HTTP_${status}`;

      if (Array.isArray(message)) {
        errors = message;
        detail = 'Validation failed.';
      } else if (typeof message === 'string') {
        detail = message;
      }
    } else {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const problem: ProblemDetails = {
      type: 'about:blank',
      title,
      status,
      detail,
      instance: request.url,
      code,
      ...(typeof request.id === 'string' ? { traceId: request.id } : {}),
      ...(errors ? { errors } : {}),
    };

    response
      .status(status)
      .type('application/problem+json')
      .json(problem);
  }
}
