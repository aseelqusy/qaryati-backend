import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VillagesController } from './villages.controller';
import { VillagesService } from './villages.service';
import { VillageEntity } from './entities/village.entity';

@Module({
  // This line registers the entity with TypeORM so the service can use it
  imports: [TypeOrmModule.forFeature([VillageEntity])], 
  controllers: [VillagesController],
  providers: [VillagesService],
  exports: [VillagesService],
})
export class VillagesModule {}