import { Column, Entity, Index, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import type { HeritageItemType } from '../dto/create-heritage-item.dto';

@Entity('heritage_items')
@Index('idx_heritage_items_village_id', ['villageId'])
export class HeritageItemEntity extends BaseEntity {
  @Column({ name: 'village_id', type: 'uuid' })
  villageId!: string;

  @Column({ type: 'varchar' })
  type!: HeritageItemType;

  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'source_id', type: 'uuid', nullable: true })
  sourceId!: string | null;

  @VersionColumn({ name: 'version', default: 1 })
  version!: number;
}
