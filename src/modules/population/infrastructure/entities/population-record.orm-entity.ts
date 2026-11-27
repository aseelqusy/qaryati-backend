import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Check,
  VersionColumn,
} from 'typeorm';

import { BaseEntity } from '../../../../common/entities/base.entity';
import { VillageEntity } from '../../../villages/entities/village.entity';
import { SourceEntity } from '../../../sources/entities/source.entity';
import { PopulationStatus } from '../../domain/entities/population-status.enum';

@Entity('population_records')
@Index(
  'idx_population_village_year',
  ['villageId', 'referenceYear'],
)
@Index(
  'uq_population_village_year_source',
  ['villageId', 'referenceYear', 'sourceId'],
  {
    unique: true,
    where: '"deleted_at" IS NULL',
  },
)
@Check(
  'CHK_population_value',
  '"value" > 0',
)
@Check(
  'CHK_population_reference_year',
  '"reference_year" >= 1800',
)
@Check(
  'CHK_population_status',
  `"status" IN ('pending', 'verified', 'rejected')`,
)
@Check(
  'CHK_population_rejection_reason',
  `"status" <> 'rejected' OR
   ("rejection_reason" IS NOT NULL
   AND length(btrim("rejection_reason")) > 0)`,
)
export class PopulationRecordOrmEntity extends BaseEntity {
  @Column({ name: 'village_id', type: 'uuid' })
  villageId!: string;

  @ManyToOne(() => VillageEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'village_id',
    foreignKeyConstraintName: 'FK_population_village',
  })
  village!: VillageEntity;

  @Column({ type: 'integer' })
  value!: number;

  @Column({ name: 'reference_year', type: 'integer' })
  referenceYear!: number;

  @Column({ name: 'source_id', type: 'uuid' })
  sourceId!: string;

  @ManyToOne(() => SourceEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'source_id',
    foreignKeyConstraintName: 'FK_population_source',
  })
  source!: SourceEntity;

  @Column({
    type: 'varchar',
    length: 20,
    default: PopulationStatus.PENDING,
  })
  status!: PopulationStatus;

  @Column({
    name: 'rejection_reason',
    type: 'text',
    nullable: true,
  })
  rejectionReason!: string | null;

  @VersionColumn({ name: 'version', default: 1 })
  version!: number;

  @Column({
    name: 'verified_by',
    type: 'uuid',
    nullable: true,
  })
  verifiedBy!: string | null;
}