import type { MigrationInterface, QueryRunner } from 'typeorm';

export class LinkHistoryAndHeritageSources1795500001000
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE historical_events
      ADD CONSTRAINT fk_historical_events_source
      FOREIGN KEY (source_id) REFERENCES sources(id)
    `);

    await queryRunner.query(`
      ALTER TABLE landmarks
      ADD CONSTRAINT fk_landmarks_source
      FOREIGN KEY (source_id) REFERENCES sources(id)
    `);

    await queryRunner.query(`
      ALTER TABLE heritage_items
      ADD CONSTRAINT fk_heritage_items_source
      FOREIGN KEY (source_id) REFERENCES sources(id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE heritage_items DROP CONSTRAINT fk_heritage_items_source
    `);

    await queryRunner.query(`
      ALTER TABLE landmarks DROP CONSTRAINT fk_landmarks_source
    `);

    await queryRunner.query(`
      ALTER TABLE historical_events DROP CONSTRAINT fk_historical_events_source
    `);
  }
}