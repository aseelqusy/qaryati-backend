import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { firstReturnedRow } from '../../../common/utils/sql-result.util';
import { HeritageItemEntity } from '../entities/heritage-item.entity';
import type {
  FindHeritageItemsOptions,
  HeritageItemRecord,
  HeritageItemsRepository,
  HeritageItemWriteData,
} from './heritage-items.repository';

const itemColumns = `
  id, village_id AS "villageId", type, name, description,
  source_id AS "sourceId", created_by AS "createdBy", version,
  created_at AS "createdAt", updated_at AS "updatedAt"
`;

@Injectable()
export class TypeOrmHeritageItemsRepository implements HeritageItemsRepository {
  constructor(private readonly dataSource: DataSource) {}

  findByVillage(
    villageId: string,
    options: FindHeritageItemsOptions,
  ): Promise<HeritageItemRecord[]> {
    return this.dataSource.query<HeritageItemRecord[]>(
      `SELECT ${itemColumns}
       FROM heritage_items
       WHERE village_id = $1 AND deleted_at IS NULL
       ORDER BY type ASC, name ASC, id ASC
       LIMIT $2 OFFSET $3`,
      [villageId, options.limit, options.offset],
    );
  }

  async findByIdForUpdate(
    id: string,
    manager: EntityManager,
  ): Promise<HeritageItemRecord | null> {
    const result = await manager.query(
      `SELECT ${itemColumns}
       FROM heritage_items
       WHERE id = $1
         AND deleted_at IS NULL
         AND EXISTS (
           SELECT 1 FROM villages
           WHERE villages.id = heritage_items.village_id
             AND villages.deleted_at IS NULL
         )
       FOR UPDATE`,
      [id],
    );

    return firstReturnedRow<HeritageItemRecord>(result);
  }

  async create(
    villageId: string,
    data: HeritageItemWriteData,
    createdBy: string,
    manager: EntityManager,
  ): Promise<HeritageItemRecord> {
    const result = await manager.query(
      `INSERT INTO heritage_items
         (village_id, type, name, description, source_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${itemColumns}`,
      [
        villageId,
        data.type,
        data.name,
        data.description,
        data.sourceId,
        createdBy,
      ],
    );

    const item = firstReturnedRow<HeritageItemRecord>(result);

    if (!item) {
      throw new Error('Heritage item insert returned no row');
    }

    return item;
  }

  async update(
    id: string,
    data: HeritageItemWriteData,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<HeritageItemRecord | null> {
    const result = await manager.query(
      `UPDATE heritage_items
       SET type = $2, name = $3, description = $4, source_id = $5,
           version = version + 1, updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL AND version = $6
       RETURNING ${itemColumns}`,
      [id, data.type, data.name, data.description, data.sourceId, expectedVersion],
    );

    return firstReturnedRow<HeritageItemRecord>(result);
  }

  async softDelete(
    id: string,
    expectedVersion: number,
    manager: EntityManager,
  ): Promise<boolean> {
    const result = await manager
      .getRepository(HeritageItemEntity)
      .createQueryBuilder()
      .update(HeritageItemEntity)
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
