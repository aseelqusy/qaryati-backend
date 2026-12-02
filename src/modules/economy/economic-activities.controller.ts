
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';

import { EconomicActivitiesService } from './economic-activities.service';
import { EconomicActivitiesWriteTransactionService } from './economic-activities-write-transaction.service';

import { CreateEconomicActivityDto } from './dto/create-economic-activity.dto';
import { UpdateEconomicActivityDto } from './dto/update-economic-activity.dto';
import { QueryEconomicActivityDto } from './dto/query-economic-activity.dto';

import { EconomyMapper } from './mappers/economy.mapper';

function requireActor(actor?: CurrentUserPayload): CurrentUserPayload {
  if (!actor?.sub) {
    throw new UnauthorizedException('Authenticated user is required');
  }
  return actor;
}

@Controller('api/v1')
export class EconomicActivitiesController {
  constructor(
    private readonly service: EconomicActivitiesService,
    private readonly writes: EconomicActivitiesWriteTransactionService,
    private readonly mapper: EconomyMapper,
  ) {}

  @Get('villages/:villageId/economic-activities')
  async findByVillage(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() query: QueryEconomicActivityDto,
  ) {
    const result = await this.service.findByVillage(villageId, query);

    return this.mapper.toPaginated(
      result,
      (entity) => this.mapper.toActivityResponse(entity),
    );
  }

  @Post('villages/:villageId/economic-activities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  async create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateEconomicActivityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const created = await this.writes.create(villageId, dto, user.sub);

    return this.mapper.toActivityResponse(created);
  }

  @Patch('economic-activities/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEconomicActivityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const updated = await this.writes.update(
      id,
      dto,
      user.sub,
      user.role,
    );

    return this.mapper.toActivityResponse(updated);
  }

  @Delete('economic-activities/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    await this.writes.remove(id, user.sub);
  }
}
