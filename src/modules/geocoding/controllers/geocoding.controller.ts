import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';

import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../../common/decorators/current-user.decorator';

import { GeocodingService } from '../services/geocoding.service';
import { GeocodingQueryDto } from '../dto/geocoding-query.dto';
import { GeocodingResponseDto } from '../dto/geocoding-response.dto';

@ApiTags('Geocoding')
@Controller('api/v1/geocoding')
export class GeocodingController {
  constructor(
    private readonly geocodingService: GeocodingService,
  ) {}

  @Get('search')
  @ApiOperation({
    summary: 'Search for a location using its name',
    description:
      'Returns geographic coordinates for a village or location using an external geocoding provider.',
  })
  @ApiQuery({
    name: 'query',
    required: true,
    example: 'Abu Dis, Palestine',
  })
  @ApiOkResponse({
    description: 'Location found successfully',
    type: GeocodingResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No matching location was found',
  })
  @ApiServiceUnavailableResponse({
    description: 'External geocoding service is unavailable',
  })
  async search(
    @Query() queryDto: GeocodingQueryDto,
  ): Promise<GeocodingResponseDto> {
    const result = await this.geocodingService.geocode(
      queryDto.query,
    );

    if (!result) {
      throw new NotFoundException('Location not found');
    }

    return {
      query: queryDto.query,
      latitude: result.latitude,
      longitude: result.longitude,
      displayName: result.displayName,
      type: result.type,
      category: result.category,
      attribution: result.attribution,
    };
  }

  @Post('villages/:villageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({
    summary: 'Geocode and save a village location',
    description:
      'Fetches coordinates from Nominatim and saves them only if the village location is empty.',
  })
  @ApiOkResponse({
    description: 'Village location retrieved or saved successfully',
    type: GeocodingResponseDto,
  })
  async geocodeVillage(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ): Promise<GeocodingResponseDto> {
    if (!actor?.sub) {
      throw new UnauthorizedException(
        'Authenticated user is required',
      );
    }

    return this.geocodingService.geocodeVillage(
      villageId,
      actor,
    );
  }
}
