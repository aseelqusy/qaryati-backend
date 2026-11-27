import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { GovernorateEntity } from './entities/governorate.entity';
import { MunicipalityEntity } from './entities/municipality.entity';
import { VillageRelationEntity } from './entities/village-relation.entity';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { GovernoratesController } from './governorates.controller';
import { MunicipalitiesController } from './municipalities.controller';
import { LookupsService } from './lookups.service';
import { LOOKUPS_REPOSITORY } from './repositories/lookups.repository.interface';
import { TypeOrmLookupsRepository } from './repositories/typeorm-lookups.repository';
import { VillageRelationsController } from './village-relations.controller';
import { VillageRelationsService } from './village-relations.service';
import { VILLAGE_RELATIONS_REPOSITORY } from './repositories/village-relations.repository.interface';
import { TypeOrmVillageRelationsRepository } from './repositories/typeorm-village-relations.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VillageEntity,
      GovernorateEntity,
      MunicipalityEntity,
      VillageRelationEntity,
    ]),
  ],
  controllers: [
    VillagesController,
    GovernoratesController,
    MunicipalitiesController,
    VillageRelationsController,
  ],
  providers: [
    VillagesService,
    LookupsService,
    {
      provide: LOOKUPS_REPOSITORY,
      useClass: TypeOrmLookupsRepository,
    },
    VillageRelationsService,
    {
      provide: VILLAGE_RELATIONS_REPOSITORY,
      useClass: TypeOrmVillageRelationsRepository,
    },
  ],
  exports: [VillagesService, LookupsService, VillageRelationsService],
})
export class VillagesModule {}