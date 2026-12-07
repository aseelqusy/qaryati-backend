import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Point } from 'geojson';

export class GeoPointDto {
  @ApiProperty({ example: 'Point' })
  type: 'Point';

  @ApiProperty({ example: [35.1987, 31.9712], type: [Number] })
  coordinates: [number, number];
}
export class VillageLinksDto {
  @ApiProperty({ example: '/api/v1/villages/uuid' })
  self: string;

  @ApiProperty()
  economicActivities: string;

  @ApiProperty()
  facilities: string;

  @ApiProperty()
  historyOverview: string;

  @ApiProperty()
  historicalEvents: string;

  @ApiProperty()
  landmarks: string;

  @ApiProperty()
  heritageItems: string;

  @ApiProperty()
  populationRecords: string;

  @ApiProperty()
  populationGrowth: string;

  @ApiProperty()
  relations: string;
}

export class VillageResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'بيرزيت' })
  nameAr: string;

  @ApiProperty({ example: 'Birzeit' })
  nameEn: string;

  @ApiProperty({ example: 'بيرزيت' })
  normalizedName: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  governorateId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  municipalityId: string | null;

  @ApiPropertyOptional({ type: GeoPointDto, nullable: true })
  location: Point | null;

  @ApiPropertyOptional({ example: 780, nullable: true })
  elevationM: number | null;

  @ApiPropertyOptional({ example: 4.5, nullable: true })
  areaKm2: number | null;

  @ApiPropertyOptional({ nullable: true })
  historyOverview: string | null;

  @ApiProperty({ example: 1 })
  version: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ type: VillageLinksDto })
    links: VillageLinksDto;
}

export class PaginationMetaDto {
  @ApiProperty({ example: 5000 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 250 })
  totalPages: number;
}

export class PaginatedVillagesResponseDto {
  @ApiProperty({ type: [VillageResponseDto] })
  data: VillageResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}

export class NearbyVillageResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  nameAr: string;

  @ApiProperty()
  nameEn: string;

  @ApiProperty()
  normalizedName: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  governorateId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  municipalityId: string | null;

  @ApiPropertyOptional({ type: GeoPointDto, nullable: true })
  location: Point | null;

  @ApiPropertyOptional({ nullable: true })
  elevationM: number | null;

  @ApiPropertyOptional({ nullable: true })
  areaKm2: number | null;

  @ApiProperty({ example: 1.425 })
  distanceKm: number;
}

export class SearchVillageResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  nameAr: string;

  @ApiProperty()
  nameEn: string;

  @ApiProperty()
  normalizedName: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  governorateId: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  municipalityId: string | null;

  @ApiPropertyOptional({ type: GeoPointDto, nullable: true })
  location: Point | null;

  @ApiPropertyOptional({ nullable: true })
  elevationM: number | null;

  @ApiPropertyOptional({ nullable: true })
  areaKm2: number | null;

  @ApiProperty({ example: 0.8571 })
  similarity: number;
}

