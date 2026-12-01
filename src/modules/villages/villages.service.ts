import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { Point } from 'geojson';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageEntity } from './entities/village.entity';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';
import { CreateVillageDto } from './dto/create-village.dto';

interface RawVillageRow {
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

@Injectable()
export class VillagesService {
  constructor(
    @InjectRepository(VillageEntity)
    private readonly villageRepository: Repository<VillageEntity>,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  async create(createVillageDto: CreateVillageDto, actor: CurrentUserPayload) {
    const { latitude, longitude, ...rest } = createVillageDto;

    const location: Point = {
      type: 'Point',
      coordinates: [longitude, latitude], // GeoJSON order MUST be [longitude, latitude]
    };

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(VillageEntity);
      const village = repo.create({
        ...rest,
        normalizedName: normalizeArabicText(createVillageDto.nameAr),
        location,
        createdBy: actor.sub,
      });

      const saved = await repo.save(village);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'create',
          entity: 'villages',
          entityId: saved.id,
          before: null,
          after: {
            nameAr: saved.nameAr,
            nameEn: saved.nameEn,
            governorateId: saved.governorateId ?? null,
            municipalityId: saved.municipalityId ?? null,
            location: saved.location ?? null,
            elevationM: saved.elevationM ?? null,
            areaKm2: saved.areaKm2 ?? null,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return saved;
    });
  }

  // Find nearby villages using PostGIS ST_DWithin (spherical model + lean projection + limit)
  async findNearbyVillages(
    lat: number,
    lng: number,
    radiusKm: number,
    limit = 20,
  ) {
    const radiusMeters = radiusKm * 1000;

    const rows = await this.villageRepository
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
      .getRawMany<RawVillageRow>();

    return rows.map((row) => ({
      id: row.id,
      nameAr: row.name_ar,
      nameEn: row.name_en,
      normalizedName: row.normalized_name,
      governorateId: row.governorate_id,
      municipalityId: row.municipality_id,
      location: row.location,
      elevationM: row.elevation_m,
      areaKm2: row.area_km2 !== null ? Number(row.area_km2) : null,
      distanceKm: Number(Number(row.distance_km).toFixed(3)),
    }));
  }

  // Search by Arabic name using pg_trgm similarity (lean projection + limit)
  async searchVillagesByName(query: string, limit = 20) {
    const normalizedQuery = normalizeArabicText(query);

    const rows = await this.villageRepository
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
      .getRawMany<RawVillageRow>();

    return rows.map((row) => ({
      id: row.id,
      nameAr: row.name_ar,
      nameEn: row.name_en,
      normalizedName: row.normalized_name,
      governorateId: row.governorate_id,
      municipalityId: row.municipality_id,
      location: row.location,
      elevationM: row.elevation_m,
      areaKm2: row.area_km2 !== null ? Number(row.area_km2) : null,
      similarity: Number(Number(row.similarity).toFixed(4)),
    }));
  }
}