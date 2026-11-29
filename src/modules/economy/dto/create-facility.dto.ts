import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { FacilityType } from '../entities/facility.entity';

export class CreateFacilityDto {
  @IsEnum(FacilityType)
  type!: FacilityType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;
}