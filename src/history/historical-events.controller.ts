import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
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
import { ExpectedVersionDto } from '../common/dto/expected-version.dto';
import { requireActor } from '../common/utils/require-actor.util';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../modules/auth/guards/roles.guard';
import { CreateHistoricalEventDto } from './dto/create-historical-event.dto';
import { HistoricalEventResponseDto } from './dto/historical-event-response.dto';
import { RejectHistoricalEventDto } from './dto/reject-historical-event.dto';
import { UpdateHistoricalEventDto } from './dto/update-historical-event.dto';
import { HistoricalEventsService } from './historical-events.service';

@ApiTags('historical-events')
@ApiBearerAuth()
@Controller('api/v1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HistoricalEventsController {
  constructor(private readonly events: HistoricalEventsService) {}

  @Post('villages/:villageId/historical-events')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({ summary: 'Create a historical event (source is required)' })
  @ApiResponse({ status: 201, type: HistoricalEventResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid body or inactive source' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateHistoricalEventDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.create(villageId, dto, requireActor(actor));
  }

  @Patch('historical-events/:id')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({
    summary: 'Update a historical event',
    description:
      'Requires the current version. A stale version returns 409 and an ' +
      'edit sends the record back to pending for re-review.',
  })
  @ApiResponse({ status: 200, type: HistoricalEventResponseDto })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateHistoricalEventDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.update(id, dto, requireActor(actor));
  }

  @Post('historical-events/:id/verify')
  @Roles('verifier', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify a pending historical event' })
  @ApiResponse({ status: 200, type: HistoricalEventResponseDto })
  @ApiResponse({ status: 409, description: 'Not pending or version conflict' })
  verify(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.review(
      id,
      'verified',
      dto.expectedVersion,
      requireActor(actor),
    );
  }

  @Post('historical-events/:id/reject')
  @Roles('verifier', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a pending historical event' })
  @ApiResponse({ status: 200, type: HistoricalEventResponseDto })
  @ApiResponse({ status: 409, description: 'Not pending or version conflict' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectHistoricalEventDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.review(
      id,
      'rejected',
      dto.expectedVersion,
      requireActor(actor),
      dto.reason.trim(),
    );
  }

  @Delete('historical-events/:id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a historical event (admin only)' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'Not an admin' })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    await this.events.remove(id, query.expectedVersion, requireActor(actor));
  }
}
