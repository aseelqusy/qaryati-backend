import {
  Controller,
  Get,
  Param,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';

import { SourcesService } from './sources.service';

@Controller('api/v1/sources')
export class SourcesController {
  constructor(
    private readonly sourcesService: SourcesService,
  ) {}

  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe)
    page: number,

    @Query('size', new DefaultValuePipe(20), ParseIntPipe)
    size: number,
  ) {
    return this.sourcesService.findAll(page, size);
  }

  @Get(':id')
  findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.sourcesService.findById(id);
  }
}