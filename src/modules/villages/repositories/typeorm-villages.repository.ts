import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager } from 'typeorm';
import { Repository } from 'typeorm';
import { GovernorateEntity } from '../entities/governorate.entity';
import { MunicipalityEntity } from '../entities/municipality.entity';
import { VillageEntity } from '../entities/village.entity';
import type { Point } from 'geojson';
import {
  FindVillagesFilter,
  IVillagesRepository,
  RawVillageSearchRow,
  UpdateVillageData,
} from './villages.repository.interface';

@Injectable()
export class TypeOrmVillagesRepository implements IVillagesRepository {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villageRepo: Repository<VillageEntity>,
    @InjectRepository(GovernorateEntity)
    private readonly governorateRepo: Repository<GovernorateEntity>,
    @InjectRepository(MunicipalityEntity)
    private readonly municipalityRepo: Repository<MunicipalityEntity>,
  ) {}

  async governorateExists(id: string): Promise<boolean> {
    const count = await this.governorateRepo.count({ where: { id } });
    return count > 0;
  }

async saveLocationIfEmpty(
  id: string,
  expectedVersion: number,
  location: Point,
  manager?: EntityManager,
): Promise<VillageEntity | null> {
  const repo = manager
    ? manager.getRepository(VillageEntity)
    : this.villageRepo;

  const result = await repo
    .createQueryBuilder()
    .update(VillageEntity)
    .set({
      location,
      version: expectedVersion + 1,
    })
    .where(
      `id = :id
       AND version = :expectedVersion
       AND location IS NULL
       AND deleted_at IS NULL`,
      {
        id,
        expectedVersion,
      },
    )
    .execute();

  if (!result.affected) {
    return null;
  }

  return repo.findOne({ where: { id } });
}

  async municipalityExists(id: string): Promise<boolean> {
    const count = await this.municipalityRepo.count({ where: { id } });
    return count > 0;
  }

  async findAll(
    filter: FindVillagesFilter,
  ): Promise<{ items: VillageEntity[]; total: number }> {
    const where: Partial<Pick<VillageEntity, 'governorateId' | 'municipalityId'>> =
      {};
    if (filter.governorateId) {
      where.governorateId = filter.governorateId;
    }
    if (filter.municipalityId) {
      where.municipalityId = filter.municipalityId;
    }

    const [items, total] = await this.villageRepo.findAndCount({
      where,
      order: { nameEn: 'ASC', id: 'ASC' },
      skip: (filter.page - 1) * filter.limit,
      take: filter.limit,
    });

    return { items, total };
  }

  findById(
    id: string,
    manager?: EntityManager,
  ): Promise<VillageEntity | null> {
    const repo = manager ? manager.getRepository(VillageEntity) : this.villageRepo;
    return repo.findOne({ where: { id } });
  }

  create(
    data: Partial<VillageEntity>,
    manager?: EntityManager,
  ): Promise<VillageEntity> {
    const repo = manager ? manager.getRepository(VillageEntity) : this.villageRepo;
    const entity = repo.create(data);
    return repo.save(entity);
  }

  async updateWithVersion(
    id: string,
    expectedVersion: number,
    data: UpdateVillageData,
    manager?: EntityManager,
  ): Promise<VillageEntity | null> {
    const repo = manager ? manager.getRepository(VillageEntity) : this.villageRepo;

    const result = await repo
      .createQueryBuilder()
      .update(VillageEntity)
      .set({
        ...(data as Record<string, unknown>),
        version: expectedVersion + 1,
      })
      .where('id = :id AND version = :expectedVersion AND deleted_at IS NULL', {
        id,
        expectedVersion,
      })
      .execute();

    if (!result.affected) {
      return null;
    }

    return repo.findOne({ where: { id } });
  }

  async softDelete(id: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(VillageEntity) : this.villageRepo;
    await repo.softDelete(id);
  }

  findNearby(
    lat: number,
    lng: number,
    radiusMeters: number,
    limit: number,
  ): Promise<RawVillageSearchRow[]> {
    return this.villageRepo
      .createQueryBuilder('village')
      .select([
        'village.id AS id',
        'village.name_ar AS name_ar',
        'village.name_en AS name_en',
        'village.normalized_name AS normalized_name',
        'village.governorate_id AS governorate_id',
        'village.municipality_id AS municipality_id',
        'ST_AsGeoJSON(village.location)::json AS location',
        'village.elevation_m AS elevation_m',
        'village.area_km2 AS area_km2',
      ])
      .addSelect(
        `ST_Distance(
          village.location,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
          false
        ) / 1000`,
        'distance_km',
      )
      .where(
        `ST_DWithin(
          village.location,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
          :radiusMeters,
          false
        )`,
        { lng, lat, radiusMeters },
      )
      .orderBy('distance_km', 'ASC')
      .limit(limit)
      .getRawMany<RawVillageSearchRow>();
  }

  searchByNormalizedName(
    normalizedQuery: string,
    limit: number,
  ): Promise<RawVillageSearchRow[]> {
    return this.villageRepo
      .createQueryBuilder('village')
      .select([
        'village.id AS id',
        'village.name_ar AS name_ar',
        'village.name_en AS name_en',
        'village.normalized_name AS normalized_name',
        'village.governorate_id AS governorate_id',
        'village.municipality_id AS municipality_id',
        'ST_AsGeoJSON(village.location)::json AS location',
        'village.elevation_m AS elevation_m',
        'village.area_km2 AS area_km2',
      ])
      .addSelect('similarity(village.normalized_name, :query)', 'similarity')
      .where('village.normalized_name % :query', { query: normalizedQuery })
      .orderBy('similarity', 'DESC')
      .limit(limit)
      .getRawMany<RawVillageSearchRow>();
  }
}