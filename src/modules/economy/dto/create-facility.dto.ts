import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { FacilityType } from '../entities/facility.entity';

export class CreateFacilityDto {
  @ApiProperty({
    description: 'Type of facility',
    enum: FacilityType,
    example: FacilityType.SCHOOL,
  })
  @IsEnum(FacilityType)
  type!: FacilityType;

  @ApiProperty({
    description: 'Name of the facility',
    example: 'Al-Najah School',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;
}
