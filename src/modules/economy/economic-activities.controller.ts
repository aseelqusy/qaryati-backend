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
} from '@nestjs/common';
import { EconomicActivitiesService } from './economic-activities.service';
import { CreateEconomicActivityDto } from './dto/create-economic-activity.dto';
import { UpdateEconomicActivityDto } from './dto/update-economic-activity.dto';
import { QueryEconomicActivityDto } from './dto/query-economic-activity.dto';
import { EconomyMapper } from './mappers/economy.mapper';

@Controller('api/v1')
export class EconomicActivitiesController {
  constructor(private readonly service: EconomicActivitiesService) {}

  @Get('villages/:villageId/economic-activities')
  async findByVillage(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() query: QueryEconomicActivityDto,
  ) {
    const result = await this.service.findByVillage(villageId, query);
    return EconomyMapper.toPaginated(result, EconomyMapper.toActivityResponse);
  }

  @Post('villages/:villageId/economic-activities')
  async create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateEconomicActivityDto,
  ) {
    const created = await this.service.create(villageId, dto);
    return EconomyMapper.toActivityResponse(created);
  }

  @Patch('economic-activities/:id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEconomicActivityDto,
  ) {
    const updated = await this.service.update(id, dto);
    return EconomyMapper.toActivityResponse(updated);
  }

  @Delete('economic-activities/:id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}