import { Column, Entity, Index, VersionColumn } from 'typeorm';
import type { Point } from 'geojson';
import { BaseEntity } from '../../../common/entities/base.entity';

export type LandmarkStatus = 'pending' | 'verified' | 'rejected';

@Entity('landmarks')
@Index('idx_landmarks_village_id', ['villageId'])
export class LandmarkEntity extends BaseEntity {
  @Column({ name: 'village_id', type: 'uuid' })
  villageId!: string;

  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'varchar' })
  category!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  // Read and written with ST_MakePoint/ST_X/ST_Y in the repository.
  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  location!: Point | null;

  @Column({ name: 'source_id', type: 'uuid', nullable: true })
  sourceId!: string | null;

  @Column({ type: 'varchar' })
  status!: LandmarkStatus;

  @VersionColumn({ name: 'version', default: 1 })
  version!: number;
}
