import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { VillagesService } from './villages.service';
import { CreateVillageDto } from './dto/create-village.dto';
import { UpdateVillageDto } from './dto/update-village.dto';
import {
  ListVillagesQueryDto,
  QueryNearbyDto,
  SearchVillageDto,
} from './dto/query-village.dto';
import {
  NearbyVillageResponseDto,
  PaginatedVillagesResponseDto,
  VillageResponseDto,
} from './dto/village-response.dto';

@Controller('villages')
export class VillagesController {
  constructor(private readonly villagesService: VillagesService) {}

  @Get()
  findAll(
    @Query() query: ListVillagesQueryDto,
  ): Promise<PaginatedVillagesResponseDto> {
    return this.villagesService.findAll(query);
  }

  @Get('nearby')
  findNearby(
    @Query() query: QueryNearbyDto,
  ): Promise<NearbyVillageResponseDto[]> {
    return this.villagesService.findNearbyVillages(
      query.lat,
      query.lng,
      query.radiusKm,
      query.limit,
    );
  }

  @Get('search')
  search(@Query() query: SearchVillageDto): Promise<VillageResponseDto[]> {
    return this.villagesService.searchVillagesByName(query.q, query.limit);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<VillageResponseDto> {
    return this.villagesService.findOne(id);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard), @Roles('editor', 'admin'), and @CurrentUser()
  @Post()
  create(@Body() dto: CreateVillageDto): Promise<VillageResponseDto> {
    return this.villagesService.create(dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVillageDto,
  ): Promise<VillageResponseDto> {
    return this.villagesService.update(id, dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.villagesService.remove(id);
  }
}