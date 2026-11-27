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
} from '@nestjs/common';
import { VillageRelationType } from './entities/village-relation.entity';
import { VillageRelationsService } from './village-relations.service';
import {
  CreateVillageRelationDto,
  UpdateVillageRelationDto,
  VillageRelationResponseDto,
} from './dto/village-relation.dto';

@Controller('villages/:villageId/relations')
export class VillageRelationsController {
  constructor(private readonly relationsService: VillageRelationsService) {}

  @Get()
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

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard), @Roles('editor', 'admin'), and @CurrentUser()
  @Post()
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateVillageRelationDto,
  ): Promise<VillageRelationResponseDto> {
    return this.relationsService.create(villageId, dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Patch(':relationId')
  update(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('relationId', ParseUUIDPipe) relationId: string,
    @Body() dto: UpdateVillageRelationDto,
  ): Promise<VillageRelationResponseDto> {
    return this.relationsService.update(villageId, relationId, dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Delete(':relationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('relationId', ParseUUIDPipe) relationId: string,
  ): Promise<void> {
    return this.relationsService.remove(villageId, relationId);
  }
}