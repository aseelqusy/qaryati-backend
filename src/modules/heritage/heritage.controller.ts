import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { HeritageItemResponseDto } from './dto/heritage-item-response.dto';
import { LandmarkResponseDto } from './dto/landmark-response.dto';
import { HeritageService } from './heritage.service';

@ApiTags('heritage')
@Controller('api/v1/villages/:villageId')
export class HeritageController {
  constructor(private readonly heritageService: HeritageService) {}

  @Get('landmarks')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'List landmarks of a village, paginated',
    description:
      'Public callers receive verified landmarks only. Editor, verifier and ' +
      'admin tokens also receive pending and rejected landmarks.',
  })
  @ApiResponse({ status: 200, type: [LandmarkResponseDto] })
  @ApiResponse({ status: 400, description: 'Invalid pagination parameters' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  listLandmarks(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() pagination: PaginationQueryDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.heritageService.listLandmarks(villageId, pagination, actor);
  }

  @Get('heritage-items')
  @ApiOperation({ summary: 'List heritage items of a village, paginated' })
  @ApiResponse({ status: 200, type: [HeritageItemResponseDto] })
  @ApiResponse({ status: 400, description: 'Invalid pagination parameters' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  listHeritageItems(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.heritageService.listHeritageItems(villageId, pagination);
  }
}