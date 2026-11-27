import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVillageRelationsTable1700000000002 implements MigrationInterface {
  name = 'CreateVillageRelationsTable1700000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "village_relations_relation_type_enum" AS ENUM ('neighbor', 'nearby_city')
    `);

    await queryRunner.query(`
      CREATE TABLE "village_relations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "village_id" uuid NOT NULL,
        "related_village_id" uuid NOT NULL,
        "relation_type" "village_relations_relation_type_enum" NOT NULL,
        "distance_km" double precision,
        CONSTRAINT "PK_village_relations_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_village_relations_not_self" CHECK ("village_id" <> "related_village_id"),
        CONSTRAINT "UQ_village_relations_pair_type" UNIQUE ("village_id", "related_village_id", "relation_type"),
        CONSTRAINT "FK_village_relations_village_id" FOREIGN KEY ("village_id")
          REFERENCES "villages"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_village_relations_related_village_id" FOREIGN KEY ("related_village_id")
          REFERENCES "villages"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_village_relations_village_id" ON "village_relations" ("village_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_village_relations_related_village_id" ON "village_relations" ("related_village_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_village_relations_related_village_id"`);
    await queryRunner.query(`DROP INDEX "idx_village_relations_village_id"`);
    await queryRunner.query(`DROP TABLE "village_relations"`);
    await queryRunner.query(`DROP TYPE "village_relations_relation_type_enum"`);
  }
}