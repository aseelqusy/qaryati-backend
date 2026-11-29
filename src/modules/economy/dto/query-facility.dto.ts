import { IsEnum, IsOptional } from 'class-validator';
import { FacilityType } from '../entities/facility.entity';
import { PaginationQueryDto } from './pagination-query.dto';

export class QueryFacilityDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(FacilityType)
  type?: FacilityType;
}