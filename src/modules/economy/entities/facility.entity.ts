import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { VillageEntity } from '../../villages/entities/village.entity';

export enum FacilityType {
  SCHOOL = 'school',
  CLINIC = 'clinic',
  LIBRARY = 'library',
  PARK = 'park',
  SPORTS = 'sports',
  COMMUNITY_CENTER = 'community_center',
}

@Entity('facilities')
export class FacilityEntity extends BaseEntity {
  @Index('idx_facilities_village_id')
  @Column({ name: 'village_id', type: 'uuid' })
  villageId!: string;

  @ManyToOne(() => VillageEntity, { nullable: false })
  @JoinColumn({ name: 'village_id' })
  village?: VillageEntity;

  @Column({
    type: 'enum',
    enum: FacilityType,
    enumName: 'facility_type',
  })
  type!: FacilityType;

  @Column({ type: 'varchar', length: 255 })
  name!: string;
}
