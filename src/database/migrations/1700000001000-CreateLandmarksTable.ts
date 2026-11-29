import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLandmarksTable1700000001000
  implements MigrationInterface
{
  name = 'CreateLandmarksTable1700000001000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE landmarks (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        village_id uuid NOT NULL REFERENCES villages(id),
        name varchar NOT NULL,
        category varchar NOT NULL,
        description text,
        location geography(Point, 4326),
        source_id uuid,
        status varchar NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'verified', 'rejected')),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        created_by uuid,
        deleted_at timestamptz
      )
    `);

    await queryRunner.query(`
      CREATE INDEX idx_landmarks_village_id ON landmarks (village_id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE landmarks');
  }
}