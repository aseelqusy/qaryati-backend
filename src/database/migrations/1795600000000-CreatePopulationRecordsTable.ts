import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePopulationRecordsTable1795600000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "population_records" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "village_id" uuid NOT NULL,
        "value" integer NOT NULL,
        "reference_year" integer NOT NULL,
        "source_id" uuid NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'pending',
        "rejection_reason" text,
        "version" integer NOT NULL DEFAULT 1,
        "verified_by" uuid,

        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "created_by" uuid,

        CONSTRAINT "PK_population_records_id"
          PRIMARY KEY ("id"),

        CONSTRAINT "FK_population_village"
          FOREIGN KEY ("village_id")
          REFERENCES "villages"("id")
          ON DELETE RESTRICT,

        CONSTRAINT "FK_population_source"
          FOREIGN KEY ("source_id")
          REFERENCES "sources"("id")
          ON DELETE RESTRICT,

        CONSTRAINT "CHK_population_value"
          CHECK ("value" > 0),

        CONSTRAINT "CHK_population_reference_year"
          CHECK ("reference_year" >= 1800),

        CONSTRAINT "CHK_population_status"
          CHECK ("status" IN ('pending', 'verified', 'rejected')),

        CONSTRAINT "CHK_population_rejection_reason"
          CHECK (
            "status" <> 'rejected' OR
            (
              "rejection_reason" IS NOT NULL
              AND length(btrim("rejection_reason")) > 0
            )
          )
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_population_village_year"
      ON "population_records" ("village_id", "reference_year")
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_population_village_year_source"
      ON "population_records" (
        "village_id",
        "reference_year",
        "source_id"
      )
      WHERE "deleted_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE "population_records"
    `);
  }
}