import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({
    example: 'Bir Zeit',
    maxLength: 255,
    description: 'Historical, Ottoman, or alternate village name',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    enum: VillageNameType,
    description: 'Classification of the village name',
  })
  @IsEnum(VillageNameType)
  nameType: VillageNameType;

  @ApiPropertyOptional({
    example: 'ar',
    maxLength: 10,
    description: 'ISO language code',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  language?: string;

  @ApiPropertyOptional({
    example: 'Recorded in 1596 Ottoman tax register',
    description: 'Additional context or transliteration notes',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Optional reference source UUID',
  })
  @IsOptional()
  @IsUUID()
  sourceId?: string;
}

export class UpdateVillageNameDto {
  @ApiPropertyOptional({ example: 'Bir Zeit', maxLength: 255 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ enum: VillageNameType })
  @IsOptional()
  @IsEnum(VillageNameType)
  nameType?: VillageNameType;

  @ApiPropertyOptional({ type: String, example: 'ar', maxLength: 10, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  language?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  notes?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  sourceId?: string | null;
}

export class VillageNameResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  villageId: string;

  @ApiProperty({ example: 'Bir Zeit' })
  name: string;

  @ApiProperty({ enum: VillageNameType })
  nameType: VillageNameType;

  @ApiPropertyOptional({ type: String, example: 'ar', nullable: true })
  language: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  notes: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  sourceId: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}