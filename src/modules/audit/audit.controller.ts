
import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

import { AuditLogEntity } from './entities/audit-log.entity';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('verifier', 'admin')
export class AuditController {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  @Get()
  async findAll(): Promise<AuditLogEntity[]> {
    return this.dataSource
      .getRepository(AuditLogEntity)
      .find({
        order: {
          createdAt: 'DESC',
        },
        take: 100,
      });
  }
}

