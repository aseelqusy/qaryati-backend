import { Entity, Column, Index, VersionColumn } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import type { Point } from 'geojson';

@Entity('villages')
export class VillageEntity extends BaseEntity {
  @Column({ name: 'name_ar' })
  nameAr: string;

  @Column({ name: 'name_en' })
  nameEn: string;

  @Index('idx_villages_normalized_name')
  @Column({ name: 'normalized_name' })
  normalizedName: string;

  @Index('idx_villages_location_gist', { spatial: true })
  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  location: Point;

  @Column({ type: 'int', nullable: true })
  elevationM?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  areaKm2?: number;

  @Column({ type: 'text', nullable: true })
  historyOverview?: string;

  @VersionColumn({ default: 1 })
  version: number;
}