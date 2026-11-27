import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { GovernorateEntity } from './entities/governorate.entity';
import { MunicipalityEntity } from './entities/municipality.entity';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { VILLAGES_REPOSITORY } from './repositories/villages.repository.interface';
import { TypeOrmVillagesRepository } from './repositories/typeorm-villages.repository';
import { GovernoratesController } from './governorates.controller';
import { MunicipalitiesController } from './municipalities.controller';
import { LookupsService } from './lookups.service';
import { LOOKUPS_REPOSITORY } from './repositories/lookups.repository.interface';
import { TypeOrmLookupsRepository } from './repositories/typeorm-lookups.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VillageEntity,
      GovernorateEntity,
      MunicipalityEntity,
    ]),
  ],
  controllers: [
    VillagesController,
    GovernoratesController,
    MunicipalitiesController,
  ],
  providers: [
    VillagesService,
    {
      provide: VILLAGES_REPOSITORY,
      useClass: TypeOrmVillagesRepository,
    },
    LookupsService,
    {
      provide: LOOKUPS_REPOSITORY,
      useClass: TypeOrmLookupsRepository,
    },
  ],
  exports: [VillagesService, LookupsService],
})
export class VillagesModule {}