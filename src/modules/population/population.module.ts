
import { PopulationWriteTransactionService } from './infrastructure/population-write-transaction.service';
import { AuthModule } from '../auth/auth.module';
import { AuditModule } from '../audit/audit.module';
import { PopulationWriteController } from './presentation/controllers/population-write.controller';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VillageEntity } from '../villages/entities/village.entity';

import { SourceEntity } from '../sources/entities/source.entity';

import { PopulationRecordOrmEntity } from './infrastructure/entities/population-record.orm-entity';

import { POPULATION_REPOSITORY } from './domain/ports/population.repository.port';

import { VILLAGE_LOOKUP } from './domain/ports/village-lookup.port';

import { SOURCE_LOOKUP } from './domain/ports/source-lookup.port';

import { POPULATION_GROWTH } from './domain/ports/population-growth.port';

import { TypeOrmPopulationRepository } from './infrastructure/repositories/typeorm-population.repository';

import { VillageLookupAdapter } from './infrastructure/adapters/village-lookup.adapter';

import { SourceLookupAdapter } from './infrastructure/adapters/source-lookup.adapter';

import { PopulationGrowthAdapter } from './infrastructure/adapters/population-growth.adapter';

import { CreatePopulationUseCase } from './application/use-cases/create-population.use-case';

import { UpdatePopulationUseCase } from './application/use-cases/update-population.use-case';

import { VerifyPopulationUseCase } from './application/use-cases/verify-population.use-case';

import { RejectPopulationUseCase } from './application/use-cases/reject-population.use-case';

import { DeletePopulationUseCase } from './application/use-cases/delete-population.use-case';

import { ReadPopulationUseCase } from './application/use-cases/read-population.use-case';

import { PopulationGrowthUseCase } from './application/use-cases/population-growth.use-case';

import { PopulationController } from './presentation/controllers/population.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PopulationRecordOrmEntity,
      VillageEntity,
      SourceEntity,
    ]),
      AuthModule,
  AuditModule,
  ],

  controllers: [
    PopulationController,
    PopulationWriteController,
  ],

  providers: [
    {
      provide: POPULATION_REPOSITORY,
      useClass: TypeOrmPopulationRepository,
    },
    {
      provide: VILLAGE_LOOKUP,
      useClass: VillageLookupAdapter,
    },
    {
      provide: SOURCE_LOOKUP,
      useClass: SourceLookupAdapter,
    },
    {
      provide: POPULATION_GROWTH,
      useClass: PopulationGrowthAdapter,
    },

    CreatePopulationUseCase,
    UpdatePopulationUseCase,
    VerifyPopulationUseCase,
    RejectPopulationUseCase,
    DeletePopulationUseCase,
    ReadPopulationUseCase,
    PopulationGrowthUseCase,
    PopulationWriteTransactionService,
  ],
})
export class PopulationModule {}