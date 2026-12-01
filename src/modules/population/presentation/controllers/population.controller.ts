import { ApiParam, ApiQuery } from '@nestjs/swagger';
import { ApiResponse } from '@nestjs/swagger';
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
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"data":{"type":"array","items":{"type":"object","properties":{"referenceYear":{"type":"integer"},"primary":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"villageId":{"type":"string","format":"uuid"},"value":{"type":"integer","minimum":1,"maximum":2147483647},"referenceYear":{"type":"integer","minimum":1800,"maximum":2026},"sourceId":{"type":"string","format":"uuid"},"status":{"type":"string","enum":["pending","verified","rejected"]},"rejectionReason":{"type":"string","nullable":true},"version":{"type":"integer","minimum":1},"updatedAt":{"type":"string","format":"date-time","nullable":true},"reliability":{"type":"integer","nullable":true}},"required":["id","villageId","value","referenceYear","sourceId","status","rejectionReason","version","updatedAt","reliability"],"nullable":true},"alternatives":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"villageId":{"type":"string","format":"uuid"},"value":{"type":"integer","minimum":1,"maximum":2147483647},"referenceYear":{"type":"integer","minimum":1800,"maximum":2026},"sourceId":{"type":"string","format":"uuid"},"status":{"type":"string","enum":["pending","verified","rejected"]},"rejectionReason":{"type":"string","nullable":true},"version":{"type":"integer","minimum":1},"updatedAt":{"type":"string","format":"date-time","nullable":true},"reliability":{"type":"integer","nullable":true}},"required":["id","villageId","value","referenceYear","sourceId","status","rejectionReason","version","updatedAt","reliability"]}},"hasAlternatives":{"type":"boolean"}},"required":["referenceYear","primary","alternatives","hasAlternatives"]}},"meta":{"type":"object","properties":{"page":{"type":"integer"},"size":{"type":"integer"},"total":{"type":"integer"},"totalPages":{"type":"integer"}},"required":["page","size","total","totalPages"]}},"required":["data","meta"]}})
  @ApiParam({"name":"villageId","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiQuery({"name":"page","required":false,"schema":{"type":"integer","minimum":1,"default":1}})
  @ApiQuery({"name":"size","required":false,"schema":{"type":"integer","minimum":1,"default":20,"maximum":100}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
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
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"array","items":{"type":"object","properties":{"referenceYear":{"type":"integer"},"population":{"type":"integer"},"previousYear":{"type":"integer","nullable":true},"previousPopulation":{"type":"integer","nullable":true},"populationChange":{"type":"integer","nullable":true},"growthPercentage":{"type":"number","nullable":true}},"required":["referenceYear","population","previousYear","previousPopulation","populationChange","growthPercentage"]}}})
  @ApiParam({"name":"villageId","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  async getGrowthReport(
    @Param('villageId', ParseUUIDPipe)
    villageId: string,
  ) {
    return this.populationGrowth.execute(villageId);
  }
}