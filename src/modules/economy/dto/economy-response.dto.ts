import { ApiProperty } from '@nestjs/swagger';
import { EconomicActivityType } from '../entities/economic-activity.entity';
import { FacilityType } from '../entities/facility.entity';

export class EconomyLinksDto {
  @ApiProperty({
    description: 'URL pointing to the related village resource',
    example:
      'https://api.qaryati.ps/api/v1/villages/550e8400-e29b-41d4-a716-446655440000',
  })
  self!: string;
}

export class EconomicActivityResponseDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  villageId!: string;

  @ApiProperty({
    enum: EconomicActivityType,
    example: EconomicActivityType.CROP,
  })
  type!: EconomicActivityType;

  @ApiProperty({
    example: 'Olive farming',
  })
  name!: string;

  @ApiProperty({
    example: 'Olive cultivation and production',
    nullable: true,
  })
  description!: string | null;

  @ApiProperty({
    example: '2026-12-03T10:00:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-12-03T12:00:00.000Z',
    type: String,
    format: 'date-time',
  })
  updatedAt!: Date;

  @ApiProperty({
    type: () => EconomyLinksDto,
  })
  links!: EconomyLinksDto;
}

export class FacilityResponseDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  villageId!: string;

  @ApiProperty({
    enum: FacilityType,
    example: FacilityType.SCHOOL,
  })
  type!: FacilityType;

  @ApiProperty({
    example: 'Al-Najah School',
  })
  name!: string;

  @ApiProperty({
    example: '2026-12-03T10:00:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-12-03T12:00:00.000Z',
    type: String,
    format: 'date-time',
  })
  updatedAt!: Date;

  @ApiProperty({
    type: () => EconomyLinksDto,
  })
  links!: EconomyLinksDto;
}

export class PaginatedResponseDto<T> {
  @ApiProperty({
    description: 'List of returned records',
    type: 'array',
    items: {
      type: 'object',
    },
  })
  items!: T[];

  @ApiProperty({
    example: 100,
    description: 'Total number of matching records',
  })
  total!: number;

  @ApiProperty({
    example: 1,
  })
  page!: number;

  @ApiProperty({
    example: 20,
  })
  size!: number;
}
