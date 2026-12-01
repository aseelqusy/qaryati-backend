import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateHeritageItemsTable1700000002000
  implements MigrationInterface
{
  name = 'CreateHeritageItemsTable1700000002000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE heritage_items (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        village_id uuid NOT NULL REFERENCES villages(id),
        type varchar NOT NULL CHECK (type IN ('craft', 'food', 'practice')),
        name varchar NOT NULL,
        description text,
        source_id uuid,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        created_by uuid,
        deleted_at timestamptz
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_heritage_items_village_id
      ON heritage_items (village_id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE heritage_items');
  }
}