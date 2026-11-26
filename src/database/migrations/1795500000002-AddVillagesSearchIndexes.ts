import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVillagesSearchIndexes1795500000002 implements MigrationInterface {
  name = 'AddVillagesSearchIndexes1795500000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pg_trgm"`);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_villages_normalized_name_trgm"
      ON "villages" USING GIN ("normalized_name" gin_trgm_ops)
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_villages_location_gist"
      ON "villages" USING GIST ("location")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_villages_normalized_name_trgm"`,
    );
  }
}