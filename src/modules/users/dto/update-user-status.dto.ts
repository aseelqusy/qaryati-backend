import { IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserStatusDto {
  @ApiProperty({
    description: 'Whether the user account is active',
    example: false,
    type: Boolean,
  })
  @IsBoolean()
  isActive: boolean;
}