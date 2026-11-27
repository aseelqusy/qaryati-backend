import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { LookupsService } from './lookups.service';
import {
  CreateMunicipalityDto,
  MunicipalityResponseDto,
  UpdateMunicipalityDto,
} from './dto/municipality.dto';

@Controller('municipalities')
export class MunicipalitiesController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get()
  findAll(
    @Query('governorateId', new ParseUUIDPipe({ optional: true }))
    governorateId?: string,
  ): Promise<MunicipalityResponseDto[]> {
    return this.lookupsService.findMunicipalities(governorateId);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MunicipalityResponseDto> {
    return this.lookupsService.findMunicipalityById(id);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard), @Roles('editor', 'admin'), and @CurrentUser()
  @Post()
  create(@Body() dto: CreateMunicipalityDto): Promise<MunicipalityResponseDto> {
    return this.lookupsService.createMunicipality(dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMunicipalityDto,
  ): Promise<MunicipalityResponseDto> {
    return this.lookupsService.updateMunicipality(id, dto);
  }
}