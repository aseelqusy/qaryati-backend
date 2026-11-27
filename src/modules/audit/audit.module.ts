
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';

import { AuditService } from '../../common/audit/audit-service.port';

import { AuditController } from './audit.controller';
import { AuditLogEntity } from './entities/audit-log.entity';
import { AuditRepository } from './repositories/audit.repository';
import { TypeOrmAuditRepository } from './repositories/typeorm-audit.repository';
import { DatabaseAuditService } from './services/database-audit.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([AuditLogEntity]),
    AuthModule,
  ],

  controllers: [AuditController],

  providers: [
    {
      provide: AuditRepository,
      useClass: TypeOrmAuditRepository,
    },
    DatabaseAuditService,
    {
      provide: AuditService,
      useExisting: DatabaseAuditService,
    },
  ],

  exports: [
    AuditService,
    DatabaseAuditService,
  ],
})
export class AuditModule {}
