import {
  IsInt,
  IsUUID,
  Min,
  Max,
} from 'class-validator';

export class CreatePopulationDto {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  value!: number;

  @IsInt()
  @Min(1800)
  @Max(new Date().getFullYear())
  referenceYear!: number;

  @IsUUID()
  sourceId!: string;
}