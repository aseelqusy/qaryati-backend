import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { requireActor } from '../common/utils/require-actor.util';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../modules/auth/guards/roles.guard';
import { HistoryOverviewResponseDto } from './dto/history-overview-response.dto';
import { UpdateHistoryOverviewDto } from './dto/update-history-overview.dto';
import { HistoryService } from './history.service';

@ApiTags('history')
@ApiBearerAuth()
@Controller('api/v1/villages/:villageId/history')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HistoryOverviewController {
  constructor(private readonly historyService: HistoryService) {}

  @Patch('overview')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({
    summary: 'Update the history overview of a village',
    description:
      'Send `historyOverview: null` to clear it, or non-empty text to set it. ' +
      'Requires the current version; a stale version returns 409.',
  })
  @ApiResponse({ status: 200, type: HistoryOverviewResponseDto })
  @ApiResponse({ status: 403, description: 'Editors may only edit own villages' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  updateOverview(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: UpdateHistoryOverviewDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.historyService.updateOverview(
      villageId,
      dto,
      requireActor(actor),
    );
  }
}
