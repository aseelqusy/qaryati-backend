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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { requireActor } from '../../common/utils/require-actor.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateVillageDto } from './dto/create-village.dto';
import {
  ListVillagesQueryDto,
  QueryNearbyDto,
  SearchVillageDto,
} from './dto/query-village.dto';
import { UpdateVillageDto } from './dto/update-village.dto';
import {
  NearbyVillageResponseDto,
  PaginatedVillagesResponseDto,
  SearchVillageResponseDto,
  VillageResponseDto,
} from './dto/village-response.dto';
import { VillagesService } from './villages.service';

@ApiTags('villages')
@Controller('api/v1/villages')
export class VillagesController {
  constructor(private readonly villagesService: VillagesService) {}

  @Get()
  @ApiOperation({ summary: 'List villages with pagination and optional filters' })
  @ApiResponse({ status: 200, type: PaginatedVillagesResponseDto })
  async findAll(
    @Query() query: ListVillagesQueryDto,
  ): Promise<PaginatedVillagesResponseDto> {
    return this.villagesService.findAll(query);
  }

  @Get('nearby')
  @ApiOperation({ summary: 'Find nearby villages within a radius (km)' })
  @ApiResponse({ status: 200, type: [NearbyVillageResponseDto] })
  async findNearby(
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
  @ApiOperation({ summary: 'Fuzzy Arabic search for villages by name' })
  @ApiResponse({ status: 200, type: [SearchVillageResponseDto] })
  async search(
    @Query() query: SearchVillageDto,
  ): Promise<SearchVillageResponseDto[]> {
    return this.villagesService.searchVillagesByName(query.q, query.limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get village details by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: VillageResponseDto })
  @ApiResponse({ status: 404, description: 'Village not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<VillageResponseDto> {
    return this.villagesService.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a village' })
  @ApiResponse({ status: 201, type: VillageResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Governorate or municipality not found' })
  async create(
    @Body() createVillageDto: CreateVillageDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<VillageResponseDto> {
    return this.villagesService.create(createVillageDto, requireActor(actor));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a village with optimistic version check' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: VillageResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village, governorate, or municipality not found' })
  @ApiResponse({ status: 409, description: 'Optimistic locking version conflict' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateVillageDto: UpdateVillageDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<VillageResponseDto> {
    return this.villagesService.update(
      id,
      updateVillageDto,
      requireActor(actor),
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a village (admin only)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Village soft deleted' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<void> {
    return this.villagesService.remove(id, requireActor(actor));
  }
}