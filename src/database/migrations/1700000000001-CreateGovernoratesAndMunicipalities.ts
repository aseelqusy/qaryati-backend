import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateGovernoratesAndMunicipalities1700000000001 implements MigrationInterface {
  name = 'CreateGovernoratesAndMunicipalities1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "governorates" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "name_ar" character varying NOT NULL,
        "name_en" character varying NOT NULL,
        CONSTRAINT "PK_governorates_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_governorates_name_ar" UNIQUE ("name_ar"),
        CONSTRAINT "UQ_governorates_name_en" UNIQUE ("name_en")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "municipalities" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "governorate_id" uuid NOT NULL,
        "name_ar" character varying NOT NULL,
        "name_en" character varying NOT NULL,
        CONSTRAINT "PK_municipalities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_municipalities_governorate_id" FOREIGN KEY ("governorate_id")
          REFERENCES "governorates"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_municipalities_governorate_id" ON "municipalities" ("governorate_id")
    `);

    await queryRunner.query(`
      ALTER TABLE "villages"
      ADD CONSTRAINT "FK_villages_governorate_id" FOREIGN KEY ("governorate_id")
        REFERENCES "governorates"("id") ON DELETE SET NULL,
      ADD CONSTRAINT "FK_villages_municipality_id" FOREIGN KEY ("municipality_id")
        REFERENCES "municipalities"("id") ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "villages"
      DROP CONSTRAINT "FK_villages_municipality_id",
      DROP CONSTRAINT "FK_villages_governorate_id"
    `);
    await queryRunner.query(`DROP INDEX "idx_municipalities_governorate_id"`);
    await queryRunner.query(`DROP TABLE "municipalities"`);
    await queryRunner.query(`DROP TABLE "governorates"`);
  }
}