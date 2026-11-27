import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { DatabaseAuditService } from '../modules/audit/services/database-audit.service';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../modules/auth/guards/roles.guard';

type VillageOverview = {
  id: string;
  createdBy: string | null;
  historyOverview: string | null;
};

@Controller('api/v1/villages/:villageId/history')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HistoryOverviewWriteController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  @Patch('overview')
  @Roles('editor', 'verifier', 'admin')
  updateOverview(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body('historyOverview') value: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    if (!actor?.sub) {
      throw new UnauthorizedException('Authenticated user is required');
    }

    if (value !== null && (typeof value !== 'string' || !value.trim())) {
      throw new BadRequestException('historyOverview must be non-empty text or null');
    }

    const historyOverview = value === null ? null : value.trim();

    return this.dataSource.transaction(async (manager) => {
      const [village] = await manager.query<VillageOverview[]>(
        `SELECT id, created_by AS "createdBy",
                history_overview AS "historyOverview"
         FROM villages
         WHERE id = $1 AND deleted_at IS NULL
         FOR UPDATE`,
        [villageId],
      );

      if (!village) {
        throw new NotFoundException('Village not found');
      }

      if (actor.role === 'editor' && village.createdBy !== actor.sub) {
        throw new ForbiddenException('Editors can only update their own villages');
      }

      if (village.historyOverview !== historyOverview) {
        await manager.query(
          `UPDATE villages
           SET history_overview = $2, updated_at = now(), version = version + 1
           WHERE id = $1`,
          [villageId, historyOverview],
        );

        await this.audit.record(
          {
            userId: actor.sub,
            action: 'update',
            entity: 'villages',
            entityId: villageId,
            before: { historyOverview: village.historyOverview },
            after: { historyOverview },
            requestId: randomUUID(),
          },
          manager,
        );
      }

      return { villageId, historyOverview };
    });
  }
}