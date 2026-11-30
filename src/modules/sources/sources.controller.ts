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
  @ApiOperation({ summary: 'Get source by ID' })
  findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.sourcesService.findById(id);
  }

  @Post()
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