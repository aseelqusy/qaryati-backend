import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../modules/audit/audit.module';
import { AuthModule } from '../modules/auth/auth.module';
import { SourceEntity } from '../modules/sources/entities/source.entity';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HeritageItemEntity } from './entities/heritage-item.entity';
import { LandmarkEntity } from './entities/landmark.entity';
import { HeritageItemsController } from './heritage-items.controller';
import { HeritageItemsService } from './heritage-items.service';
import { HeritageController } from './heritage.controller';
import { HeritageService } from './heritage.service';
import { LandmarksController } from './landmarks.controller';
import { LandmarksService } from './landmarks.service';
import { HERITAGE_ITEMS_REPOSITORY } from './repositories/heritage-items.repository';
import { LANDMARKS_REPOSITORY } from './repositories/landmarks.repository';
import { TypeOrmHeritageItemsRepository } from './repositories/typeorm-heritage-items.repository';
import { TypeOrmLandmarksRepository } from './repositories/typeorm-landmarks.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VillageEntity,
      SourceEntity,
      LandmarkEntity,
      HeritageItemEntity,
    ]),
    AuthModule,
    AuditModule,
  ],
  controllers: [
    HeritageController,
    LandmarksController,
    HeritageItemsController,
  ],
  providers: [
    HeritageService,
    LandmarksService,
    HeritageItemsService,
    {
      provide: LANDMARKS_REPOSITORY,
      useClass: TypeOrmLandmarksRepository,
    },
    {
      provide: HERITAGE_ITEMS_REPOSITORY,
      useClass: TypeOrmHeritageItemsRepository,
    },
  ],
})
export class HeritageModule {}