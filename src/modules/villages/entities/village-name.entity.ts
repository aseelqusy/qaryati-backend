import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { VillageEntity } from './village.entity';

export enum VillageNameType {
  ALTERNATIVE = 'alternative',
  TRANSLITERATION = 'transliteration',
  FORMER = 'former',
  HISTORICAL = 'historical',
}

@Entity('village_names')
export class VillageNameEntity extends BaseEntity {
  @Column({ name: 'village_id', type: 'uuid' })
  villageId: string;

  @ManyToOne(() => VillageEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'village_id' })
  village: VillageEntity;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({
    name: 'name_type',
    type: 'enum',
    enum: VillageNameType,
  })
  nameType: VillageNameType;

  @Column({ name: 'language', type: 'varchar', length: 10, nullable: true })
  language?: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes?: string | null;

  @Column({ name: 'source_id', type: 'uuid', nullable: true })
  sourceId?: string | null;
}