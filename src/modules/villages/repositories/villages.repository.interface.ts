import type { EntityManager } from 'typeorm';
import type { Point } from 'geojson';
import { VillageEntity } from '../entities/village.entity';

export const VILLAGES_REPOSITORY = Symbol('VILLAGES_REPOSITORY');

export interface FindVillagesFilter {
  page: number;
  limit: number;
  governorateId?: string;
  municipalityId?: string;
}

export interface RawVillageSearchRow {
  id: string;
  name_ar: string;
  name_en: string;
  normalized_name: string;
  governorate_id: string | null;
  municipality_id: string | null;
  location: Point | null;
  elevation_m: number | null;
  area_km2: string | null;
  distance_km?: string | number;
  similarity?: string | number;
}

export interface UpdateVillageData {
  nameAr?: string;
  nameEn?: string;
  normalizedName?: string;
  governorateId?: string | null;
  municipalityId?: string | null;
  location?: Point;
  elevationM?: number | null;
  areaKm2?: number | null;
  historyOverview?: string | null;
}

export interface IVillagesRepository {
  governorateExists(id: string): Promise<boolean>;
  municipalityExists(id: string): Promise<boolean>;
  findAll(
    filter: FindVillagesFilter,
  ): Promise<{ items: VillageEntity[]; total: number }>;
  findById(id: string, manager?: EntityManager): Promise<VillageEntity | null>;
  create(
    data: Partial<VillageEntity>,
    manager?: EntityManager,
  ): Promise<VillageEntity>;
  updateWithVersion(
    id: string,
    expectedVersion: number,
    data: UpdateVillageData,
    manager?: EntityManager,
  ): Promise<VillageEntity | null>;
  softDelete(id: string, manager?: EntityManager): Promise<void>;
  findNearby(
    lat: number,
    lng: number,
    radiusMeters: number,
    limit: number,
  ): Promise<RawVillageSearchRow[]>;
  searchByNormalizedName(
    normalizedQuery: string,
    limit: number,
  ): Promise<RawVillageSearchRow[]>;
  saveLocationIfEmpty(
  id: string,
  expectedVersion: number,
  location: Point,
  manager?: EntityManager,
): Promise<VillageEntity | null>;
}