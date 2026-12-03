import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEconomyTables1795700000000 implements MigrationInterface {
  name = 'CreateEconomyTables1795700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "economic_activity_type" AS ENUM ('crop', 'craft', 'industry')`,
    );
    await queryRunner.query(
      `CREATE TYPE "facility_type" AS ENUM ('school', 'clinic', 'library', 'park', 'sports', 'community_center')`,
    );

    await queryRunner.query(`
      CREATE TABLE "economic_activities" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "village_id" uuid NOT NULL,
        "type" "economic_activity_type" NOT NULL,
        "name" character varying(255) NOT NULL,
        "description" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "created_by" uuid,
        CONSTRAINT "PK_economic_activities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_economic_activities_village_id"
          FOREIGN KEY ("village_id") REFERENCES "villages" ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_economic_activities_village_id" ON "economic_activities" ("village_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "facilities" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "village_id" uuid NOT NULL,
        "type" "facility_type" NOT NULL,
        "name" character varying(255) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "created_by" uuid,
        CONSTRAINT "PK_facilities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_facilities_village_id"
          FOREIGN KEY ("village_id") REFERENCES "villages" ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_facilities_village_id" ON "facilities" ("village_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_facilities_village_id"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "facilities"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_economic_activities_village_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "economic_activities"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "facility_type"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "economic_activity_type"`);
  }
}