import { VillageEntity } from '../entities/village.entity';
import {
  NearbyVillageResponseDto,
  VillageResponseDto,
} from '../dto/village-response.dto';

export class VillagesMapper {
  static toResponse(entity: VillageEntity): VillageResponseDto {
    const coords = entity.location?.coordinates;

    return {
      id: entity.id,
      nameAr: entity.nameAr,
      nameEn: entity.nameEn,
      normalizedName: entity.normalizedName,
      governorateId: entity.governorateId ?? null,
      municipalityId: entity.municipalityId ?? null,
      longitude: coords ? coords[0] : null,
      latitude: coords ? coords[1] : null,
      elevationM: entity.elevationM ?? null,
      areaKm2:
        entity.areaKm2 !== null && entity.areaKm2 !== undefined
          ? Number(entity.areaKm2)
          : null,
      historyOverview: entity.historyOverview ?? null,
      version: entity.version,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  static toNearbyResponse(
    entity: VillageEntity,
    distanceKm: number,
  ): NearbyVillageResponseDto {
    return {
      ...this.toResponse(entity),
      distanceKm,
    };
  }
}