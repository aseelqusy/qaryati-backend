import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateMunicipalityDto {
  @ApiProperty({ format: 'uuid', description: 'Parent governorate UUID' })
  @IsUUID()
  governorateId: string;

  @ApiProperty({
    example: 'بيرزيت',
    maxLength: 150,
    description: 'Arabic name of the municipality',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr: string;

  @ApiProperty({
    example: 'Birzeit',
    maxLength: 150,
    description: 'English name of the municipality',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn: string;
}

export class UpdateMunicipalityDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Parent governorate UUID' })
  @IsOptional()
  @IsUUID()
  governorateId?: string;

  @ApiPropertyOptional({
    example: 'بيرزيت',
    maxLength: 150,
    description: 'Arabic name of the municipality',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr?: string;

  @ApiPropertyOptional({
    example: 'Birzeit',
    maxLength: 150,
    description: 'English name of the municipality',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameEn?: string;
}

export class MunicipalityResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  governorateId: string;

  @ApiProperty({ example: 'بيرزيت' })
  nameAr: string;

  @ApiProperty({ example: 'Birzeit' })
  nameEn: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}