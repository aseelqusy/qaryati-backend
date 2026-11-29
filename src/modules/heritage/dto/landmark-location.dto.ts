import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Max, Min } from 'class-validator';

export class LandmarkLocationDto {
  @ApiProperty({ minimum: -180, maximum: 180, example: 35.21 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ApiProperty({ minimum: -90, maximum: 90, example: 31.77 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;
}
