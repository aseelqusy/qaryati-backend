import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { GovernorateEntity } from './entities/governorate.entity';
import { MunicipalityEntity } from './entities/municipality.entity';
import { VillageNameEntity } from './entities/village-name.entity';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { GovernoratesController } from './governorates.controller';
import { MunicipalitiesController } from './municipalities.controller';
import { LookupsService } from './lookups.service';
import { LOOKUPS_REPOSITORY } from './repositories/lookups.repository.interface';
import { TypeOrmLookupsRepository } from './repositories/typeorm-lookups.repository';
import { VillageNamesController } from './village-names.controller';
import { VillageNamesService } from './village-names.service';
import { VILLAGE_NAMES_REPOSITORY } from './repositories/village-names.repository.interface';
import { TypeOrmVillageNamesRepository } from './repositories/typeorm-village-names.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VillageEntity,
      GovernorateEntity,
      MunicipalityEntity,
      VillageNameEntity,
    ]),
  ],
  controllers: [
    VillagesController,
    GovernoratesController,
    MunicipalitiesController,
    VillageNamesController,
  ],
  providers: [
    VillagesService,
    LookupsService,
    {
      provide: LOOKUPS_REPOSITORY,
      useClass: TypeOrmLookupsRepository,
    },
    VillageNamesService,
    {
      provide: VILLAGE_NAMES_REPOSITORY,
      useClass: TypeOrmVillageNamesRepository,
    },
  ],
  exports: [VillagesService, LookupsService, VillageNamesService],
})
export class VillagesModule {}