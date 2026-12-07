import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';
import { VillageRelationType } from '../entities/village-relation.entity';

export class CreateVillageRelationDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Target village UUID (cannot match the source village)',
  })
  @IsUUID()
  relatedVillageId: string;

  @ApiProperty({
    enum: VillageRelationType,
    description: 'Type of relationship between the two villages',
  })
  @IsEnum(VillageRelationType)
  relationType: VillageRelationType;

  @ApiPropertyOptional({
    example: 3.2,
    minimum: 0,
    description: 'Distance between the two villages in kilometers',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  distanceKm?: number;
}

export class UpdateVillageRelationDto {
  @ApiPropertyOptional({ enum: VillageRelationType })
  @IsOptional()
  @IsEnum(VillageRelationType)
  relationType?: VillageRelationType;

  @ApiPropertyOptional({ example: 3.2, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  distanceKm?: number;
}

export class VillageRelationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  villageId: string;

  @ApiProperty({ format: 'uuid' })
  relatedVillageId: string;

  @ApiProperty({ enum: VillageRelationType })
  relationType: VillageRelationType;

  @ApiPropertyOptional({ type: Number, example: 3.2, nullable: true })
  distanceKm: number | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}