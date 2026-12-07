import {
  ArgumentsHost,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  HttpException,
  Logger,
} from '@nestjs/common';
import { ProblemDetailsFilter } from './problem-details.filter';

describe('ProblemDetailsFilter', () => {
  let filter: ProblemDetailsFilter;
  let response: any;
  let host: ArgumentsHost;

  beforeEach(() => {
    filter = new ProblemDetailsFilter();

    jest.spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    response = {
      status: jest.fn().mockReturnThis(),
      type: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      getHeader: jest.fn().mockReturnValue('test-request-id'),
    };

    host = {
      switchToHttp: () => ({
        getRequest: () => ({
          originalUrl: '/api/v1/users?limit=10',
        }),
        getResponse: () => response,
      }),
    } as unknown as ArgumentsHost;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    [new BadRequestException('Invalid request'), 400, 'Bad Request'],
    [new UnauthorizedException('Invalid credentials'), 401, 'Unauthorized'],
    [new ForbiddenException('Access denied'), 403, 'Forbidden'],
    [new NotFoundException('User not found'), 404, 'Not Found'],
    [new ConflictException('Email already exists'), 409, 'Conflict'],
    [new HttpException('Too many requests', 429), 429, 'Too Many Requests'],
  ])(
    'should preserve HTTP status for %s',
    (exception, status, title) => {
      filter.catch(exception, host);

      expect(response.status).toHaveBeenCalledWith(status);

      expect(response.type).toHaveBeenCalledWith(
        'application/problem+json',
      );

      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'about:blank',
          title,
          status,
          detail: exception.message,
          instance: '/api/v1/users',
          requestId: 'test-request-id',
        }),
      );
    },
  );

  it('should preserve validation errors', () => {
    filter.catch(
      new BadRequestException([
        'email must be an email',
        'password is too short',
      ]),
      host,
    );

    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 400,
        detail: 'Request validation failed.',
        errors: [
          'email must be an email',
          'password is too short',
        ],
      }),
    );
  });

  it('should hide unexpected internal errors', () => {
    filter.catch(
      new Error('Sensitive database connection details'),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(500);

    expect(response.json).toHaveBeenCalledWith({
      type: 'about:blank',
      title: 'Internal Server Error',
      status: 500,
      detail: 'An internal server error occurred.',
      instance: '/api/v1/users',
      requestId: 'test-request-id',
    });
  });

  it('should hide explicit internal server error details', () => {
    filter.catch(
      new InternalServerErrorException('Sensitive internal details'),
      host,
    );

    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 500,
        detail: 'An internal server error occurred.',
      }),
    );
  });

  it('should omit requestId when unavailable', () => {
    response.getHeader.mockReturnValue(undefined);

    filter.catch(new NotFoundException(), host);

    const body = response.json.mock.calls[0][0];

    expect(body).not.toHaveProperty('requestId');
  });
});