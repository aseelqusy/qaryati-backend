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
import { HistoricalEventResponseDto } from './dto/historical-event-response.dto';
import { HistoryOverviewResponseDto } from './dto/history-overview-response.dto';
import { HistoryService } from './history.service';

@ApiTags('history')
@Controller('api/v1')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get('villages/:villageId/history/overview')
  @ApiOperation({ summary: 'Read the history overview of a village' })
  @ApiResponse({ status: 200, type: HistoryOverviewResponseDto })
  @ApiResponse({ status: 404, description: 'Village not found' })
  getOverview(@Param('villageId', ParseUUIDPipe) villageId: string) {
    return this.historyService.getOverview(villageId);
  }

  @Get('villages/:villageId/historical-events')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'List historical events of a village, paginated',
    description:
      'Public callers receive verified events only. Editor, verifier and ' +
      'admin tokens also receive pending and rejected events.',
  })
  @ApiResponse({ status: 200, type: [HistoricalEventResponseDto] })
  @ApiResponse({ status: 400, description: 'Invalid pagination parameters' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  listHistoricalEvents(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Query() pagination: PaginationQueryDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.historyService.listHistoricalEvents(villageId, pagination, actor);
  }
}