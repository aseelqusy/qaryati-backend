
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';

import { VillageEntity } from './entities/village.entity';
import { GovernorateEntity } from './entities/governorate.entity';
import { MunicipalityEntity } from './entities/municipality.entity';
import { VillageNameEntity } from './entities/village-name.entity';
import { VillageRelationEntity } from './entities/village-relation.entity';

import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';

import { VILLAGES_REPOSITORY } from './repositories/villages.repository.interface';
import { TypeOrmVillagesRepository } from './repositories/typeorm-villages.repository';

import { GovernoratesController } from './governorates.controller';
import { MunicipalitiesController } from './municipalities.controller';

import { LookupsService } from './lookups.service';
import { LOOKUPS_REPOSITORY } from './repositories/lookups.repository.interface';
import { TypeOrmLookupsRepository } from './repositories/typeorm-lookups.repository';

import { VillageNamesController } from './village-names.controller';
import { VillageNamesService } from './village-names.service';
import { VILLAGE_NAMES_REPOSITORY } from './repositories/village-names.repository.interface';
import { TypeOrmVillageNamesRepository } from './repositories/typeorm-village-names.repository';

import { VillageRelationsController } from './village-relations.controller';
import { VillageRelationsService } from './village-relations.service';
import { VILLAGE_RELATIONS_REPOSITORY } from './repositories/village-relations.repository.interface';
import { TypeOrmVillageRelationsRepository } from './repositories/typeorm-village-relations.repository';

import { VillageMapper } from './mappers/villages.mapper';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VillageEntity,
      GovernorateEntity,
      MunicipalityEntity,
      VillageNameEntity,
      VillageRelationEntity,
    ]),
    AuthModule,
    AuditModule,
  ],

  controllers: [
    VillagesController,
    GovernoratesController,
    MunicipalitiesController,
    VillageNamesController,
    VillageRelationsController,
  ],

  providers: [
    VillagesService,
    VillageMapper,

    {
      provide: VILLAGES_REPOSITORY,
      useClass: TypeOrmVillagesRepository,
    },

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

    VillageRelationsService,
    {
      provide: VILLAGE_RELATIONS_REPOSITORY,
      useClass: TypeOrmVillageRelationsRepository,
    },
  ],

  exports: [
    VillagesService,
    LookupsService,
    VillageNamesService,
    VillageRelationsService,
  ],
})
export class VillagesModule {}
