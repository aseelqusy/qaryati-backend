
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditService } from '../../common/audit/audit-service.port';

import { AuditLogEntity } from './entities/audit-log.entity';
import { AuditRepository } from './repositories/audit.repository';
import { TypeOrmAuditRepository } from './repositories/typeorm-audit.repository';
import { DatabaseAuditService } from './services/database-audit.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLogEntity])],

  providers: [
    {
      provide: AuditRepository,
      useClass: TypeOrmAuditRepository,
    },
    {
      provide: AuditService,
      useClass: DatabaseAuditService,
    },
  ],

  exports: [AuditService],
})
export class AuditModule {}
