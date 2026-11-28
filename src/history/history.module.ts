import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../modules/audit/audit.module';
import { AuthModule } from '../modules/auth/auth.module';
import { SourceEntity } from '../modules/sources/entities/source.entity';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HistoricalEventEntity } from './entities/historical-event.entity';
import { HistoricalEventsController } from './historical-events.controller';
import { HistoricalEventsService } from './historical-events.service';
import { HistoryOverviewController } from './history-overview.controller';
import { HistoryController } from './history.controller';
import { HistoryService } from './history.service';
import { HISTORICAL_EVENTS_REPOSITORY } from './repositories/historical-events.repository';
import { TypeOrmHistoricalEventsRepository } from './repositories/typeorm-historical-events.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([VillageEntity, SourceEntity, HistoricalEventEntity]),
    AuthModule,
    AuditModule,
  ],
  controllers: [
    HistoryController,
    HistoryOverviewController,
    HistoricalEventsController,
  ],
  providers: [
    HistoryService,
    HistoricalEventsService,
    {
      provide: HISTORICAL_EVENTS_REPOSITORY,
      useClass: TypeOrmHistoricalEventsRepository,
    },
  ],
})
export class HistoryModule {}