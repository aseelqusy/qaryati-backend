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
import { FacilitiesService } from './facilities.service';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';
import { QueryFacilityDto } from './dto/query-facility.dto';
import { EconomyMapper } from './mappers/economy.mapper';

@Controller('api/v1')
export class FacilitiesController {
  constructor(private readonly service: FacilitiesService) {}

  @Get('villages/:villageId/facilities')
  async findByVillage(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() query: QueryFacilityDto,
  ) {
    const result = await this.service.findByVillage(villageId, query);
    return EconomyMapper.toPaginated(result, EconomyMapper.toFacilityResponse);
  }

  @Post('villages/:villageId/facilities')
  async create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateFacilityDto,
  ) {
    const created = await this.service.create(villageId, dto);
    return EconomyMapper.toFacilityResponse(created);
  }

  @Patch('facilities/:id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFacilityDto,
  ) {
    const updated = await this.service.update(id, dto);
    return EconomyMapper.toFacilityResponse(updated);
  }

  @Delete('facilities/:id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}