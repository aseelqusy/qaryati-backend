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
import { VillageNameType } from './entities/village-name.entity';
import { VillageNamesService } from './village-names.service';
import {
  CreateVillageNameDto,
  UpdateVillageNameDto,
  VillageNameResponseDto,
} from './dto/village-name.dto';

@Controller('villages/:villageId/names')
export class VillageNamesController {
  constructor(private readonly namesService: VillageNamesService) {}

  @Get()
  findAll(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query('nameType', new ParseEnumPipe(VillageNameType, { optional: true }))
    nameType?: VillageNameType,
  ): Promise<VillageNameResponseDto[]> {
    return this.namesService.findByVillage(villageId, nameType);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard), @Roles('editor', 'admin'), and @CurrentUser()
  @Post()
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateVillageNameDto,
  ): Promise<VillageNameResponseDto> {
    return this.namesService.create(villageId, dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Patch(':nameId')
  update(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('nameId', ParseUUIDPipe) nameId: string,
    @Body() dto: UpdateVillageNameDto,
  ): Promise<VillageNameResponseDto> {
    return this.namesService.update(villageId, nameId, dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Delete(':nameId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Param('nameId', ParseUUIDPipe) nameId: string,
  ): Promise<void> {
    return this.namesService.remove(villageId, nameId);
  }
}