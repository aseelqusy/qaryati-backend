import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

import { DataSource } from 'typeorm';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

import { AuditLogEntity } from './entities/audit-log.entity';
import { AuditLogResponseDto } from './dto/audit-log-response.dto';

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('api/v1/audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('verifier', 'admin')
export class AuditController {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get audit logs',
    description:
      'Returns up to 100 recent audit logs ordered from newest to oldest. Accessible only to verifier and admin roles.',
  })
  @ApiResponse({
    status: 200,
    description: 'Audit logs retrieved successfully.',
    type: AuditLogResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid access token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Access denied. Verifier or admin role required.',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests.',
  })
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