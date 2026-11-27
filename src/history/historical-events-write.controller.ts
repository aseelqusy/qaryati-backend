import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { DatabaseAuditService } from '../modules/audit/services/database-audit.service';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../modules/auth/guards/roles.guard';

type EventFields = {
  title: string;
  description: string | null;
  eventYear: number | null;
  sourceId: string;
};

type EventRow = EventFields & {
  id: string;
  villageId: string;
  status: 'pending' | 'verified' | 'rejected';
  createdBy: string | null;
};

const eventColumns = `
  id, village_id AS "villageId", title, description,
  event_year AS "eventYear", source_id AS "sourceId",
  status, created_by AS "createdBy"
`;

function parseEventFields(body: unknown, previous?: EventRow): EventFields {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Expected a JSON object');
  }

  const input = body as Record<string, unknown>;
  const allowed = new Set(['title', 'description', 'eventYear', 'sourceId']);
  const keys = Object.keys(input);

  if (keys.length === 0 || keys.some((key) => !allowed.has(key))) {
    throw new BadRequestException('Provide one or more valid event fields');
  }

  const title = 'title' in input ? input.title : previous?.title;
  const description =
    'description' in input ? input.description : previous?.description ?? null;
  const eventYear =
    'eventYear' in input ? input.eventYear : previous?.eventYear ?? null;
  const sourceId = 'sourceId' in input ? input.sourceId : previous?.sourceId;

  if (typeof title !== 'string' || !title.trim()) {
    throw new BadRequestException('title is required');
  }

  if (description !== null && typeof description !== 'string') {
    throw new BadRequestException('description must be a string or null');
  }

  if (
    eventYear !== null &&
    (typeof eventYear !== 'number' ||
      !Number.isInteger(eventYear) ||
      eventYear < -2147483648 ||
      eventYear > 2147483647)
  ) {
    throw new BadRequestException('eventYear must be an integer or null');
  }

  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if (typeof sourceId !== 'string' || !uuid.test(sourceId)) {
    throw new BadRequestException('sourceId must be a UUID');
  }

  return { title: title.trim(), description, eventYear, sourceId };
}

@Injectable()
export class HistoricalEventsWriteService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  create(villageId: string, body: unknown, actor: CurrentUserPayload) {
    const fields = parseEventFields(body);

    return this.dataSource.transaction(async (manager) => {
      const villages = await manager.query<{ id: string }[]>(
        'SELECT id FROM villages WHERE id = $1 AND deleted_at IS NULL FOR SHARE',
        [villageId],
      );

      if (!villages.length) {
        throw new NotFoundException('Village not found');
      }

      await this.requireSource(manager, fields.sourceId);

      const [event] = await manager.query<EventRow[]>(
        `INSERT INTO historical_events
           (village_id, title, description, event_year, source_id, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${eventColumns}`,
        [
          villageId,
          fields.title,
          fields.description,
          fields.eventYear,
          fields.sourceId,
          actor.sub,
        ],
      );

      await this.record(manager, actor, 'create', null, event);
      return event;
    });
  }

  update(id: string, body: unknown, actor: CurrentUserPayload) {
    return this.dataSource.transaction(async (manager) => {
      const previous = await this.lockEvent(manager, id);

      if (actor.role === 'editor' && previous.createdBy !== actor.sub) {
        throw new ForbiddenException('Editors can only update their own events');
      }

      const fields = parseEventFields(body, previous);
      await this.requireSource(manager, fields.sourceId);

      const status = 'pending';
      await manager.query(
        `UPDATE historical_events
         SET title = $2, description = $3, event_year = $4,
             source_id = $5, status = $6, updated_at = now()
         WHERE id = $1`,
        [id, fields.title, fields.description, fields.eventYear, fields.sourceId, status],
      );

      const event: EventRow = { ...previous, ...fields, status };
      await this.record(manager, actor, 'update', previous, event);
      return event;
    });
  }

  review(
    id: string,
    status: 'verified' | 'rejected',
    actor: CurrentUserPayload,
    reason?: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const previous = await this.lockEvent(manager, id);

      if (previous.status !== 'pending') {
        throw new ConflictException('Only pending events can be reviewed');
      }

      if (status === 'verified') {
        await this.requireSource(manager, previous.sourceId);
      }

      await manager.query(
        `UPDATE historical_events SET status = $2, updated_at = now()
         WHERE id = $1`,
        [id, status],
      );

      const event: EventRow = { ...previous, status };
      await this.record(manager, actor, status, previous, event, reason);
      return event;
    });
  }

  private async lockEvent(manager: EntityManager, id: string): Promise<EventRow> {
    const [event] = await manager.query<EventRow[]>(
      `SELECT ${eventColumns}
       FROM historical_events
       WHERE id = $1 AND deleted_at IS NULL
         AND EXISTS (
           SELECT 1 FROM villages
           WHERE villages.id = historical_events.village_id
             AND villages.deleted_at IS NULL
         )
       FOR UPDATE`,
      [id],
    );

    if (!event) {
      throw new NotFoundException('Historical event not found');
    }

    return event;
  }

  private async requireSource(manager: EntityManager, sourceId: string) {
    const sources = await manager.query<{ id: string }[]>(
      'SELECT id FROM sources WHERE id = $1 AND deleted_at IS NULL FOR SHARE',
      [sourceId],
    );

    if (!sources.length) {
      throw new BadRequestException('sourceId must reference an active source');
    }
  }

  private record(
    manager: EntityManager,
    actor: CurrentUserPayload,
    action: string,
    before: EventRow | null,
    after: EventRow,
    reason?: string,
  ) {
    return this.audit.record(
      {
        userId: actor.sub,
        action,
        entity: 'historical_events',
        entityId: after.id,
        before,
        after: reason ? { ...after, rejectionReason: reason } : after,
        requestId: randomUUID(),
      },
      manager,
    );
  }
}

@Controller('api/v1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HistoricalEventsWriteController {
  constructor(private readonly events: HistoricalEventsWriteService) {}

  @Post('villages/:villageId/historical-events')
  @Roles('editor', 'verifier', 'admin')
  create(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() body: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.create(villageId, body, this.requireActor(actor));
  }

  @Patch('historical-events/:id')
  @Roles('editor', 'verifier', 'admin')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.update(id, body, this.requireActor(actor));
  }

  @Post('historical-events/:id/verify')
  @Roles('verifier', 'admin')
  verify(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.events.review(id, 'verified', this.requireActor(actor));
  }

  @Post('historical-events/:id/reject')
  @Roles('verifier', 'admin')
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    if (typeof reason !== 'string' || !reason.trim()) {
      throw new BadRequestException('Rejection reason is required');
    }

    return this.events.review(id, 'rejected', this.requireActor(actor), reason.trim());
  }

  private requireActor(actor?: CurrentUserPayload): CurrentUserPayload {
    if (!actor?.sub) {
      throw new UnauthorizedException('Authenticated user is required');
    }

    return actor;
  }
}