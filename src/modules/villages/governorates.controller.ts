import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { LookupsService } from './lookups.service';
import {
  CreateGovernorateDto,
  GovernorateResponseDto,
  UpdateGovernorateDto,
} from './dto/governorate.dto';

@Controller('governorates')
export class GovernoratesController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get()
  findAll(): Promise<GovernorateResponseDto[]> {
    return this.lookupsService.findAllGovernorates();
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<GovernorateResponseDto> {
    return this.lookupsService.findGovernorateById(id);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard), @Roles('editor', 'admin'), and @CurrentUser()
  @Post()
  create(@Body() dto: CreateGovernorateDto): Promise<GovernorateResponseDto> {
    return this.lookupsService.createGovernorate(dto);
  }

  // TODO (Member 1): Add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('editor', 'admin')
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGovernorateDto,
  ): Promise<GovernorateResponseDto> {
    return this.lookupsService.updateGovernorate(id, dto);
  }
}