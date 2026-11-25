import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

type HistoricalEvent = {
  id: string;
  title: string;
  description: string | null;
  eventYear: number | null;
  sourceId: string;
};

@Injectable()
export class HistoricalEventsRepository {
  constructor(private readonly dataSource: DataSource) {}

  findVerifiedByVillage(villageId: string): Promise<HistoricalEvent[]> {
    return this.dataSource.query<HistoricalEvent[]>(
      `SELECT id, title, description,
              event_year AS "eventYear", source_id AS "sourceId"
       FROM historical_events
       WHERE village_id = $1
         AND status = 'verified'
         AND deleted_at IS NULL
       ORDER BY event_year ASC NULLS LAST, id ASC`,
      [villageId],
    );
  }
}