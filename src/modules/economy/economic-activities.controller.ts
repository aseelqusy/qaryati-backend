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

import { EconomicActivitiesService } from './economic-activities.service';
import { EconomicActivitiesWriteTransactionService } from './economic-activities-write-transaction.service';

import { CreateEconomicActivityDto } from './dto/create-economic-activity.dto';
import { UpdateEconomicActivityDto } from './dto/update-economic-activity.dto';
import { QueryEconomicActivityDto } from './dto/query-economic-activity.dto';
import {
  EconomicActivityResponseDto,
  EconomyLinksDto,
  PaginatedResponseDto,
} from './dto/economy-response.dto';

import { EconomyMapper } from './mappers/economy.mapper';

function requireActor(actor?: CurrentUserPayload): CurrentUserPayload {
  if (!actor?.sub) {
    throw new UnauthorizedException('Authenticated user is required');
  }
  return actor;
}

@ApiTags('Economic Activities')
@ApiExtraModels(
  PaginatedResponseDto,
  EconomicActivityResponseDto,
  EconomyLinksDto,
)
@Controller('api/v1')
export class EconomicActivitiesController {
  constructor(
    private readonly service: EconomicActivitiesService,
    private readonly writes: EconomicActivitiesWriteTransactionService,
    private readonly mapper: EconomyMapper,
  ) {}

  @Get('villages/:villageId/economic-activities')
  @ApiOperation({
    summary: 'Get economic activities of a village',
    description:
      'Returns paginated economic activities belonging to the specified village. This endpoint is publicly accessible.',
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
    enum: ['crop', 'craft', 'industry'],
    example: 'crop',
  })
  @ApiOkResponse({
    description: 'Economic activities retrieved successfully.',
    schema: {
      allOf: [
        { $ref: getSchemaPath(PaginatedResponseDto) },
        {
          properties: {
            items: {
              type: 'array',
              items: {
                $ref: getSchemaPath(EconomicActivityResponseDto),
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
    @Query() query: QueryEconomicActivityDto,
  ) {
    const result = await this.service.findByVillage(villageId, query);

    return this.mapper.toPaginated(result, (entity) =>
      this.mapper.toActivityResponse(entity),
    );
  }

  @Post('villages/:villageId/economic-activities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create an economic activity',
    description:
      'Creates an economic activity for a village. Accessible to editor, verifier, and admin roles.',
  })
  @ApiParam({
    name: 'villageId',
    description: 'UUID of the village',
    format: 'uuid',
  })
  @ApiBody({
    type: CreateEconomicActivityDto,
  })
  @ApiCreatedResponse({
    description: 'Economic activity created successfully.',
    type: EconomicActivityResponseDto,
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
    @Body() dto: CreateEconomicActivityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const created = await this.writes.create(villageId, dto, user.sub);

    return this.mapper.toActivityResponse(created);
  }

  @Patch('economic-activities/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update an economic activity',
    description:
      'Updates an existing economic activity. Editors can update their own records, while verifier and admin roles follow the service authorization rules.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the economic activity',
    format: 'uuid',
  })
  @ApiBody({
    type: UpdateEconomicActivityDto,
  })
  @ApiOkResponse({
    description: 'Economic activity updated successfully.',
    type: EconomicActivityResponseDto,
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
    description: 'Economic activity not found.',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEconomicActivityDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    const updated = await this.writes.update(id, dto, user.sub, user.role);

    return this.mapper.toActivityResponse(updated);
  }

  @Delete('economic-activities/:id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete an economic activity',
    description:
      'Soft deletes an economic activity. Accessible only to admin users.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the economic activity',
    format: 'uuid',
  })
  @ApiNoContentResponse({
    description: 'Economic activity deleted successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid economic activity UUID.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token.',
  })
  @ApiForbiddenResponse({
    description: 'Admin role required.',
  })
  @ApiNotFoundResponse({
    description: 'Economic activity not found.',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    await this.writes.remove(id, user.sub);
  }
}
