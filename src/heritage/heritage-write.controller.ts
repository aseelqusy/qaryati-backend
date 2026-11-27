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

type Resource = 'landmarks' | 'heritage-items';
type ReviewStatus = 'verified' | 'rejected';
type LandmarkLocation = {
  longitude: number;
  latitude: number;
};

type HeritageRow = {
  id: string;
  villageId: string;
  name: string;
  description: string | null;
  sourceId: string | null;
  createdBy: string | null;
  category?: string;
  type?: string;
  status?: 'pending' | ReviewStatus;
  location?: LandmarkLocation;
};

const resources = {
  landmarks: { table: 'landmarks', kindColumn: 'category' },
  'heritage-items': { table: 'heritage_items', kindColumn: 'type' },
} as const;

function parseResource(value: string): Resource {
  if (value !== 'landmarks' && value !== 'heritage-items') {
    throw new NotFoundException('Heritage resource not found');
  }

  return value;
}

function readFields(
  resource: Resource,
  body: unknown,
  previous?: HeritageRow,
) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Expected a JSON object');
  }

  const input = body as Record<string, unknown>;
  const { kindColumn } = resources[resource];
const allowed = new Set(['name', 'description', 'sourceId', kindColumn]);
  if (resource === 'landmarks') {
    allowed.add('location');
  }
  const keys = Object.keys(input);

  if (!keys.length || keys.some((key) => !allowed.has(key))) {
    throw new BadRequestException('Provide one or more valid heritage fields');
  }

  const name = 'name' in input ? input.name : previous?.name;
  const kind = kindColumn in input ? input[kindColumn] : previous?.[kindColumn];
  const description =
    'description' in input ? input.description : previous?.description ?? null;
  const sourceId =
    'sourceId' in input ? input.sourceId : previous?.sourceId ?? null;

  if (typeof name !== 'string' || !name.trim()) {
    throw new BadRequestException('name is required');
  }

  if (typeof kind !== 'string' || !kind.trim()) {
    throw new BadRequestException(`${kindColumn} is required`);
  }

  if (
    resource === 'heritage-items' &&
    !['craft', 'food', 'practice'].includes(kind)
  ) {
    throw new BadRequestException('type must be craft, food, or practice');
  }

  if (description !== null && typeof description !== 'string') {
    throw new BadRequestException('description must be a string or null');
  }

  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if (sourceId !== null && (typeof sourceId !== 'string' || !uuid.test(sourceId))) {
    throw new BadRequestException('sourceId must be a UUID or null');
  }

    let location: LandmarkLocation | null | undefined;

  if ('location' in input) {
    if (input.location === null) {
      location = null;
    } else {
      const point = input.location;

      if (!point || typeof point !== 'object' || Array.isArray(point)) {
        throw new BadRequestException('location must be an object or null');
      }

      const { longitude, latitude } = point as Record<string, unknown>;

      if (
        typeof longitude !== 'number' ||
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180 ||
        typeof latitude !== 'number' ||
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90
      ) {
        throw new BadRequestException('Invalid longitude or latitude');
      }

      location = { longitude, latitude };
    }
  }

  return { name: name.trim(), kind: kind.trim(), description, sourceId, location };
}

@Injectable()
export class HeritageWriteService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  create(
    resource: Resource,
    villageId: string,
    body: unknown,
    actor: CurrentUserPayload,
  ) {
    const fields = readFields(resource, body);
    const { table, kindColumn } = resources[resource];

    return this.dataSource.transaction(async (manager) => {
      await this.requireVillage(manager, villageId);
      await this.checkSource(manager, fields.sourceId);

            const values: Array<string | number | null> = [
        villageId,
        fields.name,
        fields.kind,
        fields.description,
        fields.sourceId,
        actor.sub,
      ];

      const isLandmark = resource === 'landmarks';
      if (isLandmark) {
        values.push(
          fields.location?.longitude ?? null,
          fields.location?.latitude ?? null,
        );
      }

      const locationColumn = isLandmark ? ', location' : '';
      const locationValue = isLandmark
        ? ', ST_SetSRID(ST_MakePoint($7, $8), 4326)::geography'
        : '';

      const [saved] = await manager.query<HeritageRow[]>(
        `INSERT INTO ${table}
           (village_id, name, ${kindColumn}, description, source_id, created_by${locationColumn})
         VALUES ($1, $2, $3, $4, $5, $6${locationValue})
         RETURNING ${this.columns(resource)}`,
        values,
      );

      await this.record(manager, actor, table, 'create', null, saved);
      return saved;
    });
  }

  update(
    resource: Resource,
    id: string,
    body: unknown,
    actor: CurrentUserPayload,
  ) {
    const { table, kindColumn } = resources[resource];

    return this.dataSource.transaction(async (manager) => {
      const previous = await this.lockRecord(manager, resource, id);

      if (actor.role === 'editor' && previous.createdBy !== actor.sub) {
        throw new ForbiddenException('Editors can only update their own records');
      }

      const fields = readFields(resource, body, previous);
      await this.checkSource(manager, fields.sourceId);

            const values: Array<string | number | null> = [
        id,
        fields.name,
        fields.kind,
        fields.description,
        fields.sourceId,
      ];

      const resetStatus = resource === 'landmarks' ? ", status = 'pending'" : '';
      let locationUpdate = '';

      if (resource === 'landmarks' && fields.location !== undefined) {
        values.push(
          fields.location?.longitude ?? null,
          fields.location?.latitude ?? null,
        );
        locationUpdate =
          ', location = ST_SetSRID(ST_MakePoint($6, $7), 4326)::geography';
      }

      await manager.query(
        `UPDATE ${table}
         SET name = $2, ${kindColumn} = $3, description = $4,
             source_id = $5, updated_at = now()${resetStatus}${locationUpdate}
         WHERE id = $1`,
        values,
      );
      const saved = await this.lockRecord(manager, resource, id);
      await this.record(manager, actor, table, 'update', previous, saved);
      return saved;
    });
  }

  review(
    id: string,
    status: ReviewStatus,
    actor: CurrentUserPayload,
    reason?: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const previous = await this.lockRecord(manager, 'landmarks', id);

      if (previous.status !== 'pending') {
        throw new ConflictException('Only pending landmarks can be reviewed');
      }

      if (status === 'verified') {
        await this.checkSource(manager, previous.sourceId);
      }

      await manager.query(
        `UPDATE landmarks SET status = $2, updated_at = now() WHERE id = $1`,
        [id, status],
      );

      const saved = await this.lockRecord(manager, 'landmarks', id);
      await this.record(manager, actor, 'landmarks', status, previous, saved, reason);
      return saved;
    });
  }

    private columns(resource: Resource): string {
    const { kindColumn } = resources[resource];
    const landmarkColumns = resource === 'landmarks'
      ? `, status, CASE WHEN location IS NULL THEN NULL ELSE
           jsonb_build_object(
             'longitude', ST_X(location::geometry),
             'latitude', ST_Y(location::geometry)
           ) END AS location`
      : '';

    return `id, village_id AS "villageId", name, ${kindColumn}, description,
            source_id AS "sourceId", created_by AS "createdBy"${landmarkColumns}`;
  }

  private async lockRecord(
    manager: EntityManager,
    resource: Resource,
    id: string,
  ): Promise<HeritageRow> {
    const { table } = resources[resource];
    const [row] = await manager.query<HeritageRow[]>(
      `SELECT ${this.columns(resource)}
       FROM ${table}
       WHERE id = $1 AND deleted_at IS NULL
       FOR UPDATE`,
      [id],
    );

    if (!row) {
      throw new NotFoundException('Heritage record not found');
    }

    await this.requireVillage(manager, row.villageId);
    return row;
  }

  private async requireVillage(manager: EntityManager, villageId: string) {
    const rows = await manager.query<{ id: string }[]>(
      'SELECT id FROM villages WHERE id = $1 AND deleted_at IS NULL FOR SHARE',
      [villageId],
    );

    if (!rows.length) {
      throw new NotFoundException('Village not found');
    }
  }

  private async checkSource(manager: EntityManager, sourceId: string | null) {
    if (sourceId === null) return;

    const rows = await manager.query<{ id: string }[]>(
      'SELECT id FROM sources WHERE id = $1 AND deleted_at IS NULL FOR SHARE',
      [sourceId],
    );

    if (!rows.length) {
      throw new BadRequestException('sourceId must reference an active source');
    }
  }

  private record(
    manager: EntityManager,
    actor: CurrentUserPayload,
    entity: string,
    action: string,
    before: HeritageRow | null,
    after: HeritageRow,
    reason?: string,
  ) {
    return this.audit.record(
      {
        userId: actor.sub,
        action,
        entity,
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
export class HeritageWriteController {
  constructor(private readonly heritage: HeritageWriteService) {}

  @Post('villages/:villageId/landmarks')
  @PostHeritageRoles()
  createLandmark(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() body: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.heritage.create('landmarks', villageId, body, this.requireActor(actor));
  }

  @Post('villages/:villageId/heritage-items')
  @PostHeritageRoles()
  createHeritageItem(
    @Param('villageId', ParseUUIDPipe) villageId: string,
    @Body() body: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.heritage.create('heritage-items', villageId, body, this.requireActor(actor));
  }

    @Patch('landmarks/:id')
  @Roles('editor', 'verifier', 'admin')
  updateLandmark(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.heritage.update('landmarks', id, body, this.requireActor(actor));
  }

  @Patch('heritage-items/:id')
  @Roles('editor', 'verifier', 'admin')
  updateHeritageItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.heritage.update('heritage-items', id, body, this.requireActor(actor));
  }

  @Post('landmarks/:id/verify')
  @Roles('verifier', 'admin')
  verify(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    return this.heritage.review(id, 'verified', this.requireActor(actor));
  }

  @Post('landmarks/:id/reject')
  @Roles('verifier', 'admin')
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: unknown,
    @CurrentUser() actor?: CurrentUserPayload,
  ) {
    if (typeof reason !== 'string' || !reason.trim()) {
      throw new BadRequestException('Rejection reason is required');
    }

    return this.heritage.review(id, 'rejected', this.requireActor(actor), reason.trim());
  }

  private requireActor(actor?: CurrentUserPayload): CurrentUserPayload {
    if (!actor?.sub) throw new UnauthorizedException('Authenticated user is required');
    return actor;
  }
}

function PostHeritageRoles() {
  return Roles('editor', 'verifier', 'admin');
}