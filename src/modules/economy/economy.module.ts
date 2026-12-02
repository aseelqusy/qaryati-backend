
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { AuditModule } from '../audit/audit.module';

import { EconomicActivityEntity } from './entities/economic-activity.entity';
import { FacilityEntity } from './entities/facility.entity';
import { VillageEntity } from '../villages/entities/village.entity';

import { EconomicActivitiesController } from './economic-activities.controller';
import { FacilitiesController } from './facilities.controller';

import { EconomicActivitiesService } from './economic-activities.service';
import { EconomicActivitiesWriteTransactionService } from './economic-activities-write-transaction.service';
import { FacilitiesService } from './facilities.service';
import { FacilitiesWriteTransactionService } from './facilities-write-transaction.service';

import { EconomyMapper } from './mappers/economy.mapper';

import { ECONOMIC_ACTIVITIES_REPOSITORY } from './repositories/economic-activities.repository.interface';
import { TypeOrmEconomicActivitiesRepository } from './repositories/typeorm-economic-activities.repository';

import { FACILITIES_REPOSITORY } from './repositories/facilities.repository.interface';
import { TypeOrmFacilitiesRepository } from './repositories/typeorm-facilities.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EconomicActivityEntity,
      FacilityEntity,
      VillageEntity,
    ]),
    AuthModule,
    AuditModule,
  ],

  controllers: [
    EconomicActivitiesController,
    FacilitiesController,
  ],

  providers: [
    EconomicActivitiesService,
    EconomicActivitiesWriteTransactionService,
    FacilitiesService,
    FacilitiesWriteTransactionService,
    EconomyMapper,

    {
      provide: ECONOMIC_ACTIVITIES_REPOSITORY,
      useClass: TypeOrmEconomicActivitiesRepository,
    },

    {
      provide: FACILITIES_REPOSITORY,
      useClass: TypeOrmFacilitiesRepository,
    },
  ],
})
export class EconomyModule {}
