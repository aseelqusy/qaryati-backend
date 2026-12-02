
import { VillageEntity } from '../entities/village.entity';
import {
  VillageLinksDto,
  VillageResponseDto,
} from '../dto/village-response.dto';

export function toVillageResponse(entity: VillageEntity): VillageResponseDto {
  const villageId = entity.id;
  const baseUrl = `/api/v1/villages/${villageId}`;

  const links: VillageLinksDto = {
    self: baseUrl,
    economicActivities: `${baseUrl}/economic-activities`,
    facilities: `${baseUrl}/facilities`,
    historyOverview: `${baseUrl}/history/overview`,
    historicalEvents: `${baseUrl}/historical-events`,
    landmarks: `${baseUrl}/landmarks`,
    heritageItems: `${baseUrl}/heritage-items`,
    populationRecords: `${baseUrl}/population-records`,
    populationGrowth: `${baseUrl}/population-records/growth`,
    relations: `${baseUrl}/relations`,
  };

  return {
    id: entity.id,
    links,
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
