import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { LandmarkLocationDto } from './landmark-location.dto';

export class CreateLandmarkDto {
  @ApiProperty({ minLength: 1, maxLength: 255, example: 'عين القرية' })
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'name must not be blank' })
  @MaxLength(255)
  name!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 100,
    example: 'spring',
    description: 'Free-form category, e.g. archaeological, spring, shrine',
  })
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'category must not be blank' })
  @MaxLength(100)
  category!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  sourceId?: string | null;

  @ApiPropertyOptional({ type: LandmarkLocationDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => LandmarkLocationDto)
  location?: LandmarkLocationDto | null;
}
