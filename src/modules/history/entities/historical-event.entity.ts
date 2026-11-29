import { Column, Entity, Index, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

export type HistoricalEventStatus = 'pending' | 'verified' | 'rejected';

@Entity('historical_events')
@Index('idx_historical_events_village_year', ['villageId', 'eventYear'])
export class HistoricalEventEntity extends BaseEntity {
  @Column({ name: 'village_id', type: 'uuid' })
  villageId!: string;

  @Column({ type: 'varchar' })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'event_year', type: 'integer', nullable: true })
  eventYear!: number | null;

  @Column({ name: 'source_id', type: 'uuid' })
  sourceId!: string;

  @Column({ type: 'varchar' })
  status!: HistoricalEventStatus;

  @VersionColumn({ name: 'version', default: 1 })
  version!: number;
}
