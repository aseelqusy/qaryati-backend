
import {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class ProtectAuditLogsAppendOnly1795551630330
  implements MigrationInterface
{
  name = 'ProtectAuditLogsAppendOnly1795551630330';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION public.prevent_audit_log_changes()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION
          'Audit logs are append-only: UPDATE and DELETE are forbidden';
      END;
      $$;
    `);

    await queryRunner.query(`
      CREATE TRIGGER prevent_audit_log_changes_trigger
      BEFORE UPDATE OR DELETE ON public.audit_logs
      FOR EACH ROW
      EXECUTE FUNCTION public.prevent_audit_log_changes();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS
        prevent_audit_log_changes_trigger
      ON public.audit_logs;
    `);

    await queryRunner.query(`
      DROP FUNCTION IF EXISTS public.prevent_audit_log_changes();
    `);
  }
}
