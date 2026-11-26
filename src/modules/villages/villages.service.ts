import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Point } from 'geojson';
import { normalizeArabicText } from '../../common/utils/arabic-normalizer.util';
import { CreateVillageDto } from './dto/create-village.dto';
import { UpdateVillageDto } from './dto/update-village.dto';
import { ListVillagesQueryDto } from './dto/query-village.dto';
import {
  NearbyVillageResponseDto,
  PaginatedVillagesResponseDto,
  VillageResponseDto,
} from './dto/village-response.dto';
import { VillagesMapper } from './mappers/villages.mapper';
import {
  type IVillagesRepository,
  VILLAGES_REPOSITORY,
} from './repositories/villages.repository.interface';

@Injectable()
export class VillagesService {
  constructor(
    @Inject(VILLAGES_REPOSITORY)
    private readonly villagesRepo: IVillagesRepository,
  ) {}

  async findAll(
    query: ListVillagesQueryDto,
  ): Promise<PaginatedVillagesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const { items, total } = await this.villagesRepo.findAll({
      governorateId: query.governorateId,
      municipalityId: query.municipalityId,
      page,
      limit,
    });

    return {
      data: items.map((item) => VillagesMapper.toResponse(item)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<VillageResponseDto> {
    const village = await this.villagesRepo.findById(id);
    if (!village) {
      throw new NotFoundException(`Village with id "${id}" not found`);
    }
    return VillagesMapper.toResponse(village);
  }

  async create(
    dto: CreateVillageDto,
    userId?: string,
  ): Promise<VillageResponseDto> {
    const { latitude, longitude, ...rest } = dto;

    const location: Point = {
      type: 'Point',
      coordinates: [longitude, latitude], // GeoJSON order: [lng, lat]
    };

    const created = await this.villagesRepo.create({
      ...rest,
      normalizedName: normalizeArabicText(dto.nameAr),
      location,
      createdBy: userId,
    });

    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return VillagesMapper.toResponse(created);
  }

  async update(
    id: string,
    dto: UpdateVillageDto,
  ): Promise<VillageResponseDto> {
    const village = await this.villagesRepo.findById(id);
    if (!village) {
      throw new NotFoundException(`Village with id "${id}" not found`);
    }

    const hasLat = dto.latitude !== undefined;
    const hasLng = dto.longitude !== undefined;
    if (hasLat !== hasLng) {
      throw new BadRequestException(
        'Both latitude and longitude must be provided together',
      );
    }

    if (hasLat && hasLng) {
      village.location = {
        type: 'Point',
        coordinates: [dto.longitude!, dto.latitude!],
      };
    }

    if (dto.nameAr !== undefined) {
      village.nameAr = dto.nameAr;
      village.normalizedName = normalizeArabicText(dto.nameAr);
    }
    if (dto.nameEn !== undefined) {
      village.nameEn = dto.nameEn;
    }
    if (dto.governorateId !== undefined) {
      village.governorateId = dto.governorateId;
    }
    if (dto.municipalityId !== undefined) {
      village.municipalityId = dto.municipalityId;
    }
    if (dto.elevationM !== undefined) {
      village.elevationM = dto.elevationM;
    }
    if (dto.areaKm2 !== undefined) {
      village.areaKm2 = dto.areaKm2;
    }
    if (dto.historyOverview !== undefined) {
      village.historyOverview = dto.historyOverview;
    }

    const saved = await this.villagesRepo.save(village);
    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
    return VillagesMapper.toResponse(saved);
  }

  async remove(id: string): Promise<void> {
    const village = await this.villagesRepo.findById(id);
    if (!village) {
      throw new NotFoundException(`Village with id "${id}" not found`);
    }

    await this.villagesRepo.delete(id);
    // TODO (Member 1): call AuditService.record() inside a transaction once stub is available
  }

  async findNearbyVillages(
    lat: number,
    lng: number,
    radiusKm: number,
    limit = 20,
  ): Promise<NearbyVillageResponseDto[]> {
    const rows = await this.villagesRepo.findNearby(lat, lng, radiusKm, limit);
    return rows.map((row) =>
      VillagesMapper.toNearbyResponse(row.village, row.distanceKm),
    );
  }

  async searchVillagesByName(
    query: string,
    limit = 20,
  ): Promise<VillageResponseDto[]> {
    const normalizedQuery = normalizeArabicText(query);
    if (!normalizedQuery) {
      return [];
    }

    const items = await this.villagesRepo.searchByName(
      normalizedQuery,
      query,
      limit,
    );
    return items.map((item) => VillagesMapper.toResponse(item));
  }
}