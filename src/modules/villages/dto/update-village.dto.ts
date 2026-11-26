import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class UpdateVillageDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nameAr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nameEn?: string;

  @IsOptional()
  @IsUUID()
  governorateId?: string;

  @IsOptional()
  @IsUUID()
  municipalityId?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsNumber()
  elevationM?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  areaKm2?: number;

  @IsOptional()
  @IsString()
  historyOverview?: string;
}