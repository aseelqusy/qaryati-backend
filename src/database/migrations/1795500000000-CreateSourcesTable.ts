
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSourcesTable1795500000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "sources" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" varchar(255) NOT NULL,
        "author" varchar(255),
        "publisher" varchar(255),
        "year" integer,
        "url" text,
        "source_type" varchar(50) NOT NULL,
        "reliability" integer NOT NULL,

        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "created_by" uuid,

        CONSTRAINT "PK_sources_id"
          PRIMARY KEY ("id"),

        CONSTRAINT "CHK_sources_reliability"
          CHECK ("reliability" BETWEEN 1 AND 5)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "sources"`);
  }
}
