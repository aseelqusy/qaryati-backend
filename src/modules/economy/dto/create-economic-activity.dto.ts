import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { EconomicActivityType } from '../entities/economic-activity.entity';

export class CreateEconomicActivityDto {
  @ApiProperty({
    description: 'Type of economic activity',
    enum: EconomicActivityType,
    example: EconomicActivityType.CROP,
  })
  @IsEnum(EconomicActivityType)
  type!: EconomicActivityType;

  @ApiProperty({
    description: 'Name of the economic activity',
    example: 'Olive farming',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({
    description: 'Additional information about the activity',
    example: 'Olive cultivation and production',
  })
  @IsOptional()
  @IsString()
  description?: string;
}
