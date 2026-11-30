import { ApiProperty } from '@nestjs/swagger';
import { ExpectedVersionDto } from '../../../common/dto/expected-version.dto';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RejectLandmarkDto extends ExpectedVersionDto {
  @ApiProperty({ minLength: 1, maxLength: 2000, example: 'إحداثيات غير دقيقة' })
  @IsString()
  @MinLength(1)
  @Matches(/\S/, { message: 'reason must not be blank' })
  @MaxLength(2000)
  reason!: string;
}
