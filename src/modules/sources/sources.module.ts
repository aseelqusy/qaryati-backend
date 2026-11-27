import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SourceEntity } from './entities/source.entity';
import { SourcesController } from './sources.controller';
import { SourcesService } from './sources.service';

import {
  SOURCES_REPOSITORY,
} from './repositories/sources.repository.interface';

import {
  TypeOrmSourcesRepository,
} from './repositories/typeorm-sources.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([SourceEntity]),
  ],

  controllers: [
    SourcesController,
  ],

  providers: [
    SourcesService,
    {
      provide: SOURCES_REPOSITORY,
      useClass: TypeOrmSourcesRepository,
    },
  ],

  exports: [
    SourcesService,
  ],
})
export class SourcesModule {}