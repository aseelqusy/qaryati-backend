import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { firstReturnedRow } from '../../../common/utils/sql-result.util';
import { LandmarkEntity } from '../entities/landmark.entity';
import type {
  FindLandmarksOptions,
  LandmarkRecord,
  LandmarksRepository,
  LandmarkWriteData,
} from './landmarks.repository';

const landmarkColumns = `
  id, village_id AS "villageId", name, category, description,
  source_id AS "sourceId", status, created_by AS "createdBy", version,
  created_at AS "createdAt", updated_at AS "updatedAt",
  CASE WHEN location IS NULL THEN NULL ELSE
    jsonb_build_object(
      'longitude', ST_X(location::geometry),
      'latitude', ST_Y(location::geometry)
    )
  END AS location
`;

const pointSql = (longitude: number, latitude: number) => `ST_SetSRID(
  ST_MakePoint($${longitude}::double precision, $${latitude}::double precision),
  4326
)::geography`;

@Injectable()
export class TypeOrmLandmarksRepository implements LandmarksRepository {
  constructor(private readonly dataSource: DataSource) {}

  findByVillage(
    villageId: string,
    options: FindLandmarksOptions,
  ): Promise<LandmarkRecord[]> {
    const statusFilter = options.includeUnverified
      ? ''
      : "AND status = 'verified'";

    return this.dataSource.query<LandmarkRecord[]>(
      `SELECT ${landmarkColumns}
       FROM landmarks
       WHERE village_id = $1
         ${statusFilter}
         AND deleted_at IS NULL
       ORDER BY name ASC, id ASC
       LIMIT $2 OFFSET $3`,
      [villageId, options.limit, options.offset],
    );
  }

  async findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<LandmarkRecord | null> {
    const result = await manager.query(
      `SELECT ${landmarkColumns}
       FROM landmarks
       WHERE id = $1
         AND deleted_at IS NULL
         AND EXISTS (
           SELECT 1 FROM villages
           WHERE villages.id = landmarks.village_id
             AND villages.deleted_at IS NULL
         )
       FOR UPDATE`,
      [id],
    );

    return firstReturnedRow<LandmarkRecord>(result);
  }

  async create(
    villageId: string,
    data: LandmarkWriteData,
    createdBy: string,
    manager: EntityManager,
  ): Promise<LandmarkRecord> {
    const result = await manager.query(
      `INSERT INTO landmarks
         (village_id, name, category, description, source_id, created_by, location)
       VALUES ($1, $2, $3, $4, $5, $6, ${pointSql(7, 8)})
       RETURNING ${landmarkColumns}`,
      [
        villageId,
        data.name,
        data.category,
        data.description,
        data.sourceId,
        createdBy,
        data.location?.longitude ?? null,
        data.location?.latitude ?? null,
      ],
    );

    const landmark = firstReturnedRow<LandmarkRecord>(result);

    if (!landmark) {
      throw new Error('Landmark insert returned no row');
    }

    return landmark;
  }

  async update(
    id: string,
    data: LandmarkWriteData,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<LandmarkRecord | null> {
    const result = await manager.query(
      `UPDATE landmarks
       SET name = $2, category = $3, description = $4, source_id = $5,
           location = ${pointSql(6, 7)},
           status = 'pending', version = version + 1, updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL AND version = $8
       RETURNING ${landmarkColumns}`,
      [
        id,
        data.name,
        data.category,
        data.description,
        data.sourceId,
        data.location?.longitude ?? null,
        data.location?.latitude ?? null,
        expectedVersion,
      ],
    );

    return firstReturnedRow<LandmarkRecord>(result);
  }

  async review(
    id: string,
    status: 'verified' | 'rejected',
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<LandmarkRecord | null> {
    const result = await manager.query(
      `UPDATE landmarks
       SET status = $2, version = version + 1, updated_at = now()
       WHERE id = $1
         AND deleted_at IS NULL
         AND version = $3
         AND status = 'pending'
       RETURNING ${landmarkColumns}`,
      [id, status, expectedVersion],
    );

    return firstReturnedRow<LandmarkRecord>(result);
  }

  async softDelete(
    id: string,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<boolean> {
    const result = await manager
      .getRepository(LandmarkEntity)
      .createQueryBuilder()
      .update(LandmarkEntity)
      .set({
        deletedAt: () => 'now()',
        updatedAt: () => 'now()',
        version: () => '"version" + 1',
      })
      .where('id = :id', { id })
      .andWhere('version = :expectedVersion', { expectedVersion })
      .andWhere('deleted_at IS NULL')
      .execute();

    return (result.affected ?? 0) === 1;
  }
}
