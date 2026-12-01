import { ApiProperty } from '@nestjs/swagger';
import type { PopulationRecordProps } from '../../domain/entities/population-record.entity';

import type { PopulationStatus } from '../../domain/entities/population-status.enum';

export class PopulationResponseDto {
  @ApiProperty({"type":"string","format":"uuid"})
  id!: string;
  @ApiProperty({"type":"string","format":"uuid"})
  villageId!: string;
  @ApiProperty({"type":"integer","minimum":1,"maximum":2147483647})
  value!: number;
  @ApiProperty({"type":"integer","minimum":1800,"maximum":2026})
  referenceYear!: number;
  @ApiProperty({"type":"string","format":"uuid"})
  sourceId!: string;
  @ApiProperty({"type":"string","enum":["pending","verified","rejected"]})
  status!: PopulationStatus;
  @ApiProperty({"type":"string","nullable":true})
  rejectionReason!: string | null;
  @ApiProperty({"type":"integer","minimum":1})
  version!: number;
  @ApiProperty({"type":"string","format":"date-time","nullable":true})
  updatedAt!: Date | null;
  @ApiProperty({"type":"integer","nullable":true})
  reliability!: number | null;

  static fromProps(
    props: PopulationRecordProps & {
      reliability?: number;
    },
  ): PopulationResponseDto {
    return {
      id: props.id,
      villageId: props.villageId,
      value: props.value,
      referenceYear: props.referenceYear,
      sourceId: props.sourceId,
      status: props.status,
      rejectionReason: props.rejectionReason,
      version: props.version,
      updatedAt: props.updatedAt ?? null,
      reliability: props.reliability ?? null,
    };
  }
}