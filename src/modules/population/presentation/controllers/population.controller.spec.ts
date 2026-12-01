
import { BadRequestException } from '@nestjs/common';

import { PopulationController } from './population.controller';

import { ReadPopulationUseCase } from '../../application/use-cases/read-population.use-case';

import { PopulationGrowthUseCase } from '../../application/use-cases/population-growth.use-case';

describe('PopulationController', () => {
  let controller: PopulationController;

  const readPopulation = {
    execute: jest.fn(),
  };

  const populationGrowth = {
    execute: jest.fn(),
  };

  const villageId =
    '00000000-0000-4000-8000-000000000001';

  beforeEach(() => {
    jest.resetAllMocks();

    controller = new PopulationController(
      readPopulation as unknown as ReadPopulationUseCase,
      populationGrowth as unknown as PopulationGrowthUseCase,
    );
  });

  it('should reject page zero', async () => {
    await expect(
      controller.findAll(villageId, 0, 20),
    ).rejects.toThrow(BadRequestException);

    expect(readPopulation.execute).not.toHaveBeenCalled();
  });

  it('should reject size greater than 100', async () => {
    await expect(
      controller.findAll(villageId, 1, 101),
    ).rejects.toThrow(BadRequestException);
  });

  it('should reject negative page size', async () => {
    await expect(
      controller.findAll(villageId, 1, -5),
    ).rejects.toThrow(BadRequestException);
  });

  it('should return empty paginated results', async () => {
    readPopulation.execute.mockResolvedValue([]);

    const result = await controller.findAll(
      villageId,
      1,
      20,
    );

    expect(result).toEqual({
      data: [],
      meta: {
        page: 1,
        size: 20,
        total: 0,
        totalPages: 0,
      },
    });

    expect(readPopulation.execute)
      .toHaveBeenCalledWith(villageId, 'viewer');
  });

  it('should paginate year groups correctly', async () => {
    const groups = [2000, 2005, 2010].map(
      (referenceYear) => ({
        referenceYear,
        primary: null,
        alternatives: [],
        hasAlternatives: false,
      }),
    );

    readPopulation.execute.mockResolvedValue(groups);

    const result = await controller.findAll(
      villageId,
      2,
      2,
    );

    expect(result.data).toEqual([groups[2]]);

    expect(result.meta).toEqual({
      page: 2,
      size: 2,
      total: 3,
      totalPages: 2,
    });
  });

  it('should return the growth report', async () => {
    populationGrowth.execute.mockResolvedValue([]);

    const result =
      await controller.getGrowthReport(villageId);

    expect(result).toEqual([]);

    expect(populationGrowth.execute)
      .toHaveBeenCalledWith(villageId);
  });
});
