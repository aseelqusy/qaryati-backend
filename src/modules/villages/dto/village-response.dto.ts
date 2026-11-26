export class VillageResponseDto {
  id: string;
  nameAr: string;
  nameEn: string;
  normalizedName: string;
  governorateId: string | null;
  municipalityId: string | null;
  latitude: number | null;
  longitude: number | null;
  elevationM: number | null;
  areaKm2: number | null;
  historyOverview: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export class NearbyVillageResponseDto extends VillageResponseDto {
  distanceKm: number;
}

export class PaginatedVillagesResponseDto {
  data: VillageResponseDto[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}