import { ApiProperty } from '@nestjs/swagger';

export class HistoryOverviewResponseDto {
  @ApiProperty({ format: 'uuid' })
  villageId!: string;

  @ApiProperty({ type: String, nullable: true })
  historyOverview!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  sourceId!: string | null;

  @ApiProperty({ example: 1, description: 'Send this back as expectedVersion on update' })
  version!: number;
}
