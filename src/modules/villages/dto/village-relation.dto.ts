import { IsEnum, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';
import { VillageRelationType } from '../entities/village-relation.entity';

export class CreateVillageRelationDto {
  @IsUUID()
  relatedVillageId: string;

  @IsEnum(VillageRelationType)
  relationType: VillageRelationType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  distanceKm?: number;
}

export class UpdateVillageRelationDto {
  @IsOptional()
  @IsEnum(VillageRelationType)
  relationType?: VillageRelationType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  distanceKm?: number;
}

export class VillageRelationResponseDto {
  id: string;
  villageId: string;
  relatedVillageId: string;
  relationType: VillageRelationType;
  distanceKm: number | null;
  createdAt: Date;
  updatedAt: Date;
}