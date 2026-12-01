import { VillageEntity } from '../entities/village.entity';
import { VillageResponseDto } from '../dto/village-response.dto';

export function toVillageResponse(entity: VillageEntity): VillageResponseDto {
  return {
    id: entity.id,
    nameAr: entity.nameAr,
    nameEn: entity.nameEn,
    normalizedName: entity.normalizedName,
    governorateId: entity.governorateId ?? null,
    municipalityId: entity.municipalityId ?? null,
    location: entity.location ?? null,
    elevationM: entity.elevationM ?? null,
    areaKm2:
      entity.areaKm2 !== undefined && entity.areaKm2 !== null
        ? Number(entity.areaKm2)
        : null,
    historyOverview: entity.historyOverview ?? null,
    version: entity.version,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}