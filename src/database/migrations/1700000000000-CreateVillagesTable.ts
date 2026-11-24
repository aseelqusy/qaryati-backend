import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVillagesTable1700000000000 implements MigrationInterface {
  name = 'CreateVillagesTable1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable required extensions
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "postgis"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pg_trgm"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "unaccent"`);

    // Create villages table matching the ERD in the project plan
    await queryRunner.query(`
      CREATE TABLE "villages" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "name_ar" character varying NOT NULL,
        "name_en" character varying NOT NULL,
        "normalized_name" character varying NOT NULL,
        "governorate_id" uuid,
        "municipality_id" uuid,
        "location" geography(Point, 4326),
        "elevation_m" integer,
        "area_km2" numeric(10, 2),
        "history_overview" text,
        "version" integer NOT NULL DEFAULT 1,
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_villages_id" PRIMARY KEY ("id")
      )
    `);

    // Required indexes from Section 4.3 of the project plan
    await queryRunner.query(
      `CREATE INDEX "idx_villages_location_gist" ON "villages" USING GIST ("location")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_villages_normalized_name_gin" ON "villages" USING GIN ("normalized_name" gin_trgm_ops)`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_villages_governorate_id" ON "villages" ("governorate_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_villages_governorate_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_villages_normalized_name_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_villages_location_gist"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "villages"`);
  }
}