import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateHistoricalEventsTable1700000003000
  implements MigrationInterface
{
  name = 'CreateHistoricalEventsTable1700000003000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE historical_events (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        village_id uuid NOT NULL REFERENCES villages(id),
        title varchar NOT NULL,
        description text,
        event_year integer,
        source_id uuid NOT NULL,
        status varchar NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'verified', 'rejected')),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        created_by uuid,
        deleted_at timestamptz
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_historical_events_village_year
      ON historical_events (village_id, event_year)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE historical_events');
  }
}