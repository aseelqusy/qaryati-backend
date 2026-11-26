import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillageEntity } from './entities/village.entity';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { VILLAGES_REPOSITORY } from './repositories/villages.repository.interface';
import { TypeOrmVillagesRepository } from './repositories/typeorm-villages.repository';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity])],
  controllers: [VillagesController],
  providers: [
    VillagesService,
    {
      provide: VILLAGES_REPOSITORY,
      useClass: TypeOrmVillagesRepository,
    },
  ],
  exports: [VillagesService],
})
export class VillagesModule {}