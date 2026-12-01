import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SourcesWriteTransactionService } from './sources-write-transaction.service';

import { AuthModule } from '../auth/auth.module';
import { AuditModule } from '../audit/audit.module';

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
    AuthModule,
    AuditModule,
  ],

  controllers: [
    SourcesController,
  ],

  providers: [
    SourcesService,
      SourcesWriteTransactionService,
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