import {
  Entity,
  Column,
  Index,
  VersionColumn,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import type { Point } from 'geojson';

@Entity('villages')
export class VillageEntity extends BaseEntity {
  @Column({ name: 'name_ar', type: 'varchar' })
  nameAr: string;

  @Column({ name: 'name_en', type: 'varchar' })
  nameEn: string;

  @Index('idx_villages_normalized_name')
  @Column({ name: 'normalized_name', type: 'varchar' })
  normalizedName: string;

  @Index('idx_villages_governorate_id')
  @Column({ name: 'governorate_id', type: 'uuid', nullable: true })
  governorateId?: string;

  @Column({ name: 'municipality_id', type: 'uuid', nullable: true })
  municipalityId?: string;

  @Index('idx_villages_location_gist', { spatial: true })
  @Column({
    name: 'location',
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  location?: Point;

  @Column({ name: 'elevation_m', type: 'int', nullable: true })
  elevationM?: number;

  @Column({
    name: 'area_km2',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  areaKm2?: number;

  @Column({ name: 'history_overview', type: 'text', nullable: true })
  historyOverview?: string;

  @VersionColumn({ name: 'version', default: 1 })
  version: number;

}