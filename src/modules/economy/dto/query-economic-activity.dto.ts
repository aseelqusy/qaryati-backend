import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { EconomicActivityType } from '../entities/economic-activity.entity';
import { PaginationQueryDto } from './pagination-query.dto';

export class QueryEconomicActivityDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter economic activities by type',
    enum: EconomicActivityType,
    example: EconomicActivityType.CROP,
  })
  @IsOptional()
  @IsEnum(EconomicActivityType)
  type?: EconomicActivityType;
}
