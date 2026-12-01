import { ApiProperty } from '@nestjs/swagger';
import type { LandmarkRecord } from '../repositories/landmarks.repository';
import { LandmarkLocationDto } from './landmark-location.dto';

export class LandmarkResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  villageId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ example: 'spring' })
  category!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  sourceId!: string | null;

  @ApiProperty({ enum: ['pending', 'verified', 'rejected'] })
  status!: LandmarkRecord['status'];

  @ApiProperty({ type: LandmarkLocationDto, nullable: true })
  location!: LandmarkLocationDto | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  createdBy!: string | null;

  @ApiProperty({ example: 1 })
  version!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static fromRecord(record: LandmarkRecord): LandmarkResponseDto {
    return {
      id: record.id,
      villageId: record.villageId,
      name: record.name,
      category: record.category,
      description: record.description,
      sourceId: record.sourceId,
      status: record.status,
      location: record.location,
      createdBy: record.createdBy,
      version: record.version,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}
