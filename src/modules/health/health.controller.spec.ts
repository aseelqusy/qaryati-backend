import { Test, TestingModule } from '@nestjs/testing';
import {
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  const healthCheckMock = { check: jest.fn() };
  const dbMock = { pingCheck: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: healthCheckMock },
        { provide: TypeOrmHealthIndicator, useValue: dbMock },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('live() returns status ok', () => {
    expect(controller.live()).toEqual({ status: 'ok' });
  });

  it('ready() checks the database', async () => {
    const okResult = { status: 'ok' };
    healthCheckMock.check.mockResolvedValue(okResult);

    const result = await controller.ready();

    expect(healthCheckMock.check).toHaveBeenCalledTimes(1);
    expect(result).toEqual(okResult);
  });

  it('ready() propagates failure when the database is down', async () => {
    healthCheckMock.check.mockRejectedValue(new Error('db down'));

    await expect(controller.ready()).rejects.toThrow('db down');
  });
});