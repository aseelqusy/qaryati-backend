import { ApiParam, ApiQuery } from '@nestjs/swagger';
import { ApiResponse } from '@nestjs/swagger';
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
  UseGuards,
} from '@nestjs/common';
import { SourcesWriteTransactionService } from './sources-write-transaction.service';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';

import { SourcesService } from './sources.service';
import { CreateSourceDto } from './dto/create-source.dto';
import { UpdateSourceDto } from './dto/update-source.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { requireActor } from '../../common/utils/require-actor.util';

@ApiTags('sources')
@Controller('api/v1/sources')
export class SourcesController {
constructor(
  private readonly sourcesService: SourcesService,
  private readonly writes: SourcesWriteTransactionService,
) {}

  @Get()
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"data":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"title":{"type":"string","maxLength":255,"pattern":"\\S"},"author":{"type":"string","maxLength":255,"nullable":true},"publisher":{"type":"string","maxLength":255,"nullable":true},"year":{"type":"integer","minimum":1,"maximum":2026,"nullable":true},"url":{"type":"string","format":"uri","nullable":true},"sourceType":{"type":"string","maxLength":50,"pattern":"\\S"},"reliability":{"type":"integer","minimum":1,"maximum":5},"createdAt":{"type":"string","format":"date-time"},"updatedAt":{"type":"string","format":"date-time"}},"required":["id","title","author","publisher","year","url","sourceType","reliability","createdAt","updatedAt"]}},"meta":{"type":"object","properties":{"page":{"type":"integer"},"size":{"type":"integer"},"total":{"type":"integer"},"totalPages":{"type":"integer"}},"required":["page","size","total","totalPages"]}},"required":["data","meta"]}})
  @ApiQuery({"name":"page","required":false,"schema":{"type":"integer","minimum":1,"default":1}})
  @ApiQuery({"name":"size","required":false,"schema":{"type":"integer","minimum":1,"default":20,"maximum":100}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiOperation({ summary: 'List sources' })
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe)
    page: number,

    @Query('size', new DefaultValuePipe(20), ParseIntPipe)
    size: number,
  ) {
    return this.sourcesService.findAll(page, size);
  }

  @Get(':id')
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"title":{"type":"string","maxLength":255,"pattern":"\\S"},"author":{"type":"string","maxLength":255,"nullable":true},"publisher":{"type":"string","maxLength":255,"nullable":true},"year":{"type":"integer","minimum":1,"maximum":2026,"nullable":true},"url":{"type":"string","format":"uri","nullable":true},"sourceType":{"type":"string","maxLength":50,"pattern":"\\S"},"reliability":{"type":"integer","minimum":1,"maximum":5},"createdAt":{"type":"string","format":"date-time"},"updatedAt":{"type":"string","format":"date-time"}},"required":["id","title","author","publisher","year","url","sourceType","reliability","createdAt","updatedAt"]}})
  @ApiParam({"name":"id","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @ApiOperation({ summary: 'Get source by ID' })
  findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.sourcesService.findById(id);
  }

  @Post()
  @ApiResponse({"status":201,"description":"Resource created successfully","schema":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"title":{"type":"string","maxLength":255,"pattern":"\\S"},"author":{"type":"string","maxLength":255,"nullable":true},"publisher":{"type":"string","maxLength":255,"nullable":true},"year":{"type":"integer","minimum":1,"maximum":2026,"nullable":true},"url":{"type":"string","format":"uri","nullable":true},"sourceType":{"type":"string","maxLength":50,"pattern":"\\S"},"reliability":{"type":"integer","minimum":1,"maximum":5},"createdAt":{"type":"string","format":"date-time"},"updatedAt":{"type":"string","format":"date-time"}},"required":["id","title","author","publisher","year","url","sourceType","reliability","createdAt","updatedAt"]}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a source' })
  create(
    @Body() dto: CreateSourceDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    return this.writes.create(
      dto,
      user.sub,
    );
  }

  @Patch(':id')
  @ApiResponse({"status":200,"description":"Successful operation","schema":{"type":"object","properties":{"id":{"type":"string","format":"uuid"},"title":{"type":"string","maxLength":255,"pattern":"\\S"},"author":{"type":"string","maxLength":255,"nullable":true},"publisher":{"type":"string","maxLength":255,"nullable":true},"year":{"type":"integer","minimum":1,"maximum":2026,"nullable":true},"url":{"type":"string","format":"uri","nullable":true},"sourceType":{"type":"string","maxLength":50,"pattern":"\\S"},"reliability":{"type":"integer","minimum":1,"maximum":5},"createdAt":{"type":"string","format":"date-time"},"updatedAt":{"type":"string","format":"date-time"}},"required":["id","title","author","publisher","year","url","sourceType","reliability","createdAt","updatedAt"]}})
  @ApiParam({"name":"id","required":true,"schema":{"type":"string","format":"uuid"}})
  @ApiResponse({ status: 400, description: 'Invalid request or validation failure' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Requested resource not found' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('editor', 'verifier', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a source' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSourceDto,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    const user = requireActor(actor);

    return this.writes.update(
      id,
      dto,
      user.sub,
      user.role,
    );
  }
}