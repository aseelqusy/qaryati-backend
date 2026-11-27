import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class LandmarksRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findVerifiedByVillage(villageId: string) {
    return this.dataSource.query(
      `SELECT id, name, category, description, source_id AS "sourceId",
              CASE WHEN location IS NULL THEN NULL ELSE
                jsonb_build_object(
                  'longitude', ST_X(location::geometry),
                  'latitude', ST_Y(location::geometry)
                )
              END AS location
       FROM landmarks
       WHERE village_id = $1
         AND status = 'verified'
         AND deleted_at IS NULL
       ORDER BY name, id`,
      [villageId],
    );
  }
}