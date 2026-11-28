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
import { CreateLandmarkDto } from './dto/create-landmark.dto';
import { LandmarkResponseDto } from './dto/landmark-response.dto';
import { RejectLandmarkDto } from './dto/reject-landmark.dto';
import { UpdateLandmarkDto } from './dto/update-landmark.dto';
import { LandmarksService } from './landmarks.service';

@ApiTags('landmarks')
@ApiBearerAuth()
@Controller('api/v1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LandmarksController {
  constructor(private readonly landmarks: LandmarksService) {}

  @Post('villages/:villageId/landmarks')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({
    summary: 'Create a landmark, optionally with PostGIS coordinates',
  })
  @ApiResponse({ status: 201, type: LandmarkResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid body or inactive source' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateLandmarkDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.landmarks.create(villageId, dto, requireActor(actor));
  }

  @Patch('landmarks/:id')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({
    summary: 'Update a landmark',
    description:
      'Send `location: null` to clear coordinates. Requires the current ' +
      'version; a stale version returns 409.',
  })
  @ApiResponse({ status: 200, type: LandmarkResponseDto })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLandmarkDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.landmarks.update(id, dto, requireActor(actor));
  }

  @Post('landmarks/:id/verify')
  @Roles('verifier', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify a pending landmark' })
  @ApiResponse({ status: 200, type: LandmarkResponseDto })
  @ApiResponse({ status: 409, description: 'Not pending or version conflict' })
  verify(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.landmarks.review(
      id,
      'verified',
      dto.expectedVersion,
      requireActor(actor),
    );
  }

  @Post('landmarks/:id/reject')
  @Roles('verifier', 'admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a pending landmark' })
  @ApiResponse({ status: 200, type: LandmarkResponseDto })
  @ApiResponse({ status: 409, description: 'Not pending or version conflict' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectLandmarkDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.landmarks.review(
      id,
      'rejected',
      dto.expectedVersion,
      requireActor(actor),
      dto.reason.trim(),
    );
  }

  @Delete('landmarks/:id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a landmark (admin only)' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'Not an admin' })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    await this.landmarks.remove(id, query.expectedVersion, requireActor(actor));
  }
}
