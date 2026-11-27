import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateMunicipalityDto {
  @IsUUID()
  governorateId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn: string;
}

export class UpdateMunicipalityDto {
  @IsOptional()
  @IsUUID()
  governorateId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn?: string;
}

export class MunicipalityResponseDto {
  id: string;
  governorateId: string;
  nameAr: string;
  nameEn: string;
  createdAt: Date;
  updatedAt: Date;
}