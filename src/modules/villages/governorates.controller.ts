import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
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
import { LookupsService } from './lookups.service';
import {
  CreateGovernorateDto,
  GovernorateResponseDto,
  UpdateGovernorateDto,
} from './dto/governorate.dto';

@ApiTags('governorates')
@Controller('api/v1/governorates')
export class GovernoratesController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get()
  @ApiOperation({ summary: 'List all governorates' })
  @ApiResponse({ status: 200, type: [GovernorateResponseDto] })
  findAll(): Promise<GovernorateResponseDto[]> {
    return this.lookupsService.findAllGovernorates();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a governorate by ID' })
  @ApiResponse({ status: 200, type: GovernorateResponseDto })
  @ApiResponse({ status: 404, description: 'Governorate not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<GovernorateResponseDto> {
    return this.lookupsService.findGovernorateById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a governorate' })
  @ApiResponse({ status: 201, type: GovernorateResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 409, description: 'Duplicate governorate name' })
  create(
    @Body() dto: CreateGovernorateDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<GovernorateResponseDto> {
    return this.lookupsService.createGovernorate(dto, requireActor(actor));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a governorate' })
  @ApiResponse({ status: 200, type: GovernorateResponseDto })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Governorate not found' })
  @ApiResponse({ status: 409, description: 'Duplicate governorate name' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGovernorateDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<GovernorateResponseDto> {
    return this.lookupsService.updateGovernorate(id, dto, requireActor(actor));
  }
}