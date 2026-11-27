import type { PopulationRecordProps } from '../../domain/entities/population-record.entity';

import type { PopulationStatus } from '../../domain/entities/population-status.enum';

export class PopulationResponseDto {
  id!: string;
  villageId!: string;
  value!: number;
  referenceYear!: number;
  sourceId!: string;
  status!: PopulationStatus;
  rejectionReason!: string | null;
  version!: number;
  updatedAt!: Date | null;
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