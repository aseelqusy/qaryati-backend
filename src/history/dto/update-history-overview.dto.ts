import { ApiProperty } from '@nestjs/swagger';
import { ExpectedVersionDto } from '../../common/dto/expected-version.dto';
import { IsString, MinLength, ValidateIf } from 'class-validator';

export class UpdateHistoryOverviewDto extends ExpectedVersionDto {
  @ApiProperty({
    type: String,
    nullable: true,
    minLength: 1,
    description: '`null` clears the overview; any other value must be non-empty text',
  })
  @ValidateIf((_dto, value) => value !== null)
  @IsString()
  @MinLength(1)
  historyOverview!: string | null;
}
