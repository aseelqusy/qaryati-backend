import { IsInt, Min } from 'class-validator';

export class VerifyPopulationDto {
  @IsInt()
  @Min(1)
  expectedVersion!: number;
}