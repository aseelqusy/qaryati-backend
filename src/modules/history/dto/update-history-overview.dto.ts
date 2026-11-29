import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExpectedVersionDto } from '../../../common/dto/expected-version.dto';
import {
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class UpdateHistoryOverviewDto extends ExpectedVersionDto {
  @ApiProperty({
    type: String,
    nullable: true,
    minLength: 1,
    description: '`null` clears the overview; any other value must be non-empty text',
  })
  @ValidateIf((_dto, value) => value !== null)
  @IsString()
  @Matches(/\S/, { message: 'historyOverview must not be blank' })
  @MinLength(1)
  historyOverview!: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'Source of the overview. Omit to keep the current source; `null` clears it.',
  })
  @IsOptional()
  @IsUUID()
  sourceId?: string | null;
}