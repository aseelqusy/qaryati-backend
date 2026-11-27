
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1795301935028
  implements MigrationInterface
{
  name = 'CreateUsers1795301935028';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable UUID generation
    await queryRunner.query(
      `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`,
    );

    // Create user roles
    await queryRunner.query(`
      CREATE TYPE "public"."users_role_enum"
      AS ENUM ('viewer', 'editor', 'verifier', 'admin')
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        "created_by" uuid,
        "email" character varying(255) NOT NULL,
        "password_hash" text NOT NULL,
        "role" "public"."users_role_enum"
          NOT NULL DEFAULT 'viewer',
        "is_active" boolean NOT NULL DEFAULT true,

        CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3"
          UNIQUE ("email"),

        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433"
          PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);

    await queryRunner.query(
      `DROP TYPE "public"."users_role_enum"`,
    );
  }
}
