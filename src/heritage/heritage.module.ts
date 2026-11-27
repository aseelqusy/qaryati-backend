import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../modules/audit/audit.module';
import { AuthModule } from '../modules/auth/auth.module';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HeritageItemsRepository } from './heritage-items.repository';
import { HeritageController } from './heritage.controller';
import { HeritageService } from './heritage.service';
import {
  HeritageWriteController,
  HeritageWriteService,
} from './heritage-write.controller';
import { LandmarksRepository } from './landmarks.repository';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity]), AuthModule, AuditModule],
  controllers: [HeritageController, HeritageWriteController],
  providers: [
    HeritageService,
    HeritageWriteService,
    LandmarksRepository,
    HeritageItemsRepository,
  ],
})
export class HeritageModule {}