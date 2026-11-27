
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { VillageEntity } from './village.entity';

export enum VillageRelationType {
  NEIGHBOR = 'neighbor',
  NEARBY_CITY = 'nearby_city',
}

@Entity('village_relations')
export class VillageRelationEntity extends BaseEntity {
  @Column({ name: 'village_id', type: 'uuid' })
  villageId: string;

  @ManyToOne(() => VillageEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'village_id' })
  village: VillageEntity;

  @Column({ name: 'related_village_id', type: 'uuid' })
  relatedVillageId: string;

  @ManyToOne(() => VillageEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'related_village_id' })
  relatedVillage: VillageEntity;

  @Column({
    name: 'relation_type',
    type: 'enum',
    enum: VillageRelationType,
  })
  relationType: VillageRelationType;

  @Column({
    name: 'distance_km',
    type: 'double precision',
    nullable: true,
  })
  distanceKm?: number | null;
}