import { ApiProperty } from '@nestjs/swagger';
import type { HeritageItemRecord } from '../repositories/heritage-items.repository';
import type { HeritageItemType } from './create-heritage-item.dto';
import { HERITAGE_ITEM_TYPES } from './create-heritage-item.dto';

export class HeritageItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  villageId!: string;

  @ApiProperty({ enum: HERITAGE_ITEM_TYPES })
  type!: HeritageItemType;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  sourceId!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  createdBy!: string | null;

  @ApiProperty({ example: 1 })
  version!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static fromRecord(record: HeritageItemRecord): HeritageItemResponseDto {
    return {
      id: record.id,
      villageId: record.villageId,
      type: record.type,
      name: record.name,
      description: record.description,
      sourceId: record.sourceId,
      createdBy: record.createdBy,
      version: record.version,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}
