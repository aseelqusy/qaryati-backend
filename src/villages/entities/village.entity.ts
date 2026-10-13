import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { VillageEntity } from './entities/village.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VillageEntity])],
  controllers: [VillagesController],
  providers: [VillagesService],
  exports: [VillagesService, TypeOrmModule],
})
export class VillagesModule {}