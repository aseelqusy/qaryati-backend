import {
  Controller,
  Get,
  Param,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../../../common/decorators/current-user.decorator';

import { OptionalJwtAuthGuard } from '../../../../common/guards/optional-jwt-auth.guard';

import { ReadPopulationUseCase } from '../../application/use-cases/read-population.use-case';

import { PopulationGrowthUseCase } from '../../application/use-cases/population-growth.use-case';

import { PopulationResponseDto } from '../dto/population-response.dto';

@ApiTags('population-records')
@Controller('api/v1/villages/:villageId/population-records')
export class PopulationController {
  constructor(
    private readonly readPopulation: ReadPopulationUseCase,
    private readonly populationGrowth: PopulationGrowthUseCase,
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async findAll(
    @Param('villageId', ParseUUIDPipe)
    villageId: string,

    @Query('page', new DefaultValuePipe(1), ParseIntPipe)
    page: number,

    @Query('size', new DefaultValuePipe(20), ParseIntPipe)
    size: number,

    @CurrentUser()
    actor?: CurrentUserPayload,
  ) {
    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(size) ||
      page < 1 ||
      size < 1 ||
      size > 100 ||
      !Number.isSafeInteger((page - 1) * size)
    ) {
      throw new BadRequestException(
        'Invalid pagination parameters',
      );
    }

    const groups = await this.readPopulation.execute(
      villageId,
      actor?.role ?? 'viewer',
    );

    const total = groups.length;
    const start = (page - 1) * size;

    const paginatedGroups = groups.slice(
      start,
      start + size,
    );

    return {
      data: paginatedGroups.map((group) => ({
        referenceYear: group.referenceYear,

        primary: group.primary
          ? PopulationResponseDto.fromProps(group.primary)
          : null,

        alternatives: group.alternatives.map(
          (record) => PopulationResponseDto.fromProps(record),
        ),

        hasAlternatives: group.hasAlternatives,
      })),

      meta: {
        page,
        size,
        total,
        totalPages: Math.ceil(total / size),
      },
    };
  }

  @Get('growth')
  async getGrowthReport(
    @Param('villageId', ParseUUIDPipe)
    villageId: string,
  ) {
    return this.populationGrowth.execute(villageId);
  }
}