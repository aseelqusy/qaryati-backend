import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';

import { FacilitiesService } from './facilities.service';
import { FacilitiesWriteTransactionService } from './facilities-write-transaction.service';

import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';
import { QueryFacilityDto } from './dto/query-facility.dto';
import {
  EconomyLinksDto,
  FacilityResponseDto,
  PaginatedResponseDto,
} from './dto/economy-response.dto';

import { EconomyMapper } from './mappers/economy.mapper';

function requireActor(actor?: CurrentUserPayload): CurrentUserPayload {
  if (!actor?.sub) {
    throw new UnauthorizedException('Authenticated user is required');
  }
  return actor;
}

@ApiTags('Facilities')
@ApiExtraModels(PaginatedResponseDto, FacilityResponseDto, EconomyLinksDto)
@Controller('api/v1')
export class FacilitiesController {
  constructor(
    private readonly service: FacilitiesService,
    private readonly writes: FacilitiesWriteTransactionService,
    private readonly mapper: EconomyMapper,
  ) {}

  @Get('villages/:villageId/facilities')
  @ApiOperation({
    summary: 'Get facilities of a village',
    description:
      'Returns paginated facilities belonging to the specified village. This endpoint is publicly accessible.',
  })
  @ApiParam({
    name: 'villageId',
    description: 'UUID of the village',
    format: 'uuid',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: 'Page number (minimum: 1)',
  })
  @ApiQuery({
    name: 'size',
    required: false,
    type: Number,
    example: 20,
    description: 'Number of records per page (1–100)',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['school', 'clinic', 'library', 'park', 'sports', 'community_center'],
    example: 'school',
  })
  @ApiOkResponse({
    description: 'Facilities retrieved successfully.',
    schema: {
      allOf: [
        { $ref: getSchemaPath(PaginatedResponseDto) },
        {
          properties: {
            items: {
              type: 'array',
              items: {
                $ref: getSchemaPath(FacilityResponseDto),
              },
            },
          },
        },
      ],
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid village UUID or query parameters.',
  })
  @ApiNotFoundResponse({
    description: 'Village not found.',
  })
  async findByVillage(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() query: QueryFacilityDto,
  ) {
    const result = await this.service.findByVillage(villageId, query);

    return this.mapper.toPaginated(result, (entity) =>
      this.mapper.toFacilityResponse(entity),
    );
  }

  @Post('villages/:villageId/facilities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a facility',
    description:
      'Creates a facility for a village. Accessible to editor, verifier, and admin roles.',
  })
  @ApiParam({
    name: 'villageId',
    description: 'UUID of the village',
    format: 'uuid',
  })
  @ApiBody({
    type: CreateFacilityDto,
  })
  @ApiCreatedResponse({
    description: 'Facility created successfully.',
    type: FacilityResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid village UUID or request body.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions.',
  })
  @ApiNotFoundResponse({
    description: 'Village not found.',
  })
  async create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateFacilityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const created = await this.writes.create(villageId, dto, user.sub);

    return this.mapper.toFacilityResponse(created);
  }

  @Patch('facilities/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update a facility',
    description:
      'Updates an existing facility. Editors can update their own records, while verifier and admin roles follow the service authorization rules.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the facility',
    format: 'uuid',
  })
  @ApiBody({
    type: UpdateFacilityDto,
  })
  @ApiOkResponse({
    description: 'Facility updated successfully.',
    type: FacilityResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid UUID, request body, or empty update.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Insufficient permissions or editor does not own the record.',
  })
  @ApiNotFoundResponse({
    description: 'Facility not found.',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFacilityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const updated = await this.writes.update(id, dto, user.sub, user.role);

    return this.mapper.toFacilityResponse(updated);
  }

  @Delete('facilities/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete a facility',
    description: 'Soft deletes a facility. Accessible only to admin users.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the facility',
    format: 'uuid',
  })
  @ApiNoContentResponse({
    description: 'Facility deleted successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid facility UUID.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Admin role required.',
  })
  @ApiNotFoundResponse({
    description: 'Facility not found.',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    await this.writes.remove(id, user.sub);
  }
}
