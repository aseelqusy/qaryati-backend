import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class VerifyPopulationDto {
  @IsInt()
  @Min(1)
  @ApiProperty({"type":"integer","minimum":1})
  expectedVersion!: number;
}