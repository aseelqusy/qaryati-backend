import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ReadPopulationUseCase } from '../../application/use-cases/read-population.use-case';

import { PopulationGrowthUseCase } from '../../application/use-cases/population-growth.use-case';

import { PopulationResponseDto } from '../dto/population-response.dto';

@Controller('api/v1/villages/:villageId/population-records')
export class PopulationController {
  constructor(
    private readonly readPopulation: ReadPopulationUseCase,
    private readonly populationGrowth: PopulationGrowthUseCase,
  ) {}

  @Get()
  async findAll(
    @Param('villageId', ParseUUIDPipe)
    villageId: string,
  ) {
    const groups = await this.readPopulation.execute(
      villageId,
      'viewer',
    );

    return groups.map((group) => ({
      referenceYear: group.referenceYear,

      primary: group.primary
        ? PopulationResponseDto.fromProps(group.primary)
        : null,

      alternatives: group.alternatives.map(
        (record) => PopulationResponseDto.fromProps(record),
      ),

      hasAlternatives: group.hasAlternatives,
    }));
  }

  @Get('growth')
  async getGrowthReport(
    @Param('villageId', ParseUUIDPipe)
    villageId: string,
  ) {
    return this.populationGrowth.execute(villageId);
  }
}