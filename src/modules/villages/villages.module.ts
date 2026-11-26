import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { VillageRelationEntity } from './entities/village-relation.entity';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { VillageRelationsController } from './village-relations.controller';
import { VillageRelationsService } from './village-relations.service';
import { VILLAGE_RELATIONS_REPOSITORY } from './repositories/village-relations.repository.interface';
import { TypeOrmVillageRelationsRepository } from './repositories/typeorm-village-relations.repository';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity, VillageRelationEntity])],
  controllers: [VillagesController, VillageRelationsController],
  providers: [
    VillagesService,
    VillageRelationsService,
    {
      provide: VILLAGE_RELATIONS_REPOSITORY,
      useClass: TypeOrmVillageRelationsRepository,
    },
  ],
  exports: [VillagesService, VillageRelationsService],
})
export class VillagesModule {}