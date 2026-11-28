import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import {
  affectedRowCount,
  firstReturnedRow,
} from '../../common/utils/sql-result.util';
import type {
  CreateHistoricalEventData,
  FindHistoricalEventsOptions,
  HistoricalEventRecord,
  HistoricalEventsRepository,
  UpdateHistoricalEventData,
} from './historical-events.repository';

const eventColumns = `
  id, village_id AS "villageId", title, description,
  event_year AS "eventYear", source_id AS "sourceId",
  status, created_by AS "createdBy", version,
  created_at AS "createdAt", updated_at AS "updatedAt"
`;

const visibleToVillage = `
  deleted_at IS NULL
  AND EXISTS (
    SELECT 1 FROM villages
    WHERE villages.id = historical_events.village_id
      AND villages.deleted_at IS NULL
  )
`;

@Injectable()
export class TypeOrmHistoricalEventsRepository
  implements HistoricalEventsRepository
{
  constructor(private readonly dataSource: DataSource) {}

  findByVillage(
    villageId: string,
    options: FindHistoricalEventsOptions,
  ): Promise<HistoricalEventRecord[]> {
    const statusFilter = options.includeUnverified
      ? ''
      : "AND status = 'verified'";

    return this.dataSource.query<HistoricalEventRecord[]>(
      `SELECT ${eventColumns}
       FROM historical_events
       WHERE village_id = $1
         ${statusFilter}
         AND deleted_at IS NULL
       ORDER BY event_year ASC NULLS LAST, id ASC
       LIMIT $2 OFFSET $3`,
      [villageId, options.limit, options.offset],
    );
  }

  async findById(
    id: string,
    manager?: EntityManager,
  ): Promise<HistoricalEventRecord | null> {
    const runner = manager ?? this.dataSource;
    const result = await runner.query(
      `SELECT ${eventColumns}
       FROM historical_events
       WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );

    return firstReturnedRow<HistoricalEventRecord>(result);
  }

  async findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord | null> {
    const result = await manager.query(
      `SELECT ${eventColumns}
       FROM historical_events
       WHERE id = $1 AND ${visibleToVillage}
       FOR UPDATE`,
      [id],
    );

    return firstReturnedRow<HistoricalEventRecord>(result);
  }

  async create(
    data: CreateHistoricalEventData,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord> {
    const result = await manager.query(
      `INSERT INTO historical_events
         (village_id, title, description, event_year, source_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${eventColumns}`,
      [
        data.villageId,
        data.title,
        data.description,
        data.eventYear,
        data.sourceId,
        data.createdBy,
      ],
    );

    const event = firstReturnedRow<HistoricalEventRecord>(result);

    if (!event) {
      throw new Error('Historical event insert returned no row');
    }

    return event;
  }

  async update(
    id: string,
    data: UpdateHistoricalEventData,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord | null> {
    const result = await manager.query(
      `UPDATE historical_events
       SET title = $2, description = $3, event_year = $4,
           source_id = $5, status = $6,
           version = version + 1, updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL AND version = $7
       RETURNING ${eventColumns}`,
      [
        id,
        data.title,
        data.description,
        data.eventYear,
        data.sourceId,
        data.status,
        expectedVersion,
      ],
    );

    return firstReturnedRow<HistoricalEventRecord>(result);
  }

  async review(
    id: string,
    status: 'verified' | 'rejected',
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<HistoricalEventRecord | null> {
    const result = await manager.query(
      `UPDATE historical_events
       SET status = $2, version = version + 1, updated_at = now()
       WHERE id = $1
         AND deleted_at IS NULL
         AND version = $3
         AND status = 'pending'
       RETURNING ${eventColumns}`,
      [id, status, expectedVersion],
    );

    return firstReturnedRow<HistoricalEventRecord>(result);
  }

  async softDelete(
    id: string,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<boolean> {
    const result = await manager.query(
      `UPDATE historical_events
       SET deleted_at = now(), version = version + 1, updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL AND version = $2
       RETURNING id`,
      [id, expectedVersion],
    );

    return affectedRowCount(result) === 1;
  }
}
