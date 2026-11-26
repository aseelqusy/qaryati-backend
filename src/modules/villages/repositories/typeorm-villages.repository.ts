import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageEntity } from '../entities/village.entity';
import {
  IVillagesRepository,
  ListVillagesParams,
  NearbyVillageRow,
} from './villages.repository.interface';

@Injectable()
export class TypeOrmVillagesRepository implements IVillagesRepository {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villageRepo: Repository<VillageEntity>,
  ) {}

  async findAll(
    params: ListVillagesParams,
  ): Promise<{ items: VillageEntity[]; total: number }> {
    const qb = this.villageRepo.createQueryBuilder('village');

    if (params.governorateId) {
      qb.andWhere('village.governorate_id = :governorateId', {
        governorateId: params.governorateId,
      });
    }

    if (params.municipalityId) {
      qb.andWhere('village.municipality_id = :municipalityId', {
        municipalityId: params.municipalityId,
      });
    }

    qb.orderBy('village.name_en', 'ASC')
      .skip((params.page - 1) * params.limit)
      .take(params.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  findById(id: string): Promise<VillageEntity | null> {
    return this.villageRepo.findOne({ where: { id } });
  }

  create(data: Partial<VillageEntity>): Promise<VillageEntity> {
    const entity = this.villageRepo.create(data);
    return this.villageRepo.save(entity);
  }

  save(entity: VillageEntity): Promise<VillageEntity> {
    return this.villageRepo.save(entity);
  }

  async delete(id: string): Promise<void> {
    await this.villageRepo.delete(id);
  }

  async findNearby(
    lat: number,
    lng: number,
    radiusKm: number,
    limit: number,
  ): Promise<NearbyVillageRow[]> {
    const radiusMeters = radiusKm * 1000;

    const { entities, raw } = await this.villageRepo
      .createQueryBuilder('village')
      .where('village.location IS NOT NULL')
      .andWhere(
        `ST_DWithin(
          village.location,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
          :radiusMeters
        )`,
        { lng, lat, radiusMeters },
      )
      .addSelect(
        `ST_Distance(
          village.location,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography
        ) / 1000`,
        'distance_km',
      )
      .orderBy('distance_km', 'ASC')
      .limit(limit)
      .getRawAndEntities();

    return entities.map((village, index) => ({
      village,
      distanceKm: Number(Number(raw[index]?.distance_km ?? 0).toFixed(3)),
    }));
  }

  searchByName(
    normalizedQuery: string,
    rawQuery: string,
    limit: number,
  ): Promise<VillageEntity[]> {
    const trimmedRaw = rawQuery.trim();

    return this.villageRepo
      .createQueryBuilder('village')
      .where(
        `(
          village.normalized_name % :normalizedQuery
          OR village.normalized_name ILIKE :normalizedPattern
          OR village.name_en ILIKE :rawPattern
        )`,
        {
          normalizedQuery,
          normalizedPattern: `%${normalizedQuery}%`,
          rawPattern: `%${trimmedRaw}%`,
        },
      )
      .orderBy('similarity(village.normalized_name, :normalizedQuery)', 'DESC')
      .addOrderBy('village.name_en', 'ASC')
      .limit(limit)
      .getMany();
  }
}