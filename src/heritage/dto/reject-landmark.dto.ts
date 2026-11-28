import { ApiProperty } from '@nestjs/swagger';
import { ExpectedVersionDto } from '../../common/dto/expected-version.dto';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RejectLandmarkDto extends ExpectedVersionDto {
  @ApiProperty({ minLength: 1, maxLength: 2000, example: 'إحداثيات غير دقيقة' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  reason!: string;
}
