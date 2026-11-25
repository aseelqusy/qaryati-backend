import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HistoricalEventsRepository } from './historical-events.repository';
import { HistoryController } from './history.controller';
import { HistoryService } from './history.service';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity])],
  controllers: [HistoryController],
  providers: [HistoryService, HistoricalEventsRepository],
})
export class HistoryModule {}