import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class CreateVillageDto {
  @ApiProperty({ example: 'بيرزيت', description: 'Arabic name of the village' })
  @IsString()
  @IsNotEmpty()
  nameAr: string;

  @ApiProperty({ example: 'Birzeit', description: 'English name of the village' })
  @IsString()
  @IsNotEmpty()
  nameEn: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Governorate UUID',
  })
  @IsOptional()
  @IsUUID()
  governorateId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Municipality UUID',
  })
  @IsOptional()
  @IsUUID()
  municipalityId?: string;

  @ApiProperty({ example: 31.9712, minimum: -90, maximum: 90 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: 35.1987, minimum: -180, maximum: 180 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiPropertyOptional({ example: 780, description: 'Elevation in meters' })
  @IsOptional()
  @IsNumber()
  elevationM?: number;

  @ApiPropertyOptional({ example: 4.5, description: 'Area in square kilometers' })
  @IsOptional()
  @IsNumber()
  areaKm2?: number;

  @ApiPropertyOptional({
    example: 'Historical overview of the village.',
    description: 'Summary of village history',
  })
  @IsOptional()
  @IsString()
  historyOverview?: string;
}