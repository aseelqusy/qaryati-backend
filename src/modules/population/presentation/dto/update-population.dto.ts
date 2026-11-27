import {
  IsInt,
  IsUUID,
  Min,
  Max,
  ValidateIf,
} from 'class-validator';

export class UpdatePopulationDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  value?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1800)
  @Max(new Date().getFullYear())
  referenceYear?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  sourceId?: string;

  @IsInt()
  @Min(1)
  expectedVersion!: number;
}