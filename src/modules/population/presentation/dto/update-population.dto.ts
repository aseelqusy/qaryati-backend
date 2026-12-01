import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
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
  @ApiPropertyOptional({"type":"integer","minimum":1,"maximum":2147483647})
  value?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1800)
  @Max(new Date().getFullYear())
  @ApiPropertyOptional({"type":"integer","minimum":1800,"maximum":2026})
  referenceYear?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  @ApiPropertyOptional({"type":"string","format":"uuid"})
  sourceId?: string;

  @IsInt()
  @Min(1)
  @ApiProperty({"type":"integer","minimum":1})
  expectedVersion!: number;
}