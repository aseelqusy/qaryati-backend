import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { VillagesService } from './villages.service';
import { CreateVillageDto } from './dto/create-village.dto';
import { QueryNearbyDto, SearchVillageDto } from './dto/query-village.dto';

@Controller('api/v1/villages')
export class VillagesController {
  constructor(private readonly villagesService: VillagesService) {}

  // POST /api/v1/villages
  @Post()
  async create(@Body() createVillageDto: CreateVillageDto) {
    return this.villagesService.create(createVillageDto);
  }

  // GET /api/v1/villages/nearby?lat=31.9&lng=35.2&radiusKm=10&limit=20
  @Get('nearby')
  async findNearby(@Query() query: QueryNearbyDto) {
    return this.villagesService.findNearbyVillages(
      query.lat,
      query.lng,
      query.radiusKm,
      query.limit,
    );
  }

  // GET /api/v1/villages/search?q=القدس&limit=20
  @Get('search')
  async search(@Query() query: SearchVillageDto) {
    return this.villagesService.searchVillagesByName(query.q, query.limit);
  }
}