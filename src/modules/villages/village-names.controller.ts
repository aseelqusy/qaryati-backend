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
import { VillageNameType } from './entities/village-name.entity';
import { VillageNamesService } from './village-names.service';
import {
  CreateVillageNameDto,
  UpdateVillageNameDto,
  VillageNameResponseDto,
} from './dto/village-name.dto';

@ApiTags('village-names')
@Controller('api/v1/villages/:villageId/names')
export class VillageNamesController {
  constructor(private readonly namesService: VillageNamesService) {}

  @Get()
  @ApiOperation({ summary: 'List alternate/historical names for a village' })
  @ApiResponse({ status: 200, type: [VillageNameResponseDto] })
  @ApiResponse({ status: 404, description: 'Village not found' })
 @Get()
  @ApiOperation({ summary: 'List alternate/historical names for a village' })
  @ApiQuery({ name: 'nameType', required: false, enum: VillageNameType })
  @ApiResponse({ status: 200, type: [VillageNameResponseDto] })
  findAll(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query('nameType', new ParseEnumPipe(VillageNameType, { optional: true }))
    nameType?: VillageNameType,
  ): Promise<VillageNameResponseDto[]> {
    return this.namesService.findByVillage(villageId, nameType);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add an alternate/historical name to a village' })
  @ApiResponse({ status: 201, type: VillageNameResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village or source not found' })
  @ApiResponse({ status: 409, description: 'Duplicate name for village' })
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateVillageNameDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<VillageNameResponseDto> {
    return this.namesService.create(villageId, dto, requireActor(actor));
  }

  @Patch(':nameId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a village name entry' })
  @ApiResponse({ status: 200, type: VillageNameResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village name or source not found' })
  @ApiResponse({ status: 409, description: 'Duplicate name for village' })
  update(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('nameId', ParseUUIDPipe) nameId: string,
    @Body() dto: UpdateVillageNameDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<VillageNameResponseDto> {
    return this.namesService.update(villageId, nameId, dto, requireActor(actor));
  }

  @Delete(':nameId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a village name entry' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village name not found' })
  remove(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('nameId', ParseUUIDPipe) nameId: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<void> {
    return this.namesService.remove(villageId, nameId, requireActor(actor));
  }
}