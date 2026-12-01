import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { Point } from 'geojson';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';
import { CreateVillageDto } from './dto/create-village.dto';
import { ListVillagesQueryDto } from './dto/query-village.dto';
import { UpdateVillageDto } from './dto/update-village.dto';
import {
  NearbyVillageResponseDto,
  PaginatedVillagesResponseDto,
  SearchVillageResponseDto,
  VillageResponseDto,
} from './dto/village-response.dto';
import { toVillageResponse } from './mappers/villages.mapper';
import {
 type IVillagesRepository,
  UpdateVillageData,
  VILLAGES_REPOSITORY,
} from './repositories/villages.repository.interface';

@Injectable()
export class VillagesService {
  constructor(
    @Inject(VILLAGES_REPOSITORY)
    private readonly villagesRepo: IVillagesRepository,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  async findAll(
    query: ListVillagesQueryDto,
  ): Promise<PaginatedVillagesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const { items, total } = await this.villagesRepo.findAll({
      page,
      limit,
      governorateId: query.governorateId,
      municipalityId: query.municipalityId,
    });

    return {
      data: items.map(toVillageResponse),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string): Promise<VillageResponseDto> {
    const village = await this.villagesRepo.findById(id);
    if (!village) {
      throw new NotFoundException(`Village ${id} not found`);
    }
    return toVillageResponse(village);
  }

  async create(
    createVillageDto: CreateVillageDto,
    actor: CurrentUserPayload,
  ): Promise<VillageResponseDto> {
    if (createVillageDto.governorateId) {
      const govExists = await this.villagesRepo.governorateExists(
        createVillageDto.governorateId,
      );
      if (!govExists) {
        throw new NotFoundException(
          `Governorate ${createVillageDto.governorateId} not found`,
        );
      }
    }

    if (createVillageDto.municipalityId) {
      const muniExists = await this.villagesRepo.municipalityExists(
        createVillageDto.municipalityId,
      );
      if (!muniExists) {
        throw new NotFoundException(
          `Municipality ${createVillageDto.municipalityId} not found`,
        );
      }
    }

    const { latitude, longitude, ...rest } = createVillageDto;

    const location: Point = {
      type: 'Point',
      coordinates: [longitude, latitude], // GeoJSON order MUST be [longitude, latitude]
    };

    return this.dataSource.transaction(async (manager) => {
      const saved = await this.villagesRepo.create(
        {
          ...rest,
          normalizedName: normalizeArabicText(createVillageDto.nameAr),
          location,
          createdBy: actor.sub,
        },
        manager,
      );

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

      return toVillageResponse(saved);
    });
  }

  async update(
    id: string,
    dto: UpdateVillageDto,
    actor: CurrentUserPayload,
  ): Promise<VillageResponseDto> {
    if (dto.governorateId) {
      const govExists = await this.villagesRepo.governorateExists(
        dto.governorateId,
      );
      if (!govExists) {
        throw new NotFoundException(
          `Governorate ${dto.governorateId} not found`,
        );
      }
    }

    if (dto.municipalityId) {
      const muniExists = await this.villagesRepo.municipalityExists(
        dto.municipalityId,
      );
      if (!muniExists) {
        throw new NotFoundException(
          `Municipality ${dto.municipalityId} not found`,
        );
      }
    }

    return this.dataSource.transaction(async (manager) => {
      const existing = await this.villagesRepo.findById(id, manager);
      if (!existing) {
        throw new NotFoundException(`Village ${id} not found`);
      }

      if (existing.version !== dto.version) {
        throw new ConflictException(
          `Village ${id} was modified by another request (expected version ${dto.version}, current version ${existing.version})`,
        );
      }

      const updateData: UpdateVillageData = {};

      if (dto.nameAr !== undefined) {
        updateData.nameAr = dto.nameAr;
        updateData.normalizedName = normalizeArabicText(dto.nameAr);
      }
      if (dto.nameEn !== undefined) {
        updateData.nameEn = dto.nameEn;
      }
      if (dto.governorateId !== undefined) {
        updateData.governorateId = dto.governorateId;
      }
      if (dto.municipalityId !== undefined) {
        updateData.municipalityId = dto.municipalityId;
      }
      if (dto.latitude !== undefined || dto.longitude !== undefined) {
        const lng = dto.longitude ?? existing.location?.coordinates?.[0];
        const lat = dto.latitude ?? existing.location?.coordinates?.[1];
        if (lng === undefined || lat === undefined) {
          throw new BadRequestException(
            'Both latitude and longitude are required when setting coordinates for the first time',
          );
        }
        updateData.location = {
          type: 'Point',
          coordinates: [lng, lat],
        };
      }
      if (dto.elevationM !== undefined) {
        updateData.elevationM = dto.elevationM;
      }
      if (dto.areaKm2 !== undefined) {
        updateData.areaKm2 = dto.areaKm2;
      }
      if (dto.historyOverview !== undefined) {
        updateData.historyOverview = dto.historyOverview;
      }

      const updated = await this.villagesRepo.updateWithVersion(
        id,
        dto.version,
        updateData,
        manager,
      );

      if (!updated) {
        throw new ConflictException(
          `Village ${id} was modified by another request`,
        );
      }

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'update',
          entity: 'villages',
          entityId: id,
          before: {
            nameAr: existing.nameAr,
            nameEn: existing.nameEn,
            governorateId: existing.governorateId ?? null,
            municipalityId: existing.municipalityId ?? null,
            location: existing.location ?? null,
            elevationM: existing.elevationM ?? null,
            areaKm2: existing.areaKm2 ?? null,
            version: existing.version,
          },
          after: {
            nameAr: updated.nameAr,
            nameEn: updated.nameEn,
            governorateId: updated.governorateId ?? null,
            municipalityId: updated.municipalityId ?? null,
            location: updated.location ?? null,
            elevationM: updated.elevationM ?? null,
            areaKm2: updated.areaKm2 ?? null,
            version: updated.version,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return toVillageResponse(updated);
    });
  }

  async remove(id: string, actor: CurrentUserPayload): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const existing = await this.villagesRepo.findById(id, manager);
      if (!existing) {
        throw new NotFoundException(`Village ${id} not found`);
      }

      await this.villagesRepo.softDelete(id, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'delete',
          entity: 'villages',
          entityId: id,
          before: {
            nameAr: existing.nameAr,
            nameEn: existing.nameEn,
            version: existing.version,
          },
          after: null,
          requestId: randomUUID(),
        },
        manager,
      );
    });
  }

  // Find nearby villages using PostGIS ST_DWithin (spherical model + lean projection + limit)
  async findNearbyVillages(
    lat: number,
    lng: number,
    radiusKm: number,
    limit = 20,
  ): Promise<NearbyVillageResponseDto[]> {
    const rows = await this.villagesRepo.findNearby(
      lat,
      lng,
      radiusKm * 1000,
      limit,
    );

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
  async searchVillagesByName(
    query: string,
    limit = 20,
  ): Promise<SearchVillageResponseDto[]> {
    const normalizedQuery = normalizeArabicText(query);
    const rows = await this.villagesRepo.searchByNormalizedName(
      normalizedQuery,
      limit,
    );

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