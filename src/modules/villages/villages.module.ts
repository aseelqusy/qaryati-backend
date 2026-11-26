import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { VillageNameEntity } from './entities/village-name.entity';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { VillageNamesController } from './village-names.controller';
import { VillageNamesService } from './village-names.service';
import { VILLAGE_NAMES_REPOSITORY } from './repositories/village-names.repository.interface';
import { TypeOrmVillageNamesRepository } from './repositories/typeorm-village-names.repository';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity, VillageNameEntity])],
  controllers: [VillagesController, VillageNamesController],
  providers: [
    VillagesService,
    VillageNamesService,
    {
      provide: VILLAGE_NAMES_REPOSITORY,
      useClass: TypeOrmVillageNamesRepository,
    },
  ],
  exports: [VillagesService, VillageNamesService],
})
export class VillagesModule {}