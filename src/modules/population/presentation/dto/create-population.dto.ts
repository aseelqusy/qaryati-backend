import { ApiProperty } from '@nestjs/swagger';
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
  @ApiProperty({"type":"integer","minimum":1,"maximum":2147483647})
  value!: number;

  @IsInt()
  @Min(1800)
  @Max(new Date().getFullYear())
  @ApiProperty({"type":"integer","minimum":1800,"maximum":2026})
  referenceYear!: number;

  @IsUUID()
  @ApiProperty({"type":"string","format":"uuid"})
  sourceId!: string;
}