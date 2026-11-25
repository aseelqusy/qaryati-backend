import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

type HeritageItem = {
  id: string;
  type: 'craft' | 'food' | 'practice';
  name: string;
  description: string | null;
  sourceId: string | null;
};

@Injectable()
export class HeritageItemsRepository {
  constructor(private readonly dataSource: DataSource) {}

  findByVillage(villageId: string): Promise<HeritageItem[]> {
    return this.dataSource.query<HeritageItem[]>(
      `SELECT id, type, name, description, source_id AS "sourceId"
       FROM heritage_items
       WHERE village_id = $1 AND deleted_at IS NULL
       ORDER BY type, name, id`,
      [villageId],
    );
  }
}