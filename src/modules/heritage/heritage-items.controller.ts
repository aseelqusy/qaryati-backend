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
import { CreateHeritageItemDto } from './dto/create-heritage-item.dto';
import { HeritageItemResponseDto } from './dto/heritage-item-response.dto';
import { UpdateHeritageItemDto } from './dto/update-heritage-item.dto';
import { HeritageItemsService } from './heritage-items.service';

@ApiTags('heritage-items')
@ApiBearerAuth()
@Controller('api/v1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HeritageItemsController {
  constructor(private readonly items: HeritageItemsService) {}

  @Post('villages/:villageId/heritage-items')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({ summary: 'Create a heritage item (craft, food or practice)' })
  @ApiResponse({ status: 201, type: HeritageItemResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid body or inactive source' })
  @ApiResponse({ status: 401, description: 'Missing or invalid token' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() dto: CreateHeritageItemDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.items.create(villageId, dto, requireActor(actor));
  }

  @Patch('heritage-items/:id')
  @Roles('editor', 'verifier', 'admin')
  @ApiOperation({
    summary: 'Update a heritage item',
    description: 'Requires the current version; a stale version returns 409.',
  })
  @ApiResponse({ status: 200, type: HeritageItemResponseDto })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateHeritageItemDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.items.update(id, dto, requireActor(actor));
  }

  @Delete('heritage-items/:id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a heritage item (admin only)' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'Not an admin' })
  @ApiResponse({ status: 409, description: 'Version conflict' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExpectedVersionDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    await this.items.remove(id, query.expectedVersion, requireActor(actor));
  }
}
