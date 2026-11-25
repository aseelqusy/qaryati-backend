import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from '../villages/entities/village.entity';
import { HeritageController } from './heritage.controller';
import { HeritageService } from './heritage.service';
import { LandmarksRepository } from './landmarks.repository';
import { HeritageItemsRepository } from './heritage-items.repository';
@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity])],
  controllers: [HeritageController],
  providers: [HeritageService, LandmarksRepository, HeritageItemsRepository],
})
export class HeritageModule {}