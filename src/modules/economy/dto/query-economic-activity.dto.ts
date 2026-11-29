import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { EconomicActivityType } from '../entities/economic-activity.entity';

export class QueryEconomicActivityDto {
  @IsOptional()
  @IsEnum(EconomicActivityType)
  type?: EconomicActivityType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size: number = 20;
}