import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { FacilityType } from '../entities/facility.entity';
import { PaginationQueryDto } from './pagination-query.dto';

export class QueryFacilityDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter facilities by type',
    enum: FacilityType,
    example: FacilityType.SCHOOL,
  })
  @IsOptional()
  @IsEnum(FacilityType)
  type?: FacilityType;
}
