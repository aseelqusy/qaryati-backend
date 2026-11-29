import { ApiProperty } from '@nestjs/swagger';
import type { HistoricalEventRecord } from '../repositories/historical-events.repository';

export class HistoricalEventResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  villageId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 1950 })
  eventYear!: number | null;

  @ApiProperty({ format: 'uuid' })
  sourceId!: string;

  @ApiProperty({ enum: ['pending', 'verified', 'rejected'] })
  status!: HistoricalEventRecord['status'];

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  createdBy!: string | null;

  @ApiProperty({ example: 1 })
  version!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static fromRecord(record: HistoricalEventRecord): HistoricalEventResponseDto {
    return {
      id: record.id,
      villageId: record.villageId,
      title: record.title,
      description: record.description,
      eventYear: record.eventYear,
      sourceId: record.sourceId,
      status: record.status,
      createdBy: record.createdBy,
      version: record.version,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}
