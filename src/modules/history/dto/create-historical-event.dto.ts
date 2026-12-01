import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateHistoricalEventDto {
  @ApiProperty({ minLength: 1, maxLength: 255, example: 'معركة القرية' })
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'title must not be blank' })
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 5000,
    description: 'Optional long description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: -2147483648,
    maximum: 2147483647,
    example: 1950,
    description: 'BCE years are negative; omit when unknown',
  })
  @IsOptional()
  @IsInt()
  @Min(-2147483648)
  @Max(2147483647)
  eventYear?: number | null;

  @ApiProperty({
    format: 'uuid',
    description: 'Required: historical events must reference a source',
  })
  @IsUUID()
  sourceId!: string;
}
