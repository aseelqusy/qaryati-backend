import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Optimistic locking for the History and Heritage tables: every update and
 * soft delete compares the row version and returns 409 on a stale token.
 */
export class AddVersionToHistoryAndHeritage1795700000000
  implements MigrationInterface
{
  name = 'AddVersionToHistoryAndHeritage1795700000000';

  private readonly tables = [
    'historical_events',
    'landmarks',
    'heritage_items',
  ];

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of this.tables) {
      await queryRunner.query(
        `ALTER TABLE ${table}
         ADD COLUMN version integer NOT NULL DEFAULT 1`,
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of this.tables) {
      await queryRunner.query(
        `ALTER TABLE ${table} DROP COLUMN version`,
      );
    }
  }
}
