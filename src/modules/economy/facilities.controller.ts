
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

import { FacilitiesService } from './facilities.service';
import { FacilitiesWriteTransactionService } from './facilities-write-transaction.service';

import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';
import { QueryFacilityDto } from './dto/query-facility.dto';

import { EconomyMapper } from './mappers/economy.mapper';

function requireActor(actor?: CurrentUserPayload): CurrentUserPayload {
  if (!actor?.sub) {
    throw new UnauthorizedException('Authenticated user is required');
  }
  return actor;
}

@Controller('api/v1')
export class FacilitiesController {
  constructor(
    private readonly service: FacilitiesService,
    private readonly writes: FacilitiesWriteTransactionService,
    private readonly mapper: EconomyMapper,
  ) {}

  @Get('villages/:villageId/facilities')
  async findByVillage(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() query: QueryFacilityDto,
  ) {
    const result = await this.service.findByVillage(villageId, query);

    return this.mapper.toPaginated(
      result,
      (entity) => this.mapper.toFacilityResponse(entity),
    );
  }

  @Post('villages/:villageId/facilities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  async create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateFacilityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const created = await this.writes.create(villageId, dto, user.sub);

    return this.mapper.toFacilityResponse(created);
  }

  @Patch('facilities/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFacilityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const updated = await this.writes.update(
      id,
      dto,
      user.sub,
      user.role,
    );

    return this.mapper.toFacilityResponse(updated);
  }

  @Delete('facilities/:id')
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
