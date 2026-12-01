
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { BaseEntity } from '../../../common/entities/base.entity';
import { VillageEntity } from '../../villages/entities/village.entity';

export enum EconomicActivityType {
  CROP = 'crop',
  CRAFT = 'craft',
  INDUSTRY = 'industry',
}

@Entity('economic_activities')
export class EconomicActivityEntity extends BaseEntity {
  @Index('idx_economic_activities_village_id')
  @Column({ name: 'village_id', type: 'uuid' })
  villageId!: string;

  @ManyToOne(() => VillageEntity, { nullable: false })
  @JoinColumn({ name: 'village_id' })
  village!: VillageEntity;

  @Column({
    type: 'enum',
    enum: EconomicActivityType,
    enumName: 'economic_activity_type',
  })
  type!: EconomicActivityType;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;
}
