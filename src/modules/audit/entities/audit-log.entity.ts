
import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  Index,
} from 'typeorm';

@Entity('audit_logs')
@Index('IDX_audit_entity_entity_id', ['entity', 'entityId'])
@Index('IDX_audit_created_at', ['createdAt'])
export class AuditLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'user_id',
    type: 'uuid',
    nullable: true,
  })
  userId: string | null;

  @Column({
    type: 'varchar',
    length: 100,
  })
  action: string;

  @Column({
    type: 'varchar',
    length: 100,
  })
  entity: string;

  @Column({
    name: 'entity_id',
    type: 'uuid',
  })
  entityId: string;

  @Column({
    name: 'before',
    type: 'jsonb',
    nullable: true,
  })
  before: Record<string, unknown> | null;

  @Column({
    name: 'after',
    type: 'jsonb',
    nullable: true,
  })
  after: Record<string, unknown> | null;

  @Column({
    name: 'request_id',
    type: 'varchar',
    length: 255,
  })
  requestId: string;

  @CreateDateColumn({
    name: 'created_at',
  })
  createdAt: Date;
}
