import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { VillageNameType } from '../entities/village-name.entity';

export class CreateVillageNameDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsEnum(VillageNameType)
  nameType: VillageNameType;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  language?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsUUID()
  sourceId?: string;
}

export class UpdateVillageNameDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsEnum(VillageNameType)
  nameType?: VillageNameType;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  language?: string | null;

  @IsOptional()
  @IsString()
  notes?: string | null;

  @IsOptional()
  @IsUUID()
  sourceId?: string | null;
}

export class VillageNameResponseDto {
  id: string;
  villageId: string;
  name: string;
  nameType: VillageNameType;
  language: string | null;
  notes: string | null;
  sourceId: string | null;
  createdAt: Date;
  updatedAt: Date;
}