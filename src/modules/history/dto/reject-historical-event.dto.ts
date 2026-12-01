import { ApiProperty } from '@nestjs/swagger';
import { ExpectedVersionDto } from '../../../common/dto/expected-version.dto';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RejectHistoricalEventDto extends ExpectedVersionDto {
  @ApiProperty({ minLength: 1, maxLength: 2000, example: 'المصدر غير موثوق' })
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'reason must not be blank' })
  @MaxLength(2000)
  reason!: string;
}
