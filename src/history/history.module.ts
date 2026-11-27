import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../modules/audit/audit.module';
import { AuthModule } from '../modules/auth/auth.module';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HistoricalEventsRepository } from './historical-events.repository';
import {
  HistoricalEventsWriteController,
  HistoricalEventsWriteService,
} from './historical-events-write.controller';
import { HistoryController } from './history.controller';
import { HistoryService } from './history.service';
import { HistoryOverviewWriteController } from './history-overview-write.controller';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity]), AuthModule, AuditModule],
  controllers: [
  HistoryController,
  HistoricalEventsWriteController,
  HistoryOverviewWriteController,
],
  providers: [HistoryService, HistoricalEventsRepository, HistoricalEventsWriteService],
})
export class HistoryModule {}