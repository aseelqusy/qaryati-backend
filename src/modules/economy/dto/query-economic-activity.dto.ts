import { IsEnum, IsOptional } from 'class-validator';
import { EconomicActivityType } from '../entities/economic-activity.entity';
import { PaginationQueryDto } from './pagination-query.dto';

export class QueryEconomicActivityDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(EconomicActivityType)
  type?: EconomicActivityType;
}