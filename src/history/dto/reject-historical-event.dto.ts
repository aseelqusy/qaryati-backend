import { ApiProperty } from '@nestjs/swagger';
import { ExpectedVersionDto } from '../../common/dto/expected-version.dto';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RejectHistoricalEventDto extends ExpectedVersionDto {
  @ApiProperty({ minLength: 1, maxLength: 2000, example: 'المصدر غير موثوق' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  reason!: string;
}
