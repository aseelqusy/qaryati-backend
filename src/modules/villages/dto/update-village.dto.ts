import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class UpdateVillageDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Current record version for optimistic locking',
  })
  @IsInt()
  @Min(1)
  version: number;

  @ApiPropertyOptional({ example: 'بيرزيت' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nameAr?: string;

  @ApiPropertyOptional({ example: 'Birzeit' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nameEn?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  governorateId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  municipalityId?: string | null;

  @ApiPropertyOptional({ example: 31.9712, minimum: -90, maximum: 90 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ example: 35.1987, minimum: -180, maximum: 180 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({ example: 780, nullable: true })
  @IsOptional()
  @IsNumber()
  elevationM?: number | null;

  @ApiPropertyOptional({ example: 4.5, nullable: true })
  @IsOptional()
  @IsNumber()
  areaKm2?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  historyOverview?: string | null;
}