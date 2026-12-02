import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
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
import { VillageRelationType } from './entities/village-relation.entity';
import { VillageRelationsService } from './village-relations.service';
import {
  CreateVillageRelationDto,
  UpdateVillageRelationDto,
  VillageRelationResponseDto,
} from './dto/village-relation.dto';

@ApiTags('village-relations')
@Controller('api/v1/villages/:villageId/relations')
export class VillageRelationsController {
  constructor(private readonly relationsService: VillageRelationsService) {}

  @Get()
  @ApiOperation({ summary: 'List relations for a village' })
  @ApiResponse({ status: 200, type: [VillageRelationResponseDto] })
  @ApiResponse({ status: 404, description: 'Village not found' })
 @Get()
  @ApiOperation({ summary: 'List relations for a village' })
  @ApiQuery({ name: 'relationType', required: false, enum: VillageRelationType })
  @ApiResponse({ status: 200, type: [VillageRelationResponseDto] })
  findAll(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query(
      'relationType',
      new ParseEnumPipe(VillageRelationType, { optional: true }),
    )
    relationType?: VillageRelationType,
  ): Promise<VillageRelationResponseDto[]> {
    return this.relationsService.findByVillage(villageId, relationType);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a relation between two villages' })
  @ApiResponse({ status: 201, type: VillageRelationResponseDto })
  @ApiResponse({ status: 400, description: 'Self-relation is not allowed' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  @ApiResponse({ status: 409, description: 'Duplicate relation' })
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateVillageRelationDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<VillageRelationResponseDto> {
    return this.relationsService.create(villageId, dto, requireActor(actor));
  }

  @Patch(':relationId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a village relation' })
  @ApiResponse({ status: 200, type: VillageRelationResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Relation not found' })
  @ApiResponse({ status: 409, description: 'Duplicate relation type' })
  update(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('relationId', ParseUUIDPipe) relationId: string,
    @Body() dto: UpdateVillageRelationDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<VillageRelationResponseDto> {
    return this.relationsService.update(
      villageId,
      relationId,
      dto,
      requireActor(actor),
    );
  }

  @Delete(':relationId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a village relation' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Relation not found' })
  remove(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('relationId', ParseUUIDPipe) relationId: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<void> {
    return this.relationsService.remove(
      villageId,
      relationId,
      requireActor(actor),
    );
  }
}