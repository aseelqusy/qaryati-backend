import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { EconomicActivityType } from '../entities/economic-activity.entity';

export class CreateEconomicActivityDto {
  @IsEnum(EconomicActivityType)
  type!: EconomicActivityType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;
}