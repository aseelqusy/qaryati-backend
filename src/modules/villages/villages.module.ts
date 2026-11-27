import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { GovernorateEntity } from './entities/governorate.entity';
import { MunicipalityEntity } from './entities/municipality.entity';
<<<<<<< HEAD
=======
import { VillageNameEntity } from './entities/village-name.entity';
import { VillageRelationEntity } from './entities/village-relation.entity';
>>>>>>> main
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { GovernoratesController } from './governorates.controller';
import { MunicipalitiesController } from './municipalities.controller';
import { LookupsService } from './lookups.service';
import { LOOKUPS_REPOSITORY } from './repositories/lookups.repository.interface';
import { TypeOrmLookupsRepository } from './repositories/typeorm-lookups.repository';
<<<<<<< HEAD
=======
import { VillageNamesController } from './village-names.controller';
import { VillageNamesService } from './village-names.service';
import { VILLAGE_NAMES_REPOSITORY } from './repositories/village-names.repository.interface';
import { TypeOrmVillageNamesRepository } from './repositories/typeorm-village-names.repository';
import { VillageRelationsController } from './village-relations.controller';
import { VillageRelationsService } from './village-relations.service';
import { VILLAGE_RELATIONS_REPOSITORY } from './repositories/village-relations.repository.interface';
import { TypeOrmVillageRelationsRepository } from './repositories/typeorm-village-relations.repository';
>>>>>>> main

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VillageEntity,
      GovernorateEntity,
      MunicipalityEntity,
<<<<<<< HEAD
=======
      VillageNameEntity,
      VillageRelationEntity,
>>>>>>> main
    ]),
  ],
  controllers: [
    VillagesController,
    GovernoratesController,
    MunicipalitiesController,
<<<<<<< HEAD
=======
    VillageNamesController,
    VillageRelationsController,
>>>>>>> main
  ],
  providers: [
    VillagesService,
    LookupsService,
    {
      provide: LOOKUPS_REPOSITORY,
      useClass: TypeOrmLookupsRepository,
    },
<<<<<<< HEAD
  ],
  exports: [VillagesService, LookupsService],
=======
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
>>>>>>> main
})
export class VillagesModule {}