import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHistoryOverviewSource1795800000000
  implements MigrationInterface
{
  name = 'AddHistoryOverviewSource1795800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE villages
       ADD COLUMN history_overview_source_id uuid NULL
       REFERENCES sources(id) ON DELETE SET NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE villages DROP COLUMN history_overview_source_id`,
    );
  }
}