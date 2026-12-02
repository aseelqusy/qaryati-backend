import { 

  Body,
  Controller,
  Get,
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
  ApiResponse,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { requireActor } from '../../common/utils/require-actor.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { LookupsService } from './lookups.service';
import {
  CreateMunicipalityDto,
  MunicipalityResponseDto,
  UpdateMunicipalityDto,
} from './dto/municipality.dto';

@ApiTags('municipalities')
@Controller('api/v1/municipalities')
export class MunicipalitiesController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get()
  @ApiOperation({ summary: 'List municipalities (optionally by governorate)' })
  @ApiResponse({ status: 200, type: [MunicipalityResponseDto] })
 @Get()
  @ApiOperation({ summary: 'List municipalities (optionally by governorate)' })
  @ApiQuery({ name: 'governorateId', required: false, format: 'uuid' })
  @ApiResponse({ status: 200, type: [MunicipalityResponseDto] })
  findAll(
    @Query('governorateId', new ParseUUIDPipe({ optional: true }))
    governorateId?: string,
  ): Promise<MunicipalityResponseDto[]> {
    return this.lookupsService.findMunicipalities(governorateId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a municipality by ID' })
  @ApiResponse({ status: 200, type: MunicipalityResponseDto })
  @ApiResponse({ status: 404, description: 'Municipality not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MunicipalityResponseDto> {
    return this.lookupsService.findMunicipalityById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a municipality' })
  @ApiResponse({ status: 201, type: MunicipalityResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Governorate not found' })
  create(
    @Body() dto: CreateMunicipalityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<MunicipalityResponseDto> {
    return this.lookupsService.createMunicipality(dto, requireActor(actor));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a municipality' })
  @ApiResponse({ status: 200, type: MunicipalityResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Municipality or governorate not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMunicipalityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<MunicipalityResponseDto> {
    return this.lookupsService.updateMunicipality(id, dto, requireActor(actor));
  }
}