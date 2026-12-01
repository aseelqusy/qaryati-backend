import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { requireActor } from '../../common/utils/require-actor.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { VillagesService } from './villages.service';
import { CreateVillageDto } from './dto/create-village.dto';
import { QueryNearbyDto, SearchVillageDto } from './dto/query-village.dto';

@ApiTags('villages')
@Controller('api/v1/villages')
export class VillagesController {
  constructor(private readonly villagesService: VillagesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a village' })
  @ApiResponse({ status: 201, description: 'Village created' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  async create(
    @Body() createVillageDto: CreateVillageDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.villagesService.create(createVillageDto, requireActor(actor));
  }

  @Get('nearby')
  @ApiOperation({ summary: 'Find nearby villages within a radius (km)' })
  @ApiResponse({ status: 200, description: 'Nearby villages sorted by distance' })
  async findNearby(@Query() query: QueryNearbyDto) {
    return this.villagesService.findNearbyVillages(
      query.lat,
      query.lng,
      query.radiusKm,
      query.limit,
    );
  }

  @Get('search')
  @ApiOperation({ summary: 'Fuzzy Arabic search for villages by name' })
  @ApiResponse({ status: 200, description: 'Matching villages sorted by similarity' })
  async search(@Query() query: SearchVillageDto) {
    return this.villagesService.searchVillagesByName(query.q, query.limit);
  }
}