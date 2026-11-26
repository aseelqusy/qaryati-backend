import { VillageEntity } from '../entities/village.entity';

export const VILLAGES_REPOSITORY = Symbol('VILLAGES_REPOSITORY');

export interface ListVillagesParams {
  governorateId?: string;
  municipalityId?: string;
  page: number;
  limit: number;
}

export interface NearbyVillageRow {
  village: VillageEntity;
  distanceKm: number;
}

export interface IVillagesRepository {
  findAll(
    params: ListVillagesParams,
  ): Promise<{ items: VillageEntity[]; total: number }>;
  findById(id: string): Promise<VillageEntity | null>;
  create(data: Partial<VillageEntity>): Promise<VillageEntity>;
  save(entity: VillageEntity): Promise<VillageEntity>;
  delete(id: string): Promise<void>;
  findNearby(
    lat: number,
    lng: number,
    radiusKm: number,
    limit: number,
  ): Promise<NearbyVillageRow[]>;
  searchByName(
    normalizedQuery: string,
    rawQuery: string,
    limit: number,
  ): Promise<VillageEntity[]>;
}