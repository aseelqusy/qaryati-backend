import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ProblemDetailsFilter } from './problem-details.filter';

describe('ProblemDetailsFilter', () => {
  let filter: ProblemDetailsFilter;
  let request: Partial<Request> & { id: string };
  let response: {
    status: jest.Mock;
    type: jest.Mock;
    json: jest.Mock;
  };
  let host: ArgumentsHost;

  beforeEach(() => {
    filter = new ProblemDetailsFilter();
    request = { url: '/api/v1/villages/1', id: 'trace-123' };
    response = {
      status: jest.fn().mockReturnThis(),
      type: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    host = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response as unknown as Response,
      }),
    } as unknown as ArgumentsHost;
  });

  it('returns an RFC 9457 conflict response', () => {
    filter.catch(new ConflictException('Version conflict'), host);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.type).toHaveBeenCalledWith('application/problem+json');
    expect(response.json).toHaveBeenCalledWith({
      type: 'about:blank',
      title: 'Conflict',
      status: 409,
      detail: 'Version conflict',
      instance: '/api/v1/villages/1',
      code: 'HTTP_409',
      traceId: 'trace-123',
    });
  });

  it('includes validation errors in a 400 response', () => {
    const exception = new BadRequestException({
      statusCode: 400,
      message: ['nameEn must be a string', 'latitude must be a number'],
      error: 'Bad Request',
    });

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Bad Request',
        status: 400,
        detail: 'Validation failed.',
        errors: ['nameEn must be a string', 'latitude must be a number'],
      }),
    );
  });

  it('returns a generic 500 response without exposing an unknown error message', () => {
    const loggerError = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    try {
      filter.catch(new Error('private database detail'), host);

      expect(response.status).toHaveBeenCalledWith(500);
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Internal Server Error',
          detail: 'An unexpected error occurred.',
          code: 'INTERNAL_SERVER_ERROR',
        }),
      );
      expect(JSON.stringify(response.json.mock.calls[0][0])).not.toContain(
        'private database detail',
      );
      expect(loggerError).toHaveBeenCalledWith(expect.stringContaining('private database detail'));
    } finally {
      loggerError.mockRestore();
    }
  });
});
