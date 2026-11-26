import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVillageNamesTable1795500000001 implements MigrationInterface {
  name = 'CreateVillageNamesTable1795500000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "village_names_name_type_enum" AS ENUM (
        'alternative',
        'transliteration',
        'former',
        'historical'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "village_names" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "village_id" uuid NOT NULL,
        "name" varchar(255) NOT NULL,
        "name_type" "village_names_name_type_enum" NOT NULL,
        "language" varchar(10),
        "notes" text,
        "source_id" uuid,
        CONSTRAINT "PK_village_names_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_village_names_village_name_type" UNIQUE ("village_id", "name", "name_type"),
        CONSTRAINT "FK_village_names_village_id" FOREIGN KEY ("village_id")
          REFERENCES "villages"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_village_names_source_id" FOREIGN KEY ("source_id")
          REFERENCES "sources"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_village_names_village_id" ON "village_names" ("village_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_village_names_source_id" ON "village_names" ("source_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_village_names_source_id"`);
    await queryRunner.query(`DROP INDEX "idx_village_names_village_id"`);
    await queryRunner.query(`DROP TABLE "village_names"`);
    await queryRunner.query(`DROP TYPE "village_names_name_type_enum"`);
  }
}